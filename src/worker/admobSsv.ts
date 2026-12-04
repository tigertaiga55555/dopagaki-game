import type { AuthContext } from './auth'
import { identityStillExists } from './auth'
import { grantHeart } from './entitlementsRepository'
import { REWARDED_AD_DAILY_CAP } from '../config/adPolicyConfig'

/**
 * iOS化・認証基盤ラウンド（設計書§13）: AdMob Server-Side Verification（SSV）。
 *
 * 2段構えの検証:
 * 1. Googleの署名検証（このファイル） —「本当にAdMobが発行した、改ざんされていない
 *    リワード獲得イベントか」の証明。公開鍵はhttps://www.gstatic.com/admob/reward/
 *    verifier-keys.jsonから取得（24時間以内に失効しうるため、呼び出しごとに取得する——
 *    Cloudflare Workersは実行ごとに新しいインスタンスであることが多く、長期キャッシュの
 *    恩恵が薄い一方、鍵サーバー自体がCDN配信で軽量なため毎回の取得で問題ない）。
 * 2. recipient binding（ad_reward_sessions） —「誰に付与するか」はコールバックの
 *    custom_data自体を信用せず、広告視聴**開始前**にcreateRewardSession()で
 *    認証済みidentityと結び付けておいたsession_idを逆引きして決める。
 *
 * 両方が揃わない限り、+1 Heartは付与されない。
 */

const KEY_SERVER_URL = 'https://www.gstatic.com/admob/reward/verifier-keys.json'

interface VerifierKeyEntry {
  keyId: number
  pem: string
  base64: string
}

interface VerifierKeyList {
  keys: VerifierKeyEntry[]
}

async function fetchVerifierKeys(): Promise<VerifierKeyEntry[]> {
  const res = await fetch(KEY_SERVER_URL)
  if (!res.ok) return []
  const body = (await res.json()) as VerifierKeyList
  return body.keys ?? []
}

function standardBase64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/')
  return standardBase64ToBytes(padded + '='.repeat((4 - (padded.length % 4)) % 4))
}

/**
 * AdMobの署名はDER（ASN.1 SEQUENCE{INTEGER r, INTEGER s}）形式だが、Web Crypto APIの
 * ECDSA.verify()はraw形式（r||s、P-256なら32byte+32byte=64byte固定長）しか受け付けない
 * ため、この変換が必須。各INTEGERの符号用の先頭0x00パディングを取り除き、32byteへ
 * 左詰めパディングする。
 */
function derEcdsaSignatureToRaw(der: Uint8Array): Uint8Array<ArrayBuffer> | null {
  if (der.length < 8 || der[0] !== 0x30) return null
  let offset = 1
  // SEQUENCEの長さ（short-form/long-formどちらもP-256の署名サイズなら十分扱える範囲で対応）。
  let seqLen = der[offset]
  offset += 1
  if (seqLen & 0x80) {
    const lenBytes = seqLen & 0x7f
    seqLen = 0
    for (let i = 0; i < lenBytes; i++) seqLen = (seqLen << 8) | der[offset + i]
    offset += lenBytes
  }

  function readInteger(): Uint8Array | null {
    if (der[offset] !== 0x02) return null
    offset += 1
    let len = der[offset]
    offset += 1
    if (len & 0x80) {
      const lenBytes = len & 0x7f
      len = 0
      for (let i = 0; i < lenBytes; i++) len = (len << 8) | der[offset + i]
      offset += lenBytes
    }
    const bytes = der.slice(offset, offset + len)
    offset += len
    return bytes
  }

  const r = readInteger()
  const s = readInteger()
  if (!r || !s) return null

  function toFixed32(value: Uint8Array): Uint8Array {
    const trimmed = value[0] === 0x00 && value.length > 32 ? value.slice(1) : value
    if (trimmed.length === 32) return trimmed
    if (trimmed.length > 32) return trimmed.slice(trimmed.length - 32)
    const padded = new Uint8Array(32)
    padded.set(trimmed, 32 - trimmed.length)
    return padded
  }

  const raw = new Uint8Array(64)
  raw.set(toFixed32(r), 0)
  raw.set(toFixed32(s), 32)
  return raw
}

/**
 * AdMobのSSVコールバックは、署名対象の文字列が「クエリ文字列の先頭から`&signature=`の
 * 直前まで」、signatureパラメータの後にkey_idパラメータが続く、という構成
 * （パラメータはアルファベット順でGoogleが付与する）。
 */
function extractSignedContentAndParams(url: URL): { signedContent: string; signature: string; keyId: string } | null {
  const query = url.search.startsWith('?') ? url.search.slice(1) : url.search
  const signatureMarker = '&signature='
  const signatureIndex = query.indexOf(signatureMarker)
  if (signatureIndex === -1) return null
  const signedContent = query.slice(0, signatureIndex)
  const signature = url.searchParams.get('signature')
  const keyId = url.searchParams.get('key_id')
  if (!signature || !keyId) return null
  return { signedContent, signature, keyId }
}

export async function verifyGoogleSsvSignature(url: URL): Promise<boolean> {
  const extracted = extractSignedContentAndParams(url)
  if (!extracted) return false

  const keys = await fetchVerifierKeys()
  const matchingKey = keys.find((k) => String(k.keyId) === extracted.keyId)
  if (!matchingKey) return false

  try {
    const publicKey = await crypto.subtle.importKey('spki', standardBase64ToBytes(matchingKey.base64), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
    const rawSignature = derEcdsaSignatureToRaw(base64UrlToBytes(extracted.signature))
    if (!rawSignature) return false
    return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, publicKey, rawSignature, new TextEncoder().encode(extracted.signedContent))
  } catch {
    return false
  }
}

/** 広告視聴**開始前**に呼ぶ。この時点の認証済みidentityをsession_idへ結び付けて保存する。 */
export async function createRewardSession(db: D1Database, auth: AuthContext, nowMs: number): Promise<string> {
  const sessionId = crypto.randomUUID()
  await db
    .prepare(`INSERT INTO ad_reward_sessions (session_id, player_id, account_id, created_at) VALUES (?, ?, ?, ?)`)
    .bind(sessionId, auth.accountId ? null : auth.playerId, auth.accountId, nowMs)
    .run()
  return sessionId
}

function dateKeyFor(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10)
}

export type ProcessSsvResult =
  | { ok: true; remaining: number }
  | {
      ok: false
      reason: 'invalid_signature' | 'unknown_session' | 'session_already_consumed' | 'daily_cap_reached' | 'already_granted' | 'identity_deleted'
    }

/**
 * SSVコールバックの本体処理。Google署名の検証→session_idからの受取人解決→
 * 未消費確認→本日の付与回数（REWARDED_AD_DAILY_CAP、既存クライアント側実装と
 * 同じ3/日）確認→transaction_id由来のreward_idでの二重付与防止→grantHeart、の順。
 * どこか1つでも失敗すれば、付与は一切行われない。
 */
export async function processSsvCallback(db: D1Database, url: URL, nowMs: number): Promise<ProcessSsvResult> {
  const signatureValid = await verifyGoogleSsvSignature(url)
  if (!signatureValid) return { ok: false, reason: 'invalid_signature' }

  const sessionId = url.searchParams.get('custom_data') ?? url.searchParams.get('user_id')
  if (!sessionId) return { ok: false, reason: 'unknown_session' }

  const session = await db
    .prepare(`SELECT player_id, account_id, consumed_at FROM ad_reward_sessions WHERE session_id = ?`)
    .bind(sessionId)
    .first<{ player_id: string | null; account_id: string | null; consumed_at: number | null }>()
  if (!session) return { ok: false, reason: 'unknown_session' }
  if (session.consumed_at !== null) return { ok: false, reason: 'session_already_consumed' }

  const auth: AuthContext = session.account_id ? { playerId: '', accountId: session.account_id } : { playerId: session.player_id ?? '', accountId: null }

  const todayKey = dateKeyFor(nowMs)
  const grantedTodayCount = auth.accountId
    ? await db
        .prepare(`SELECT COUNT(*) as cnt FROM ad_reward_grants WHERE account_id = ? AND granted_at >= ?`)
        .bind(auth.accountId, Date.parse(`${todayKey}T00:00:00.000Z`))
        .first<{ cnt: number }>()
    : await db
        .prepare(`SELECT COUNT(*) as cnt FROM ad_reward_grants WHERE player_id = ? AND granted_at >= ?`)
        .bind(auth.playerId, Date.parse(`${todayKey}T00:00:00.000Z`))
        .first<{ cnt: number }>()
  if ((grantedTodayCount?.cnt ?? 0) >= REWARDED_AD_DAILY_CAP) return { ok: false, reason: 'daily_cap_reached' }

  const transactionId = url.searchParams.get('transaction_id')
  const rewardId = transactionId ? `admob:${transactionId}` : `session:${sessionId}`
  const existingGrant = await db.prepare(`SELECT reward_id FROM ad_reward_grants WHERE reward_id = ?`).bind(rewardId).first()
  if (existingGrant) return { ok: false, reason: 'already_granted' }

  // verifyGoogleSsvSignature()はGoogleの鍵配布サーバーへ毎回ネットワーク往復するため、
  // その間に呼び出し元のidentityがDELETE /api/device・/api/accountで削除されている
  // 可能性がある。appleIap.tsのverifyAndGrantPurchaseと同じ理由で、grantHeartの
  // 直前に改めて存在確認する（セッションも未消費のまま残し、付与は一切行わない）。
  if (!(await identityStillExists(db, auth))) return { ok: false, reason: 'identity_deleted' }

  await db.batch([
    db.prepare(`UPDATE ad_reward_sessions SET consumed_at = ? WHERE session_id = ?`).bind(nowMs, sessionId),
    db
      .prepare(`INSERT INTO ad_reward_grants (reward_id, player_id, account_id, granted_at) VALUES (?, ?, ?, ?)`)
      .bind(rewardId, auth.accountId ? null : auth.playerId, auth.accountId, nowMs),
  ])

  const state = await grantHeart(db, auth, nowMs, 1)
  return { ok: true, remaining: state.count }
}

export type RewardSessionStatus = 'pending' | 'granted' | 'not_found'

/**
 * [最終ビルド準備ラウンド] クライアントは広告視聴後、最大約6秒だけサーバーをポーリングして
 * SSVの到着を待つ（adMobClient.ts pollForConfirmedHeartGrant）。その間にSSVが届かなかった
 * 場合、以前はそのまま諦めていた——しかしGoogle側のSSV到着が6秒を超えて遅れても、
 * 正当な報酬自体はサーバー側（ad_reward_sessions.consumed_at・ad_reward_grants）に
 * 確定して記録される（processSsvCallback参照）。CEO指示: この「正当だが遅れて届いた報酬」を、
 * ユーザーに再度広告を見させることなく、後から安全に（重複なく）反映できるようにする。
 *
 * このため、クライアントは一度ポーリングを諦めたsession_idを端末内に保持しておき、
 * 後からこの関数で「もう付与済みか」だけを尋ね直せる。認証済みidentityと紐付かない
 * session_idや他人のsession_idは常にnot_found扱いにする（他人の広告視聴状況を覗けない
 * ようにする）。grantHeart自体はここでは一切呼ばない——既にprocessSsvCallback内で
 * 確定済みの結果を読むだけで、サーバー側カウンタを変更しない（クライアント側は
 * この返り値を見て、自分のローカルカウンタへ+1だけを適用する——ローカル残数を
 * サーバーの絶対値で上書きする旧バグを再発させない）。
 */
export async function getRewardSessionStatus(db: D1Database, auth: AuthContext, sessionId: string): Promise<RewardSessionStatus> {
  const session = await db
    .prepare(`SELECT player_id, account_id, consumed_at FROM ad_reward_sessions WHERE session_id = ?`)
    .bind(sessionId)
    .first<{ player_id: string | null; account_id: string | null; consumed_at: number | null }>()
  if (!session) return 'not_found'

  const belongsToCaller = auth.accountId ? session.account_id === auth.accountId : session.player_id === auth.playerId && session.account_id === null
  if (!belongsToCaller) return 'not_found'

  return session.consumed_at !== null ? 'granted' : 'pending'
}
