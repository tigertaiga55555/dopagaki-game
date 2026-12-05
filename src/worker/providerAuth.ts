import { bumpDeviceTokenVersion, sha256Hex } from './auth'

/**
 * [Phase8] CEO決定: メールOTP（Resend）を廃止し、Googleログイン/Appleサインインに
 * 完全に置き換える（OTPはフォールバックとして残さない）。
 *
 * 両方とも「IDトークン（JWT）をクライアントのSDKが取得し、このWorkerがJWKSで
 * 署名検証するだけ」という、サーバー側がOAuthクライアントシークレットを一切
 * 保持しなくて済む方式（Google Identity Servicesのcredentialレスポンス／
 * Sign in with Apple JSのauthorization.id_token）を採用する——コードエクスチェンジ用の
 * リダイレクトハンドラは実装しない。
 *
 * 重要な設計判断（CEOの明示的な指示「メールアドレスの一致だけで別アカウントを
 * 自動統合しないでください」）: identityの一意キーはemailではなく
 * (auth_provider, provider_subject)——各providerの`sub`クレーム。同じemailで
 * GoogleとAppleの両方からサインインしても、ユーザーが明示的に
 * linkProviderIdentityToAccount()を呼ぶまでは別々のaccountのまま。
 */

interface Jwk {
  kid: string
  kty: string
  n: string
  e: string
}

interface JwksCacheEntry {
  keys: Jwk[]
  fetchedAtMs: number
}

const JWKS_CACHE_TTL_MS = 60 * 60 * 1000 // 1時間。Google/Appleとも鍵のローテーションは稀で、頻繁な再取得は不要。

let googleJwksCache: JwksCacheEntry | null = null
let appleJwksCache: JwksCacheEntry | null = null

async function fetchJwks(url: string): Promise<Jwk[]> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`failed to fetch JWKS from ${url}: ${res.status}`)
  const body = (await res.json()) as { keys: Jwk[] }
  return body.keys
}

async function getGoogleJwks(nowMs: number): Promise<Jwk[]> {
  if (googleJwksCache && nowMs - googleJwksCache.fetchedAtMs < JWKS_CACHE_TTL_MS) return googleJwksCache.keys
  const keys = await fetchJwks('https://www.googleapis.com/oauth2/v3/certs')
  googleJwksCache = { keys, fetchedAtMs: nowMs }
  return keys
}

async function getAppleJwks(nowMs: number): Promise<Jwk[]> {
  if (appleJwksCache && nowMs - appleJwksCache.fetchedAtMs < JWKS_CACHE_TTL_MS) return appleJwksCache.keys
  const keys = await fetchJwks('https://appleid.apple.com/auth/keys')
  appleJwksCache = { keys, fetchedAtMs: nowMs }
  return keys
}

/** テスト専用: モジュールレベルのJWKSキャッシュをリセットする（テスト間の汚染を防ぐ）。 */
export function resetJwksCacheForTests(): void {
  googleJwksCache = null
  appleJwksCache = null
}

function base64UrlToUint8Array(base64Url: string): Uint8Array<ArrayBuffer> {
  const padded = base64Url.replace(/-/g, '+').replace(/_/g, '/')
  const withPadding = padded + '='.repeat((4 - (padded.length % 4)) % 4)
  const binary = atob(withPadding)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function decodeJwtSegment(segment: string): Record<string, unknown> {
  const bytes = base64UrlToUint8Array(segment)
  return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>
}

export interface VerifiedIdentity {
  subject: string
  email: string | null
}

export type VerifyIdTokenResult = { ok: true; identity: VerifiedIdentity } | { ok: false; reason: 'invalid_token' | 'expired' | 'wrong_issuer' | 'wrong_audience' | 'unknown_key' | 'nonce_mismatch' }

/**
 * RS256 JWT（GoogleのIDトークン・AppleのIDトークンは共にこの形式）の署名検証＋
 * 標準クレームの確認。`expectedNonce`を渡した場合は、クレームのnonceがそれと
 * 一致するか、またはそのSHA-256ハッシュと一致するかのどちらかを要求する
 * （Apple純正SDKの一部はnonceをそのまま、他は事前にSHA-256したものをクレームへ
 * 載せる実装例があるため、どちらの流儀でも安全に検証できるようにしている——
 * いずれの分岐も、攻撃者がサーバー発行のexpectedNonceを知らない限り通らない）。
 */
async function verifyIdToken(
  idToken: string,
  jwks: Jwk[],
  expectedIss: string[],
  expectedAudiences: string[],
  nowMs: number,
  expectedNonce?: string,
): Promise<VerifyIdTokenResult> {
  const parts = idToken.split('.')
  if (parts.length !== 3) return { ok: false, reason: 'invalid_token' }
  const [headerB64, payloadB64, signatureB64] = parts

  let header: Record<string, unknown>
  let payload: Record<string, unknown>
  try {
    header = decodeJwtSegment(headerB64)
    payload = decodeJwtSegment(payloadB64)
  } catch {
    return { ok: false, reason: 'invalid_token' }
  }
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') return { ok: false, reason: 'invalid_token' }

  const jwk = jwks.find((k) => k.kid === header.kid)
  if (!jwk) return { ok: false, reason: 'unknown_key' }

  let key: CryptoKey
  try {
    key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
  } catch {
    return { ok: false, reason: 'invalid_token' }
  }

  const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`)
  const signature = base64UrlToUint8Array(signatureB64)
  const signatureValid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, signingInput)
  if (!signatureValid) return { ok: false, reason: 'invalid_token' }

  if (typeof payload.iss !== 'string' || !expectedIss.includes(payload.iss)) return { ok: false, reason: 'wrong_issuer' }
  if (typeof payload.exp !== 'number' || nowMs >= payload.exp * 1000) return { ok: false, reason: 'expired' }
  if (typeof payload.sub !== 'string' || payload.sub.length === 0) return { ok: false, reason: 'invalid_token' }
  if (typeof payload.aud !== 'string' || !expectedAudiences.includes(payload.aud)) return { ok: false, reason: 'wrong_audience' }

  if (expectedNonce !== undefined) {
    const claimedNonce = typeof payload.nonce === 'string' ? payload.nonce : null
    const hashedExpected = await sha256Hex(expectedNonce)
    if (claimedNonce !== expectedNonce && claimedNonce !== hashedExpected) return { ok: false, reason: 'nonce_mismatch' }
  }

  const email = typeof payload.email === 'string' ? payload.email : null
  return { ok: true, identity: { subject: payload.sub, email } }
}

export interface GoogleAuthEnv {
  GOOGLE_CLIENT_IDS?: string
}

export async function verifyGoogleIdToken(env: GoogleAuthEnv, idToken: string, nowMs: number, expectedNonce?: string): Promise<VerifyIdTokenResult | { ok: false; reason: 'not_configured' }> {
  if (!env.GOOGLE_CLIENT_IDS) return { ok: false, reason: 'not_configured' }
  const audiences = env.GOOGLE_CLIENT_IDS.split(',').map((s) => s.trim()).filter((s) => s.length > 0)
  const jwks = await getGoogleJwks(nowMs)
  // Googleは`iss`として`https://accounts.google.com`と`accounts.google.com`の
  // どちらも発行し得る（公式ドキュメントで両方を許可するよう案内されている）。
  return verifyIdToken(idToken, jwks, ['https://accounts.google.com', 'accounts.google.com'], audiences, nowMs, expectedNonce)
}

export interface AppleAuthEnv {
  APPLE_AUDIENCES?: string
}

export async function verifyAppleIdToken(env: AppleAuthEnv, idToken: string, nowMs: number, expectedNonce?: string): Promise<VerifyIdTokenResult | { ok: false; reason: 'not_configured' }> {
  if (!env.APPLE_AUDIENCES) return { ok: false, reason: 'not_configured' }
  const audiences = env.APPLE_AUDIENCES.split(',').map((s) => s.trim()).filter((s) => s.length > 0)
  const jwks = await getAppleJwks(nowMs)
  return verifyIdToken(idToken, jwks, ['https://appleid.apple.com'], audiences, nowMs, expectedNonce)
}

const NONCE_TTL_MS = 10 * 60 * 1000 // email_otp_codesと同じ10分（OTP時代と同じ「短命・使い切り」の考え方）

/**
 * サインインフロー開始時に1回だけ呼ぶ。このデバイス向けの使い切りnonceを発行・保存する
 * （email_otp_codesの「1メールにつき常に最新の1件だけが有効」と同じ、
 * 「1デバイスにつき常に最新の1件だけが有効」というシングル行パターン）。
 */
export async function issueAuthNonce(db: D1Database, playerId: string, nowMs: number): Promise<string> {
  const nonce = crypto.randomUUID()
  await db
    .prepare(
      `INSERT INTO auth_nonces (player_id, nonce, expires_at) VALUES (?, ?, ?)
       ON CONFLICT (player_id) DO UPDATE SET nonce = excluded.nonce, expires_at = excluded.expires_at`,
    )
    .bind(playerId, nonce, nowMs + NONCE_TTL_MS)
    .run()
  return nonce
}

/** 発行済みnonceを読み、使い切り（consume）のため即座に削除する。期限切れなら無い扱い。 */
export async function consumeAuthNonce(db: D1Database, playerId: string, nowMs: number): Promise<string | null> {
  const row = await db.prepare(`SELECT nonce, expires_at FROM auth_nonces WHERE player_id = ?`).bind(playerId).first<{ nonce: string; expires_at: number }>()
  if (!row) return null
  await db.prepare(`DELETE FROM auth_nonces WHERE player_id = ?`).bind(playerId).run()
  if (nowMs >= row.expires_at) return null
  return row.nonce
}

export type AuthProvider = 'google' | 'apple'

/**
 * (provider, subject)に対応するaccountを探す。無ければ新規作成する
 * （findOrCreateAccountByEmailの置き換え——もうemailでは検索・統合しない）。
 * 同じemailで別providerから来た既存ユーザーがいても、ここでは一切関連付けない
 * （CEOの明示的な指示通り、自動統合は行わない）。
 */
export async function findOrCreateAccountByProviderIdentity(db: D1Database, provider: AuthProvider, subject: string, email: string | null, nowMs: number): Promise<string> {
  const existing = await db
    .prepare(`SELECT account_id FROM account_identities WHERE auth_provider = ? AND provider_subject = ?`)
    .bind(provider, subject)
    .first<{ account_id: string }>()
  if (existing) return existing.account_id

  const accountId = crypto.randomUUID()
  try {
    await db.batch([
      db.prepare(`INSERT INTO accounts (account_id, email, token_version, created_at) VALUES (?, ?, 1, ?)`).bind(accountId, email, nowMs),
      db
        .prepare(`INSERT INTO account_identities (auth_provider, provider_subject, account_id, email, linked_at) VALUES (?, ?, ?, ?, ?)`)
        .bind(provider, subject, accountId, email, nowMs),
    ])
    return accountId
  } catch {
    // 同時に別のリクエストが先にこの(provider, subject)のaccountを作成した
    // （UNIQUE制約違反）。新しいaccountを作らず、既存の行をそのまま使う。
    const retry = await db
      .prepare(`SELECT account_id FROM account_identities WHERE auth_provider = ? AND provider_subject = ?`)
      .bind(provider, subject)
      .first<{ account_id: string }>()
    if (retry) return retry.account_id
    throw new Error('failed to allocate account for provider identity')
  }
}

export type LinkProviderIdentityResult = { ok: true } | { ok: false; reason: 'already_linked_elsewhere' }

/**
 * 「別のサインイン方法を今のアカウントに連携する」という、ユーザーの明示的な操作専用。
 * 自動統合とは違い、呼び出し元は既に認証済みのaccountIdを持っている前提
 * （index.ts側でauthenticateRequest()済みのauth.accountIdを渡す、クライアントの
 * 自己申告は信用しない）。
 *
 * この(provider, subject)が既に別のaccountに紐付いている場合は拒否する
 * （横取り・意図しない統合を防ぐ——その場合はユーザーが先にそちらのaccountから
 * サインアウトする等、別のフローで解決してもらう想定）。
 */
export async function linkProviderIdentityToAccount(db: D1Database, accountId: string, provider: AuthProvider, subject: string, email: string | null, nowMs: number): Promise<LinkProviderIdentityResult> {
  const existing = await db
    .prepare(`SELECT account_id FROM account_identities WHERE auth_provider = ? AND provider_subject = ?`)
    .bind(provider, subject)
    .first<{ account_id: string }>()
  if (existing) {
    if (existing.account_id === accountId) return { ok: true } // 既に自分自身に連携済み（冪等）
    return { ok: false, reason: 'already_linked_elsewhere' }
  }

  await db
    .prepare(`INSERT INTO account_identities (auth_provider, provider_subject, account_id, email, linked_at) VALUES (?, ?, ?, ?, ?)`)
    .bind(provider, subject, accountId, email, nowMs)
    .run()
  return { ok: true }
}

/**
 * デバイスをaccountへ紐付ける（旧otpAuth.linkDeviceToAccountと全く同じ実装・同じ理由——
 * provider横断でそのまま再利用する）。
 */
export async function linkDeviceToAccount(db: D1Database, playerId: string, accountId: string, nowMs: number): Promise<void> {
  await db.batch([
    db.prepare(`DELETE FROM account_devices WHERE player_id = ?`).bind(playerId),
    db.prepare(`INSERT INTO account_devices (account_id, player_id, linked_at) VALUES (?, ?, ?)`).bind(accountId, playerId, nowMs),
  ])
  await bumpDeviceTokenVersion(db, playerId)
}
