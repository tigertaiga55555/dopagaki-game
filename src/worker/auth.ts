/**
 * iOS化・認証基盤ラウンド（設計書§2,4,5）: デバイス単位の認証基盤。
 *
 * 信頼の根拠は「サーバーが発行したdeviceSecretを知っているか」だけであり、
 * クライアントが名乗るplayerId自体は一切信頼しない（従来の全エンドポイントが
 * やっていた「bodyのplayerIdを無条件に信用する」状態を、このモジュール経由の
 * 検証に置き換える）。
 *
 * トークンはHMAC-SHA256で自己署名した短命（既定10分）の構造体で、
 * {playerId, accountId, tokenVersion, iat, exp} をbase64url(JSON)として運ぶ。
 * tokenVersionはD1側のdevice_credentials/accounts.token_versionと完全一致しない
 * 限り無効——アカウント連携・デバイス削除・アカウント削除のたびにD1側の値を
 * インクリメントするだけで、発行済みの全トークンを即座に失効させられる
 * （別途のブロックリストテーブルを持たない）。
 */

export interface AuthPayload {
  playerId: string
  accountId: string | null
  tokenVersion: number
  iat: number
  exp: number
}

export type AuthContext = { playerId: string; accountId: string | null }

const TOKEN_TTL_MS = 10 * 60 * 1000

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function utf8ToBase64Url(text: string): string {
  return toBase64Url(new TextEncoder().encode(text))
}

function base64UrlToUtf8(value: string): string {
  return new TextDecoder().decode(fromBase64Url(value))
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'])
}

/** payloadを署名付きトークンへ変換する。exp/iatの計算はこの関数が一元管理する。 */
export async function signToken(
  payload: Pick<AuthPayload, 'playerId' | 'accountId' | 'tokenVersion'>,
  secret: string,
  nowMs: number,
): Promise<string> {
  const full: AuthPayload = { ...payload, iat: nowMs, exp: nowMs + TOKEN_TTL_MS }
  const body = utf8ToBase64Url(JSON.stringify(full))
  const key = await hmacKey(secret)
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body))
  return `${body}.${toBase64Url(new Uint8Array(signature))}`
}

/** 署名・有効期限のみを検証する（token_versionのD1照合はauthenticateRequest側の責務）。 */
export async function verifyTokenSignature(token: string, secret: string, nowMs: number): Promise<AuthPayload | null> {
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [body, signature] = parts
  try {
    const key = await hmacKey(secret)
    const valid = await crypto.subtle.verify('HMAC', key, fromBase64Url(signature), new TextEncoder().encode(body))
    if (!valid) return null
    const payload = JSON.parse(base64UrlToUtf8(body)) as AuthPayload
    if (typeof payload.playerId !== 'string' || typeof payload.tokenVersion !== 'number' || typeof payload.exp !== 'number') return null
    if (nowMs >= payload.exp) return null
    return payload
  } catch {
    return null
  }
}

/** deviceSecret・email OTPコードなど、平文を残してはならない値のSHA-256ハッシュ（hex）。 */
export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/** crypto.getRandomValues由来の256bitランダム値（hex 64文字）。deviceSecretの生成に使う。 */
export function generateDeviceSecret(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export type RegisterDeviceResult = { ok: true; deviceSecret: string } | { ok: false; reason: 'already_registered' }

/**
 * 新しいplayerIdをdevice_credentialsへ初回登録する。player_idはPRIMARY KEYのため、
 * 既に登録済みのplayerIdに対する2回目の呼び出しはUNIQUE制約違反として失敗し、
 * 「先着順の奪い合い」が構造的に起こらない（他人が先に同じplayerIdを登録済みなら
 * 必ずalready_registeredになる）。
 */
export async function registerDevice(db: D1Database, playerId: string, nowMs: number): Promise<RegisterDeviceResult> {
  const deviceSecret = generateDeviceSecret()
  const hash = await sha256Hex(deviceSecret)
  try {
    await db
      .prepare(`INSERT INTO device_credentials (player_id, device_secret_hash, token_version, created_at) VALUES (?, ?, 1, ?)`)
      .bind(playerId, hash, nowMs)
      .run()
    return { ok: true, deviceSecret }
  } catch {
    return { ok: false, reason: 'already_registered' }
  }
}

export type IssueDeviceTokenResult = { ok: true; token: string; expiresAtMs: number } | { ok: false; reason: 'invalid_credentials' }

/** playerId + deviceSecret（平文、クライアントが保持）から短命トークンを発行する。 */
export async function issueDeviceToken(
  db: D1Database,
  authSecret: string,
  playerId: string,
  deviceSecret: string,
  nowMs: number,
): Promise<IssueDeviceTokenResult> {
  const row = await db
    .prepare(`SELECT device_secret_hash, token_version FROM device_credentials WHERE player_id = ?`)
    .bind(playerId)
    .first<{ device_secret_hash: string; token_version: number }>()
  if (!row) return { ok: false, reason: 'invalid_credentials' }

  const candidateHash = await sha256Hex(deviceSecret)
  if (!timingSafeEqualHex(candidateHash, row.device_secret_hash)) return { ok: false, reason: 'invalid_credentials' }

  const accountRow = await db
    .prepare(`SELECT account_id FROM account_devices WHERE player_id = ?`)
    .bind(playerId)
    .first<{ account_id: string }>()

  const token = await signToken({ playerId, accountId: accountRow?.account_id ?? null, tokenVersion: row.token_version }, authSecret, nowMs)
  return { ok: true, token, expiresAtMs: nowMs + TOKEN_TTL_MS }
}

/** 文字列比較のタイミング差からハッシュの一致/不一致を推測されないようにする定数時間比較。 */
function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/**
 * HTTPリクエストの `Authorization: Bearer <token>` を検証し、playerId/accountIdを返す。
 * 署名・有効期限に加えて、D1上の現在のtoken_versionと完全一致するかまで確認する
 * （これにより、アカウント連携やデバイス削除の直後は、それ以前に発行済みのトークンが
 * 残っていても即座に拒否される）。
 */
/** 署名・有効期限に加え、D1上の現在のtoken_versionとの完全一致まで確認する中核検証。 */
async function verifyAuthToken(token: string, env: { CHALLENGE_DB?: D1Database; AUTH_SECRET?: string }): Promise<AuthContext | null> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) return null
  const payload = await verifyTokenSignature(token, env.AUTH_SECRET, Date.now())
  if (!payload) return null

  if (payload.accountId) {
    const account = await env.CHALLENGE_DB
      .prepare(`SELECT token_version FROM accounts WHERE account_id = ?`)
      .bind(payload.accountId)
      .first<{ token_version: number }>()
    if (!account || account.token_version !== payload.tokenVersion) return null
  } else {
    const device = await env.CHALLENGE_DB
      .prepare(`SELECT token_version FROM device_credentials WHERE player_id = ?`)
      .bind(payload.playerId)
      .first<{ token_version: number }>()
    if (!device || device.token_version !== payload.tokenVersion) return null
  }

  return { playerId: payload.playerId, accountId: payload.accountId }
}

/** HTTPリクエストの `Authorization: Bearer <token>` を検証する（index.ts側の既存エンドポイント用）。 */
export async function authenticateRequest(request: Request, env: { CHALLENGE_DB?: D1Database; AUTH_SECRET?: string }): Promise<AuthContext | null> {
  const header = request.headers.get('Authorization')
  if (!header || !header.startsWith('Bearer ')) return null
  return verifyAuthToken(header.slice('Bearer '.length), env)
}

/**
 * Durable ObjectのWebSocket upgrade前に呼ぶ所有権確認。ブラウザのWebSocket APIは
 * カスタムヘッダを送れないため、トークンはURLの`token`クエリで受け取る
 * （auth/deviceAuthClient.tsのgetWsAuthQueryParam()が付与する）。
 *
 * env.AUTH_SECRETが未設定の間（CEOがまだこのCloudflare secretを設定していない
 * ロールアウト初期）は常にtrueを返す——既存のWeb版ユーザーが即座に全員切断される
 * ような後方互換性の破壊を避ける。secretが設定された瞬間から、tokenの無い/不正な
 * 接続は実際に拒否されるようになる。
 */
export async function verifyWsOwnership(
  request: Request,
  env: { CHALLENGE_DB?: D1Database; AUTH_SECRET?: string },
  claimedPlayerId: string,
): Promise<boolean> {
  if (!env.AUTH_SECRET) return true
  const token = new URL(request.url).searchParams.get('token')
  if (!token) return false
  const auth = await verifyAuthToken(token, env)
  return auth !== null && auth.playerId === claimedPlayerId
}

/**
 * Webのプレビュー/本番オリジンに加え、Capacitor（iOS WKWebView）が使う
 * `capacitor://localhost` と、ローカル開発用の `http://localhost:*` を許可する。
 * Authorizationヘッダを読むエンドポイントがあるため、ワイルドカード（`*`）は使わない。
 */
export function isAllowedOrigin(origin: string): boolean {
  if (origin === 'capacitor://localhost') return true
  if (/^https:\/\/[a-z0-9.-]+\.workers\.dev$/.test(origin)) return true
  if (/^http:\/\/localhost(:\d+)?$/.test(origin)) return true
  return false
}

export function corsHeaders(request: Request): HeadersInit {
  const origin = request.headers.get('Origin')
  if (!origin || !isAllowedOrigin(origin)) return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  }
}
