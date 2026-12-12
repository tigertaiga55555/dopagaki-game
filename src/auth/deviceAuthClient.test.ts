import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * [Phase9] 独立レビューで発見された問題への対応: /api/device/registerはもう
 * クライアント自己申告のplayerIdを採用せず、サーバーがcrypto.randomUUID()で
 * 自前生成したplayerIdを返す（worker/auth.ts registerDevice、横取り対策）。
 * このテストは、クライアント側がそのレスポンスのbody.playerIdを正しく読み取って
 * ローカルのplayerIdへ採用し、以後の/api/auth/device-token交換を
 * 「サーバーが実際にdevice_credentialsへ登録したplayerId」で行うことを確認する
 * ——これを取り落とすと、永久に存在しないplayerIdでトークン交換を試み続け、
 * authFetchが決して認証ヘッダを付けられなくなる（本番で発覚すると全Phase9の
 * 認証強化が無意味になる重大な不具合だった）。
 */

function installFakeLocalStorage(): Storage {
  const store = new Map<string, string>()
  const fake: Storage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value))
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => store.clear(),
    key: (index: number) => [...store.keys()][index] ?? null,
    get length() {
      return store.size
    },
  }
  globalThis.localStorage = fake
  return fake
}

function installFakeWindow(): void {
  // getApiOrigin()はネイティブでない環境ではwindow.location.originを使う。
  // このテストはNode環境で走るため、プレーンなオブジェクトで最小限だけ用意する。
  ;(globalThis as unknown as { window: unknown }).window = { location: { origin: 'https://example.com' } }
}

type FetchCall = { url: string; init?: RequestInit }

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

describe('deviceAuthClient (Phase9: サーバー発行playerIdの採用)', () => {
  let calls: FetchCall[]
  let fetchImpl: (url: string, init?: RequestInit) => Promise<Response>

  beforeEach(() => {
    installFakeLocalStorage()
    installFakeWindow()
    calls = []
    fetchImpl = async () => jsonResponse(500, {})
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
      calls.push({ url, init })
      return fetchImpl(url, init)
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('/api/device/registerのレスポンスに含まれるplayerIdを採用し、ローカルの自己申告IDではなくそれをdevice-token交換に使う', async () => {
    const { getOrCreatePlayerId } = await import('../utils/profileStorage')
    const localPlayerId = getOrCreatePlayerId()
    const serverIssuedPlayerId = 'server-issued-uuid-1234'

    fetchImpl = async (url) => {
      if (url.includes('/api/device/register')) {
        return jsonResponse(200, { ok: true, playerId: serverIssuedPlayerId, deviceSecret: 'secret-xyz' })
      }
      if (url.includes('/api/auth/device-token')) {
        return jsonResponse(200, { ok: true, token: 'token-abc', expiresAtMs: Date.now() + 60_000 })
      }
      throw new Error(`unexpected fetch: ${url}`)
    }

    const { getAuthToken } = await import('./deviceAuthClient')
    const token = await getAuthToken()
    expect(token).toBe('token-abc')

    const tokenCall = calls.find((c) => c.url.includes('/api/auth/device-token'))
    expect(tokenCall).toBeDefined()
    const sentBody = JSON.parse(tokenCall!.init!.body as string) as { playerId: string; deviceSecret: string }
    // 登録時にローカルで自己申告したplayerIdではなく、サーバーが実際に発行したplayerIdが使われる。
    expect(sentBody.playerId).toBe(serverIssuedPlayerId)
    expect(sentBody.playerId).not.toBe(localPlayerId)

    // 採用後は、以後getOrCreatePlayerId()もサーバー発行のIDを返すようになる（ゲーム内の他の
    // 全機能がこのplayerIdを「自分のID」として参照するため、ここが揃っていないと齟齬が起きる）。
    expect(getOrCreatePlayerId()).toBe(serverIssuedPlayerId)
  })

  it('AUTH_SECRET未設定など、登録エンドポイントがエラー/404を返す場合はnullを返し、既存のWeb版の動作に影響しない', async () => {
    fetchImpl = async () => jsonResponse(503, { ok: false, error: 'not_configured' })
    const { getAuthToken } = await import('./deviceAuthClient')
    const token = await getAuthToken()
    expect(token).toBeNull()
  })

  it('一度採用したplayerId+deviceSecretは再利用され、2回目のgetAuthToken呼び出しで再登録は走らない', async () => {
    const serverIssuedPlayerId = 'server-issued-uuid-reuse'
    let registerCount = 0
    fetchImpl = async (url) => {
      if (url.includes('/api/device/register')) {
        registerCount += 1
        return jsonResponse(200, { ok: true, playerId: serverIssuedPlayerId, deviceSecret: 'secret-reuse' })
      }
      if (url.includes('/api/auth/device-token')) {
        return jsonResponse(200, { ok: true, token: `token-${registerCount}`, expiresAtMs: Date.now() + 1000 })
      }
      throw new Error(`unexpected fetch: ${url}`)
    }

    const { getAuthToken } = await import('./deviceAuthClient')
    await getAuthToken()
    await getAuthToken()
    expect(registerCount).toBe(1)
  })

  it('[Phase9続き] adoptSignedInToken: Google/Apple Sign-In完了直後に呼ばれると、以後のgetAuthToken()はfetchを経由せずその新トークンを即座に返す', async () => {
    const { getOrCreatePlayerId } = await import('../utils/profileStorage')
    getOrCreatePlayerId()
    fetchImpl = async (url) => {
      throw new Error(`fetchは呼ばれないはず: ${url}`)
    }

    const { adoptSignedInToken, getAuthToken } = await import('./deviceAuthClient')
    adoptSignedInToken('signed-in-token', Date.now() + 10 * 60_000)
    expect(await getAuthToken()).toBe('signed-in-token')
  })

  /**
   * [本番準備ラウンド後の実機不具合修正] 本番Cloudflare Worker環境（新しい・空のD1）へ
   * 切替後、このデバイスがPreview環境で以前取得したdeviceSecretがlocalStorageに残っている
   * せいで、Apple/Googleサインインとデバイス削除が軒並み401 invalid_credentialsで
   * 失敗する不具合が実機で発覚した。この一群のテストは、その自己修復ロジックを検証する。
   */
  describe('バックエンド切替後のinvalid_credentials自己修復', () => {
    it('既存のdeviceSecretが現在のバックエンドで無効(401 invalid_credentials)な場合、破棄して1回だけ再登録し、新しい資格情報でトークンを取得できる', async () => {
      // 旧バックエンド（例: Preview）で発行された、現在のバックエンドのdevice_credentialsには
      // 存在しない古いdeviceSecretが、既にlocalStorageに残っている状態を再現する。
      localStorage.setItem('dopagaki:deviceSecretV1', 'stale-secret-from-old-backend')

      const freshPlayerId = 'fresh-server-issued-uuid'
      const freshSecret = 'fresh-secret-after-reregistration'
      let registerCount = 0
      let tokenCallCount = 0

      fetchImpl = async (url, init) => {
        if (url.includes('/api/auth/device-token')) {
          tokenCallCount += 1
          const sent = JSON.parse((init!.body as string)) as { playerId: string; deviceSecret: string }
          if (sent.deviceSecret === 'stale-secret-from-old-backend') {
            return jsonResponse(401, { ok: false, error: 'invalid_credentials' })
          }
          expect(sent.playerId).toBe(freshPlayerId)
          expect(sent.deviceSecret).toBe(freshSecret)
          return jsonResponse(200, { ok: true, token: 'token-after-reregistration', expiresAtMs: Date.now() + 60_000 })
        }
        if (url.includes('/api/device/register')) {
          registerCount += 1
          return jsonResponse(200, { ok: true, playerId: freshPlayerId, deviceSecret: freshSecret })
        }
        throw new Error(`unexpected fetch: ${url}`)
      }

      const { getAuthToken } = await import('./deviceAuthClient')
      const token = await getAuthToken()

      expect(token).toBe('token-after-reregistration')
      expect(registerCount).toBe(1)
      expect(tokenCallCount).toBe(2)
      // 古い資格情報はlocalStorageから既に破棄され、新しいものに置き換わっている。
      expect(localStorage.getItem('dopagaki:deviceSecretV1')).toBe(freshSecret)
    })

    it('再登録後もinvalid_credentialsが続く異常系では無限リトライせず、1回の再試行でnullを返す', async () => {
      localStorage.setItem('dopagaki:deviceSecretV1', 'stale-secret-from-old-backend')
      let registerCount = 0
      let tokenCallCount = 0

      fetchImpl = async (url) => {
        if (url.includes('/api/auth/device-token')) {
          tokenCallCount += 1
          return jsonResponse(401, { ok: false, error: 'invalid_credentials' })
        }
        if (url.includes('/api/device/register')) {
          registerCount += 1
          return jsonResponse(200, { ok: true, playerId: `retry-uuid-${registerCount}`, deviceSecret: `retry-secret-${registerCount}` })
        }
        throw new Error(`unexpected fetch: ${url}`)
      }

      const { getAuthToken } = await import('./deviceAuthClient')
      const token = await getAuthToken()

      expect(token).toBeNull()
      expect(registerCount).toBe(1)
      expect(tokenCallCount).toBe(2)
    })

    it('503 not_configured（認証機能が未有効化の環境）ではこの自己修復を行わず、既存のdeviceSecretもlocalStorageに残したままnullを返す', async () => {
      localStorage.setItem('dopagaki:deviceSecretV1', 'existing-secret-unrelated-to-this-case')
      let registerCount = 0

      fetchImpl = async (url) => {
        if (url.includes('/api/auth/device-token')) {
          return jsonResponse(503, { ok: false, error: 'not_configured' })
        }
        if (url.includes('/api/device/register')) {
          registerCount += 1
          return jsonResponse(200, { ok: true, playerId: 'should-not-be-used', deviceSecret: 'should-not-be-used' })
        }
        throw new Error(`unexpected fetch: ${url}`)
      }

      const { getAuthToken } = await import('./deviceAuthClient')
      const token = await getAuthToken()

      expect(token).toBeNull()
      expect(registerCount).toBe(0)
      expect(localStorage.getItem('dopagaki:deviceSecretV1')).toBe('existing-secret-unrelated-to-this-case')
    })
  })
})
