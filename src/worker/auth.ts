/**
 * iOS化・認証基盤ラウンド（設計書§2,4,5）: デバイス単位の認証基盤。
 *
 * 信頼の根拠は「サーバーが発行したdeviceSecretを知っているか」だけであり、
 * クライアントが名乗るplayerId自体は一切信頼しない（従来の全エンドポイントが
 * やっていた「bodyのplayerIdを無条件に信用する」状態を、このモジュール経由の
 * 検証に置き換える）。
 *
 * トークンはHMAC-SHA256で自己署名した短命（既定10分）の構造体で、
 * {playerId, accountId, deviceTokenVersion, accountTokenVersion, iat, exp} を
 * base64url(JSON)として運ぶ。
 *
 * deviceTokenVersion/accountTokenVersionは、それぞれD1側のdevice_credentials/
 * accounts.token_versionと完全一致しない限り無効——**両方**を毎回照合する
 * ことが重要: accountIdが紐付いたトークンでもdevice_credentials.token_versionを
 * 必ず確認するため、アカウント切替（このplayerIdを別のアカウントへ繋ぎ直す）の
 * たびにdevice_credentials.token_versionだけをインクリメントすれば、
 * 切替前にこのデバイス向けに発行された全トークン（旧アカウント・無アカウント
 * どちらで発行されていたかを問わず）が即座に無効になる——「アカウント切替時に
 * 権限が混ざらない」という要件を、1箇所のインクリメントだけで満たす。
 */

export interface AuthPayload {
  playerId: string
  accountId: string | null
  deviceTokenVersion: number
  accountTokenVersion: number | null
  iat: number
  exp: number
}

export type AuthContext = { playerId: string; accountId: string | null }

export const TOKEN_TTL_MS = 10 * 60 * 1000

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
  payload: Pick<AuthPayload, 'playerId' | 'accountId' | 'deviceTokenVersion' | 'accountTokenVersion'>,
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
    if (typeof payload.playerId !== 'string' || typeof payload.deviceTokenVersion !== 'number' || typeof payload.exp !== 'number') return null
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

export type RegisterDeviceResult = { ok: true; playerId: string; deviceSecret: string } | { ok: false; reason: 'id_allocation_failed' }

/**
 * [Phase9] 独立レビューで発見された問題への対応(item 1): 以前はクライアントが
 * 自己申告したplayerIdをそのまま初回登録していた。device_credentials.player_idの
 * PRIMARY KEY制約は「同じplayerIdの2回目以降の登録」だけを防ぎ、「誰が1回目の登録を
 * 取るか」という競争自体は一切防がなかった——このplayerIdの本当の所有者がまだ
 * 一度も登録していない状態で、何らかの経路（友達と対戦のルーム状態broadcast・
 * 公開Challenge URL等、既存ゲーム機能がいくつか無認証で露出させている）でplayerIdを
 * 知った第三者が先に登録すれば、本来の所有者は二度と自分のplayerIdを取り戻せない
 * （実質的なアカウント乗っ取り）という脆弱性があった。
 *
 * 修正: playerId自体をもうクライアントから受け取らず、サーバー自身が
 * crypto.randomUUID()で生成する。横取りの対象になるIDが「登録されるまで存在しない」
 * ため、競争自体が構造的に成立しなくなる。crypto.randomUUID()の衝突確率は
 * 実質ゼロだが、念のため極小リトライループで吸収する（friendsRepository.
 * getOrCreateFriendCodeと同じ「低確率の衝突を安全に再試行する」パターン）。
 */
export async function registerDevice(db: D1Database, nowMs: number): Promise<RegisterDeviceResult> {
  const deviceSecret = generateDeviceSecret()
  const hash = await sha256Hex(deviceSecret)
  for (let attempt = 0; attempt < 5; attempt++) {
    const playerId = crypto.randomUUID()
    try {
      await db
        .prepare(`INSERT INTO device_credentials (player_id, device_secret_hash, token_version, created_at) VALUES (?, ?, 1, ?)`)
        .bind(playerId, hash, nowMs)
        .run()
      return { ok: true, playerId, deviceSecret }
    } catch {
      continue
    }
  }
  return { ok: false, reason: 'id_allocation_failed' }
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

  const token = await buildTokenForPlayer(db, authSecret, playerId, row.token_version, nowMs)
  return { ok: true, token, expiresAtMs: nowMs + TOKEN_TTL_MS }
}

/**
 * すでに（Bearerトークンで）認証済みのplayerId向けに、現在のD1の状態を反映した
 * 新しいトークンを発行する。deviceSecretの再入力を要求しない——OTP確認による
 * アカウント連携直後など、「今まさに認証済みのリクエストの中で」最新状態の
 * トークンを即座に返したい場面で使う。
 */
export async function buildTokenForPlayer(db: D1Database, authSecret: string, playerId: string, deviceTokenVersion: number, nowMs: number): Promise<string> {
  const accountId = await lookupLinkedAccountId(db, playerId)
  const accountTokenVersion = accountId ? await lookupAccountTokenVersion(db, accountId) : null
  // account_devicesに行はあるがaccountsの参照先が無い（本来起こらないはずの不整合）場合は、
  // 安全側に倒してアカウント無しのデバイストークンとして発行する。
  return signToken(
    { playerId, accountId: accountTokenVersion !== null ? accountId : null, deviceTokenVersion, accountTokenVersion },
    authSecret,
    nowMs,
  )
}

export async function lookupLinkedAccountId(db: D1Database, playerId: string): Promise<string | null> {
  const row = await db.prepare(`SELECT account_id FROM account_devices WHERE player_id = ?`).bind(playerId).first<{ account_id: string }>()
  return row?.account_id ?? null
}

export async function lookupAccountTokenVersion(db: D1Database, accountId: string): Promise<number | null> {
  const row = await db.prepare(`SELECT token_version FROM accounts WHERE account_id = ?`).bind(accountId).first<{ token_version: number }>()
  return row?.token_version ?? null
}

/** デバイス側の失効カウンタを1つ進める。アカウント連携・切替・デバイス削除のたびに呼ぶ。 */
export async function bumpDeviceTokenVersion(db: D1Database, playerId: string): Promise<void> {
  await db.prepare(`UPDATE device_credentials SET token_version = token_version + 1 WHERE player_id = ?`).bind(playerId).run()
}

/**
 * このidentityが（認証チェックの時点から今この瞬間までの間に）削除されていないかの
 * 再確認。Apple App Store Server API・AdMobの鍵サーバーへの外部ネットワーク往復を
 * 経由する付与処理（appleIap.ts・admobSsv.ts）は、その往復の間にDELETE /api/device・
 * DELETE /api/accountが完了してしまう可能性があり、戻ってきた後に最初の認証結果
 * （auth）だけを信じてentitlement/Heartの行を書き込むと、既に削除されたはずの
 * identityの下に行を復活させてしまう（TOCTOU）。往復が長い処理の直前でこれを
 * 呼び、falseなら付与を中止する——完全なレース対策ではないが、外部ネットワーク往復の
 * 間だけ開いていた広い窓を、この1回のD1照合だけの狭い窓まで縮める。
 */
export async function identityStillExists(db: D1Database, auth: AuthContext): Promise<boolean> {
  if (auth.accountId) {
    const row = await db.prepare(`SELECT 1 FROM accounts WHERE account_id = ?`).bind(auth.accountId).first()
    return row !== null
  }
  const row = await db.prepare(`SELECT 1 FROM device_credentials WHERE player_id = ?`).bind(auth.playerId).first()
  return row !== null
}

/** アカウント側の失効カウンタを1つ進める。アカウント削除・不正利用対応のたびに呼ぶ。 */
export async function bumpAccountTokenVersion(db: D1Database, accountId: string): Promise<void> {
  await db.prepare(`UPDATE accounts SET token_version = token_version + 1 WHERE account_id = ?`).bind(accountId).run()
}

/** 文字列比較のタイミング差からハッシュの一致/不一致を推測されないようにする定数時間比較。 */
export function timingSafeEqualHex(a: string, b: string): boolean {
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
/**
 * 署名・有効期限に加え、D1上の現在のdeviceTokenVersion・（紐付いていれば）
 * accountTokenVersionとの完全一致まで確認する中核検証。accountIdが紐付いた
 * トークンでも**必ずdevice_credentials.token_versionも確認する**——これが
 * 「アカウント切替時にdevice_credentials.token_versionを1つ進めるだけで、
 * 切替前に発行された全トークンを即座に失効させる」という設計の前提。
 */
export async function verifyAuthToken(token: string, env: { CHALLENGE_DB?: D1Database; AUTH_SECRET?: string }): Promise<AuthContext | null> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) return null
  const payload = await verifyTokenSignature(token, env.AUTH_SECRET, Date.now())
  if (!payload) return null

  const device = await env.CHALLENGE_DB
    .prepare(`SELECT token_version FROM device_credentials WHERE player_id = ?`)
    .bind(payload.playerId)
    .first<{ token_version: number }>()
  if (!device || device.token_version !== payload.deviceTokenVersion) return null

  if (payload.accountId) {
    const account = await env.CHALLENGE_DB
      .prepare(`SELECT token_version FROM accounts WHERE account_id = ?`)
      .bind(payload.accountId)
      .first<{ token_version: number }>()
    if (!account || account.token_version !== payload.accountTokenVersion) return null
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
/**
 * [Phase9] 独立レビューで発見された問題への対応(item 8): 以前は`*.workers.dev`を
 * ワイルドカードで全て許可していたが、これはCloudflare上の誰でも作れる無関係な
 * 別のWorkerドメインまで含めてしまう、不必要に広いCORS許可だった。CEOから渡された
 * 実際の本番オリジン（独自ドメイン・このプロジェクトのPreview Workerドメイン）だけを
 * 明示的に列挙する——Phase1で導入したwithCors()のWebSocket upgrade素通し修正
 * （733209f）とは無関係に、ここは単純にCORSヘッダを付ける対象を絞るだけ。
 */
const ALLOWED_ORIGINS = new Set(['https://dopagakigame.com', 'https://ver6-dopagaki-game.tiger-taiga-55555.workers.dev'])

export function isAllowedOrigin(origin: string): boolean {
  if (origin === 'capacitor://localhost') return true
  if (ALLOWED_ORIGINS.has(origin)) return true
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
