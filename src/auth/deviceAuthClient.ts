import { getApiOrigin } from '../config/apiOrigin'
import { getOrCreatePlayerId } from '../utils/profileStorage'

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
let inFlightDeviceSecret: Promise<string | null> | null = null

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

async function registerDevice(playerId: string): Promise<string | null> {
  try {
    const res = await fetch(`${getApiOrigin()}/api/device/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerId }),
    })
    if (!res.ok) return null
    const body = (await res.json()) as { ok: boolean; deviceSecret?: string }
    return body.ok && body.deviceSecret ? body.deviceSecret : null
  } catch {
    return null
  }
}

/** このデバイスのdeviceSecretを返す（無ければサーバーへ初回登録する）。取得できない場合はnull。 */
async function getOrCreateDeviceSecret(playerId: string): Promise<string | null> {
  const existing = readStoredDeviceSecret()
  if (existing) return existing

  // 同時に複数箇所から呼ばれても、実際の登録リクエストは1回だけ送る。
  if (!inFlightDeviceSecret) {
    inFlightDeviceSecret = registerDevice(playerId).then((secret) => {
      inFlightDeviceSecret = null
      if (secret) storeDeviceSecret(secret)
      return secret
    })
  }
  return inFlightDeviceSecret
}

const TOKEN_REFRESH_MARGIN_MS = 60 * 1000

/** 有効なトークンを返す（無い/期限切れなら取得し直す）。認証がまだ使えない環境ではnull。 */
export async function getAuthToken(): Promise<string | null> {
  const playerId = getOrCreatePlayerId()
  if (cachedToken && cachedToken.playerId === playerId && Date.now() < cachedToken.expiresAtMs - TOKEN_REFRESH_MARGIN_MS) {
    return cachedToken.token
  }

  const deviceSecret = await getOrCreateDeviceSecret(playerId)
  if (!deviceSecret) return null

  try {
    const res = await fetch(`${getApiOrigin()}/api/auth/device-token`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerId, deviceSecret }),
    })
    if (!res.ok) return null
    const body = (await res.json()) as { ok: boolean; token?: string; expiresAtMs?: number }
    if (!body.ok || !body.token || !body.expiresAtMs) return null
    cachedToken = { token: body.token, playerId, expiresAtMs: body.expiresAtMs }
    return body.token
  } catch {
    return null
  }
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
