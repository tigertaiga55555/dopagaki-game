import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  authenticateRequest,
  corsHeaders,
  generateDeviceSecret,
  isAllowedOrigin,
  issueDeviceToken,
  registerDevice,
  sha256Hex,
  signToken,
  verifyTokenSignature,
  verifyWsOwnership,
} from './auth'
import { createAuthFakeD1Database } from './authTestFakeD1'

const SECRET = 'test-secret-value-not-used-in-production'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('signToken / verifyTokenSignature', () => {
  it('verifies a token it just signed and returns the embedded payload', async () => {
    const now = Date.now()
    const token = await signToken({ playerId: 'pid-1', accountId: null, deviceTokenVersion: 1, accountTokenVersion: null }, SECRET, now)
    const payload = await verifyTokenSignature(token, SECRET, now)
    expect(payload).not.toBeNull()
    expect(payload?.playerId).toBe('pid-1')
    expect(payload?.deviceTokenVersion).toBe(1)
  })

  it('rejects a token signed with a different secret', async () => {
    const now = Date.now()
    const token = await signToken({ playerId: 'pid-1', accountId: null, deviceTokenVersion: 1, accountTokenVersion: null }, SECRET, now)
    const payload = await verifyTokenSignature(token, 'a-completely-different-secret', now)
    expect(payload).toBeNull()
  })

  it('rejects a token whose payload was tampered with (signature no longer matches)', async () => {
    const now = Date.now()
    const token = await signToken({ playerId: 'victim-player', accountId: null, deviceTokenVersion: 1, accountTokenVersion: null }, SECRET, now)
    const [body, signature] = token.split('.')
    // 攻撃者がbody（base64urlのJSON）を別のplayerIdへ書き換えたと仮定する。
    const padded = body.replace(/-/g, '+').replace(/_/g, '/')
    const decoded = JSON.parse(atob(padded + '='.repeat((4 - (padded.length % 4)) % 4)))
    decoded.playerId = 'attacker-player'
    const forgedBody = btoa(JSON.stringify(decoded)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    const forgedToken = `${forgedBody}.${signature}`
    const payload = await verifyTokenSignature(forgedToken, SECRET, now)
    expect(payload).toBeNull()
  })

  it('rejects an expired token', async () => {
    const now = Date.now()
    const token = await signToken({ playerId: 'pid-1', accountId: null, deviceTokenVersion: 1, accountTokenVersion: null }, SECRET, now)
    const farFuture = now + 60 * 60 * 1000
    const payload = await verifyTokenSignature(token, SECRET, farFuture)
    expect(payload).toBeNull()
  })

  it('rejects a malformed token (wrong number of segments)', async () => {
    const payload = await verifyTokenSignature('not-a-real-token', SECRET, Date.now())
    expect(payload).toBeNull()
  })
})

describe('registerDevice', () => {
  it('generates a server-issued playerId and returns a usable deviceSecret', async () => {
    const db = createAuthFakeD1Database()
    const result = await registerDevice(db as never, Date.now())
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(typeof result.playerId).toBe('string')
      expect(result.playerId.length).toBeGreaterThan(0)
      expect(result.deviceSecret).toHaveLength(64)
    }
  })

  it('generates a different playerId on every call (no client-supplied ID to race over)', async () => {
    const db = createAuthFakeD1Database()
    const first = await registerDevice(db as never, Date.now())
    const second = await registerDevice(db as never, Date.now())
    expect(first.ok && second.ok).toBe(true)
    if (first.ok && second.ok) expect(first.playerId).not.toBe(second.playerId)
  })

  /**
   * [Phase9] 独立レビューで発見された問題への対応(item 1): 以前はクライアントが
   * 自己申告したplayerIdをそのまま受け取っていたため、「誰が先に登録を取るか」の
   * 競争（横取り）が構造的に可能だった。サーバーがplayerId自体をcrypto.randomUUID()
   * で生成するようになったことで、横取りの対象になるIDが登録されるまで存在しない
   * ——このテストはcrypto.randomUUID()を固定値にモックし、衝突が5回連続しても
   * 例外にならずid_allocation_failedとして返ることを確認する（実際の衝突確率は
   * 実質ゼロだが、このリトライ・フェイルセーフ経路自体を直接検証する）。
   */
  it('returns id_allocation_failed (not an exception) if every generated playerId collides', async () => {
    const db = createAuthFakeD1Database()
    const first = await registerDevice(db as never, Date.now())
    expect(first.ok).toBe(true)
    if (!first.ok) return

    vi.spyOn(crypto, 'randomUUID').mockImplementation(() => first.playerId as never)
    const second = await registerDevice(db as never, Date.now())
    expect(second).toEqual({ ok: false, reason: 'id_allocation_failed' })
  })
})

describe('issueDeviceToken', () => {
  it('issues a token when the deviceSecret matches', async () => {
    const db = createAuthFakeD1Database()
    const registered = await registerDevice(db as never, Date.now())
    expect(registered.ok).toBe(true)
    if (!registered.ok) return
    const result = await issueDeviceToken(db as never, SECRET, registered.playerId, registered.deviceSecret, Date.now())
    expect(result.ok).toBe(true)
  })

  it('rejects an incorrect deviceSecret for a real playerId (brute-force/guessing attempt)', async () => {
    const db = createAuthFakeD1Database()
    const registered = await registerDevice(db as never, Date.now())
    expect(registered.ok).toBe(true)
    if (!registered.ok) return
    const result = await issueDeviceToken(db as never, SECRET, registered.playerId, 'completely-wrong-secret', Date.now())
    expect(result.ok).toBe(false)
  })

  it('rejects a playerId that was never registered', async () => {
    const db = createAuthFakeD1Database()
    const result = await issueDeviceToken(db as never, SECRET, 'never-registered', 'anything', Date.now())
    expect(result.ok).toBe(false)
  })
})

function bearerRequest(token: string | null): Request {
  return new Request('https://example.com/api/friends', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
}

describe('authenticateRequest', () => {
  it('returns null when there is no Authorization header', async () => {
    const db = createAuthFakeD1Database()
    const result = await authenticateRequest(bearerRequest(null), { CHALLENGE_DB: db as never, AUTH_SECRET: SECRET })
    expect(result).toBeNull()
  })

  it('authenticates a freshly issued device token', async () => {
    const db = createAuthFakeD1Database()
    const registered = await registerDevice(db as never, Date.now())
    if (!registered.ok) throw new Error('setup failed')
    const issued = await issueDeviceToken(db as never, SECRET, registered.playerId, registered.deviceSecret, Date.now())
    if (!issued.ok) throw new Error('setup failed')
    const result = await authenticateRequest(bearerRequest(issued.token), { CHALLENGE_DB: db as never, AUTH_SECRET: SECRET })
    expect(result).toEqual({ playerId: registered.playerId, accountId: null })
  })

  it('instantly revokes a previously issued token once token_version is bumped (e.g. account link / device delete)', async () => {
    const db = createAuthFakeD1Database()
    const registered = await registerDevice(db as never, Date.now())
    if (!registered.ok) throw new Error('setup failed')
    const issued = await issueDeviceToken(db as never, SECRET, registered.playerId, registered.deviceSecret, Date.now())
    if (!issued.ok) throw new Error('setup failed')

    // 発行済みトークンはこの時点ではまだ有効。
    const before = await authenticateRequest(bearerRequest(issued.token), { CHALLENGE_DB: db as never, AUTH_SECRET: SECRET })
    expect(before).not.toBeNull()

    db._bumpDeviceTokenVersion(registered.playerId)

    // token_versionを1つ進めるだけで、それ以前に発行された全トークンが即座に無効になる。
    const after = await authenticateRequest(bearerRequest(issued.token), { CHALLENGE_DB: db as never, AUTH_SECRET: SECRET })
    expect(after).toBeNull()
  })

  it('revokes a token issued under a previous account link once the device switches accounts (no permission mixing)', async () => {
    const db = createAuthFakeD1Database()
    const registered = await registerDevice(db as never, Date.now())
    if (!registered.ok) throw new Error('setup failed')

    db._seedAccount('account-old', 'old@example.com')
    db._linkDeviceToAccount(registered.playerId, 'account-old')
    const issuedUnderOldAccount = await issueDeviceToken(db as never, SECRET, registered.playerId, registered.deviceSecret, Date.now())
    if (!issuedUnderOldAccount.ok) throw new Error('setup failed')
    expect(await authenticateRequest(bearerRequest(issuedUnderOldAccount.token), { CHALLENGE_DB: db as never, AUTH_SECRET: SECRET })).toEqual({
      playerId: registered.playerId,
      accountId: 'account-old',
    })

    // デバイスが別のアカウントへ切り替わる（account_devicesの置き換え + device側のtoken_versionを進める）。
    db._linkDeviceToAccount(registered.playerId, 'account-new')
    db._bumpDeviceTokenVersion(registered.playerId)

    // 旧アカウント向けに発行されていたトークンは、deviceTokenVersionの不一致により即座に無効になる
    // ——accountId自体は変わっていないのに古いトークンがそのまま新アカウントの権限として通る、
    // という「権限混在」が起こらないことの直接的な検証。
    const afterSwitch = await authenticateRequest(bearerRequest(issuedUnderOldAccount.token), { CHALLENGE_DB: db as never, AUTH_SECRET: SECRET })
    expect(afterSwitch).toBeNull()
  })

  it('returns null when CHALLENGE_DB or AUTH_SECRET is not configured (graceful rollout state)', async () => {
    const db = createAuthFakeD1Database()
    const registered = await registerDevice(db as never, Date.now())
    if (!registered.ok) throw new Error('setup failed')
    const issued = await issueDeviceToken(db as never, SECRET, registered.playerId, registered.deviceSecret, Date.now())
    if (!issued.ok) throw new Error('setup failed')
    const result = await authenticateRequest(bearerRequest(issued.token), { CHALLENGE_DB: db as never, AUTH_SECRET: undefined })
    expect(result).toBeNull()
  })
})

function wsRequest(playerId: string, token: string | null): Request {
  const url = token
    ? `https://example.com/api/presence/ws?playerId=${encodeURIComponent(playerId)}&token=${encodeURIComponent(token)}`
    : `https://example.com/api/presence/ws?playerId=${encodeURIComponent(playerId)}`
  return new Request(url, { headers: { Upgrade: 'websocket' } })
}

describe('verifyWsOwnership', () => {
  it('allows the connection when AUTH_SECRET is not configured yet (back-compat during rollout)', async () => {
    const db = createAuthFakeD1Database()
    const allowed = await verifyWsOwnership(wsRequest('pid-1', null), { CHALLENGE_DB: db as never, AUTH_SECRET: undefined }, 'pid-1')
    expect(allowed).toBe(true)
  })

  it('rejects a connection with no token once AUTH_SECRET is configured', async () => {
    const db = createAuthFakeD1Database()
    const allowed = await verifyWsOwnership(wsRequest('pid-1', null), { CHALLENGE_DB: db as never, AUTH_SECRET: SECRET }, 'pid-1')
    expect(allowed).toBe(false)
  })

  it('rejects impersonation: a valid token for a DIFFERENT playerId cannot be used to claim this one', async () => {
    const db = createAuthFakeD1Database()
    const registered = await registerDevice(db as never, Date.now())
    if (!registered.ok) throw new Error('setup failed')
    const issued = await issueDeviceToken(db as never, SECRET, registered.playerId, registered.deviceSecret, Date.now())
    if (!issued.ok) throw new Error('setup failed')

    // 攻撃者は自分自身の有効なトークンを持っているが、victimのplayerIdを名乗って接続しようとする。
    const url = `https://example.com/api/presence/ws?playerId=victim-pid&token=${encodeURIComponent(issued.token)}`
    const allowed = await verifyWsOwnership(new Request(url, { headers: { Upgrade: 'websocket' } }), { CHALLENGE_DB: db as never, AUTH_SECRET: SECRET }, 'victim-pid')
    expect(allowed).toBe(false)
  })

  it('allows a connection whose token genuinely matches the claimed playerId', async () => {
    const db = createAuthFakeD1Database()
    const registered = await registerDevice(db as never, Date.now())
    if (!registered.ok) throw new Error('setup failed')
    const issued = await issueDeviceToken(db as never, SECRET, registered.playerId, registered.deviceSecret, Date.now())
    if (!issued.ok) throw new Error('setup failed')
    const allowed = await verifyWsOwnership(wsRequest(registered.playerId, issued.token), { CHALLENGE_DB: db as never, AUTH_SECRET: SECRET }, registered.playerId)
    expect(allowed).toBe(true)
  })

  it('Phase7 (Phase1+2): a token issued under a previous account link is rejected for the WebSocket upgrade too, not only for HTTP (authenticateRequestと同じdual token_version検証をverifyWsOwnershipも共有していることの直接確認)', async () => {
    const db = createAuthFakeD1Database()
    const registered = await registerDevice(db as never, Date.now())
    if (!registered.ok) throw new Error('setup failed')

    db._seedAccount('account-old', 'old@example.com')
    db._linkDeviceToAccount(registered.playerId, 'account-old')
    const issuedUnderOldAccount = await issueDeviceToken(db as never, SECRET, registered.playerId, registered.deviceSecret, Date.now())
    if (!issuedUnderOldAccount.ok) throw new Error('setup failed')

    // 旧アカウントの間に発行されたトークンは、まだWS接続としても有効。
    const beforeSwitch = await verifyWsOwnership(wsRequest(registered.playerId, issuedUnderOldAccount.token), { CHALLENGE_DB: db as never, AUTH_SECRET: SECRET }, registered.playerId)
    expect(beforeSwitch).toBe(true)

    // デバイスが別のアカウントへ切り替わる（authenticateRequestのテストと同じ操作）。
    db._linkDeviceToAccount(registered.playerId, 'account-new')
    db._bumpDeviceTokenVersion(registered.playerId)

    // 新規のWS接続要求（＝まだ開いていない接続のupgrade）は、HTTPのauthenticateRequestと
    // 全く同じdeviceTokenVersion不一致により拒否される——verifyWsOwnershipが独自の
    // 緩い検証ロジックを持っていて、ここだけ旧トークンが通ってしまう、という抜けがないこと。
    // （すでに確立済みのWebSocket接続自体を強制切断するものではない、という既知の仕様は
    // Phase7のレビューで別途確認済み——新規upgradeの入口だけが本当の防御線になっている。）
    const afterSwitch = await verifyWsOwnership(wsRequest(registered.playerId, issuedUnderOldAccount.token), { CHALLENGE_DB: db as never, AUTH_SECRET: SECRET }, registered.playerId)
    expect(afterSwitch).toBe(false)
  })
})

describe('sha256Hex / generateDeviceSecret', () => {
  it('produces different hashes for different inputs', async () => {
    const a = await sha256Hex('value-a')
    const b = await sha256Hex('value-b')
    expect(a).not.toBe(b)
    expect(a).toHaveLength(64)
  })

  it('generateDeviceSecret produces a 256bit (64 hex chars) value that differs across calls', () => {
    const a = generateDeviceSecret()
    const b = generateDeviceSecret()
    expect(a).toHaveLength(64)
    expect(a).not.toBe(b)
  })
})

describe('CORS allow-list', () => {
  it('allows the Capacitor iOS WebView origin', () => {
    expect(isAllowedOrigin('capacitor://localhost')).toBe(true)
  })

  it('allows this project\'s exact Preview Worker origin', () => {
    expect(isAllowedOrigin('https://ver6-dopagaki-game.tiger-taiga-55555.workers.dev')).toBe(true)
  })

  it('allows the production custom domain', () => {
    expect(isAllowedOrigin('https://dopagakigame.com')).toBe(true)
  })

  it('allows local dev origins', () => {
    expect(isAllowedOrigin('http://localhost:5173')).toBe(true)
  })

  it('rejects an arbitrary third-party origin', () => {
    expect(isAllowedOrigin('https://evil.example.com')).toBe(false)
  })

  /**
   * [Phase9] 独立レビューで発見された問題への対応(item 8): 以前は`*.workers.dev`を
   * ワイルドカードで許可していたため、Cloudflare上に誰でも作れる無関係な別の
   * Workerドメイン（攻撃者自身が無料で作れる）からもこのAPIへCORS越しにアクセス
   * できてしまっていた。このプロジェクト自身のPreview Workerドメイン以外の
   * `*.workers.dev`は、もう許可されないことを直接確認する。
   */
  it('rejects an arbitrary OTHER workers.dev subdomain (the previous wildcard is gone)', () => {
    expect(isAllowedOrigin('https://some-other-random-project.workers.dev')).toBe(false)
    expect(isAllowedOrigin('https://attacker-controlled.workers.dev')).toBe(false)
  })

  it('corsHeaders returns no headers at all for a disallowed Origin (never a wildcard)', () => {
    const headers = corsHeaders(new Request('https://example.com', { headers: { Origin: 'https://evil.example.com' } }))
    expect(Object.keys(headers)).toHaveLength(0)
  })

  it('corsHeaders echoes back an allowed Origin, never a wildcard', () => {
    const headers = corsHeaders(new Request('https://example.com', { headers: { Origin: 'capacitor://localhost' } })) as Record<string, string>
    expect(headers['Access-Control-Allow-Origin']).toBe('capacitor://localhost')
  })
})
