import { getApiOrigin } from '../config/apiOrigin'
import { adoptServerIssuedPlayerId, getOrCreatePlayerId } from '../utils/profileStorage'

/**
 * iOS化・認証基盤ラウンド（設計書§2,4）: 匿名playerId（utils/profileStorage.ts、既存の
 * 生成元を変更しない）を、サーバーが発行するdeviceSecretへ1回だけ紐付け、以後は
 * 短命トークンを取得してAuthorizationヘッダ／WebSocketのtokenクエリとして使う。
 *
 * サーバー側（worker/auth.ts）はenv.AUTH_SECRET（Cloudflare secret）が未設定の間、
 * /api/device/register・/api/auth/device-tokenを503 not_configuredで返す。CEOが
 * まだこのsecretを設定していないロールアウト初期は、このクラスがその503を
 * 「認証はまだ有効化されていない」として黒塗りに握りつぶし、nullを返す——
 * 既存のWeb版の動作に一切影響を与えない（authFetch/getWsAuthQueryParamの
 * 呼び出し元は、トークンが取れない場合は単に認証ヘッダ無しの従来どおりの
 * リクエストへフォールバックする）。
 */
const DEVICE_SECRET_KEY = 'dopagaki:deviceSecretV1'

let cachedToken: { token: string; playerId: string; expiresAtMs: number } | null = null
let inFlightRegistration: Promise<{ playerId: string; deviceSecret: string } | null> | null = null

function readStoredDeviceSecret(): string | null {
  try {
    return localStorage.getItem(DEVICE_SECRET_KEY)
  } catch {
    return null
  }
}

function storeDeviceSecret(secret: string): void {
  try {
    localStorage.setItem(DEVICE_SECRET_KEY, secret)
  } catch {
    // localStorageが使えない環境（プライベートモード等）。このセッション内はメモリ上の
    // 値（呼び出し元のPromiseキャッシュ）だけで動作し、次回ロードでは再登録が走る。
  }
}

/**
 * [Phase9] 独立レビューで発見された問題への対応: worker/auth.tsのregisterDeviceは
 * もうクライアント自己申告のplayerIdを採用せず、crypto.randomUUID()で自前生成した
 * playerIdを返す（横取り対策）。ここで渡すlocalPlayerIdはリクエストに添える参考値に
 * 過ぎず、以後の本当の識別子は必ずレスポンスのbody.playerIdを使う——これを取り落として
 * 元のローカルplayerIdを使い続けると、device_credentialsに実在しないplayerIdで
 * device-token交換を試み続け、認証が永久に失敗する。
 */
async function registerDevice(localPlayerId: string): Promise<{ playerId: string; deviceSecret: string } | null> {
  try {
    const res = await fetch(`${getApiOrigin()}/api/device/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerId: localPlayerId }),
    })
    if (!res.ok) return null
    const body = (await res.json()) as { ok: boolean; playerId?: string; deviceSecret?: string }
    if (!body.ok || !body.playerId || !body.deviceSecret) return null
    return { playerId: body.playerId, deviceSecret: body.deviceSecret }
  } catch {
    return null
  }
}

/** このデバイスのplayerId+deviceSecretを返す（無ければサーバーへ初回登録する）。取得できない場合はnull。 */
async function getOrCreateDeviceIdentity(localPlayerId: string): Promise<{ playerId: string; deviceSecret: string } | null> {
  const existingSecret = readStoredDeviceSecret()
  if (existingSecret) return { playerId: localPlayerId, deviceSecret: existingSecret }

  // 同時に複数箇所から呼ばれても、実際の登録リクエストは1回だけ送る。
  if (!inFlightRegistration) {
    inFlightRegistration = registerDevice(localPlayerId).then((result) => {
      inFlightRegistration = null
      if (result) {
        storeDeviceSecret(result.deviceSecret)
        adoptServerIssuedPlayerId(result.playerId)
      }
      return result
    })
  }
  return inFlightRegistration
}

const TOKEN_REFRESH_MARGIN_MS = 60 * 1000

type DeviceTokenExchangeResult =
  | { outcome: 'ok'; token: string; expiresAtMs: number }
  | { outcome: 'invalid_credentials' }
  | { outcome: 'failed' }

/**
 * [本番準備ラウンド後の実機不具合修正] worker/index.tsのhandleIssueDeviceTokenは、
 * playerId+deviceSecretがそのバックエンドのdevice_credentialsに存在しない場合、
 * HTTP 401 + {error: 'invalid_credentials'}を返す（CEOがまだこのsecretを設定していない
 * ロールアウト初期の'not_configured'はHTTP 503で明確に区別される——どちらも「失敗」
 * というだけでは、ここでinvalid_credentialsだけを特別扱いできない）。
 */
async function exchangeDeviceToken(playerId: string, deviceSecret: string): Promise<DeviceTokenExchangeResult> {
  try {
    const res = await fetch(`${getApiOrigin()}/api/auth/device-token`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerId, deviceSecret }),
    })
    const body = (await res.json().catch(() => null)) as { ok: boolean; token?: string; expiresAtMs?: number; error?: string } | null
    if (res.ok && body?.ok && body.token && body.expiresAtMs) {
      return { outcome: 'ok', token: body.token, expiresAtMs: body.expiresAtMs }
    }
    if (res.status === 401 && body?.error === 'invalid_credentials') {
      return { outcome: 'invalid_credentials' }
    }
    return { outcome: 'failed' }
  } catch {
    return { outcome: 'failed' }
  }
}

/**
 * 有効なトークンを返す（無い/期限切れなら取得し直す）。認証がまだ使えない環境ではnull。
 *
 * [本番準備ラウンド後の実機不具合修正] 本番Cloudflare Worker環境（新しい・空のD1）への
 * 切替後、実機でApple/Googleサインインとデバイス削除がすべて失敗する不具合が発覚した。
 * 根本原因: このデバイスがPreview環境で以前取得したdeviceSecretがlocalStorageに
 * そのまま残っており（localStorageはバックエンドのURLに関係なくアプリ単位で永続する）、
 * getOrCreateDeviceIdentity()は「ローカルに既にdeviceSecretがある」ことしか見ていなかった
 * ため、本番の新しいdevice_credentialsテーブルにそのplayerIdの行が存在しないにも関わらず
 * そのまま使い続けていた。結果、/api/auth/device-tokenが401 invalid_credentialsを返し、
 * getAuthToken()はnullを返し、authFetch()は無認証のまま送信——
 * サーバー側のauthenticateRequest()が全て401を返すため、Google/Appleサインイン
 * （handleSignInGoogle/Apple、どちらも最初にauthenticateRequestを要求する）・
 * デバイス削除（DELETE /api/device）が軒並み失敗していた。
 *
 * 修正: invalid_credentialsを受け取った場合は「このデバイスの資格情報は現在の
 * バックエンドでは無効」と判断し、ローカルの古いdeviceSecretを破棄して1回だけ
 * 新規デバイスとして再登録する（サーバー側は変更不要、クライアントの自己修復のみ）。
 * これにより、バックエンド切替・D1リストア等で同様の不整合が将来再発しても
 * 自動的に復旧する。not_configured（503）の場合はこの再登録を行わない——
 * 既存のロールアウト未有効化時の挙動（無認証フォールバック）を変えない。
 */
export async function getAuthToken(): Promise<string | null> {
  const localPlayerId = getOrCreatePlayerId()
  if (cachedToken && cachedToken.playerId === localPlayerId && Date.now() < cachedToken.expiresAtMs - TOKEN_REFRESH_MARGIN_MS) {
    return cachedToken.token
  }

  const identity = await getOrCreateDeviceIdentity(localPlayerId)
  if (!identity) return null

  const result = await exchangeDeviceToken(identity.playerId, identity.deviceSecret)
  if (result.outcome === 'ok') {
    cachedToken = { token: result.token, playerId: identity.playerId, expiresAtMs: result.expiresAtMs }
    return result.token
  }
  if (result.outcome !== 'invalid_credentials') return null

  clearDeviceCredential()
  const freshIdentity = await getOrCreateDeviceIdentity(localPlayerId)
  if (!freshIdentity) return null
  const retried = await exchangeDeviceToken(freshIdentity.playerId, freshIdentity.deviceSecret)
  if (retried.outcome !== 'ok') return null
  cachedToken = { token: retried.token, playerId: freshIdentity.playerId, expiresAtMs: retried.expiresAtMs }
  return retried.token
}

/** fetch()のラッパー。トークンが取得できればAuthorizationヘッダを付ける。取得できなければ無認証のまま従来通り送る。 */
export async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = await getAuthToken()
  if (!token) return fetch(url, init)
  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${token}`)
  return fetch(url, { ...init, headers })
}

/** WebSocket URL末尾に付与する`&token=...`（取得できなければ空文字、従来通り無認証で接続する）。 */
export async function getWsAuthQueryParam(): Promise<string> {
  const token = await getAuthToken()
  return token ? `&token=${encodeURIComponent(token)}` : ''
}

/**
 * [Phase9続き] Google/Apple Sign-In導入: /api/auth/google・/api/auth/appleは
 * サインイン完了直後、新しい状態（account紐付け済み）を反映した新トークンを
 * 即座に返す（completeProviderSignIn、worker/index.ts）。このトークンをここで
 * 即座にキャッシュへ採用しないと、次のauthFetch呼び出しがこのcachedTokenの
 * まだ有効期限内の古いトークン（サインインの裏でlinkDeviceToAccountが
 * deviceTokenVersionを進めたため、サーバー側では既に失効済み）を使い続けてしまい、
 * サインイン直後の一時的な401窓が生まれる——auth/providerSignIn.tsの
 * completeSignIn()から、サーバーの成功レスポンスを受け取った直後に呼ぶ。
 */
export function adoptSignedInToken(token: string, expiresAtMs: number): void {
  cachedToken = { token, playerId: getOrCreatePlayerId(), expiresAtMs }
}

/**
 * [post-QA統合ラウンド P4-15] Apple Guideline 5.1.1(v)対応——アプリ内アカウント/デバイス
 * 削除UIがサーバーへのDELETEリクエスト成功後に呼ぶ。サーバー側のdevice_credentials行は
 * 既に削除済みのため、このデバイスが保持していたdeviceSecret・キャッシュ済みトークンは
 * 以後一切使えない（使い続けると、存在しない行への device-token 交換が永久に失敗する）。
 * 次にgetAuthToken()が呼ばれた時、registerDevice()が新しいplayerId/deviceSecretを
 * サーバーから発行し直す——以後このデバイスは完全に新しい匿名playerIdとして振る舞う。
 */
export function clearDeviceCredential(): void {
  try {
    localStorage.removeItem(DEVICE_SECRET_KEY)
  } catch {
    // 致命的ではない。
  }
  cachedToken = null
  inFlightRegistration = null
}
