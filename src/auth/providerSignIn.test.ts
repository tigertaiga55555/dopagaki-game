import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getAccountDisplayState } from '../utils/accountStorage'

/**
 * [Phase9続き] Google/Apple Sign-In実装ラウンド: nonce取得→completeSignIn→（任意）
 * linkProviderの一連のクライアント側オーケストレーションを検証する。サーバー側
 * （worker/index.ts）は変更していないため、ここではそのエンドポイント群を
 * fetchモックで模擬するだけで十分（実際のサーバー契約はindex.test.tsで既に
 * 検証済み）。
 */

function installFakeLocalStorage(): void {
  const store = new Map<string, string>()
  globalThis.localStorage = {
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
}

function installFakeWindow(): void {
  ;(globalThis as unknown as { window: unknown }).window = { location: { origin: 'https://example.com' } }
}

function jsonResponse(status: number, body: unknown): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as unknown as Response
}

function fakeIdToken(email: string | null): string {
  const header = btoa(JSON.stringify({ alg: 'RS256' }))
  const payload = btoa(JSON.stringify(email ? { email } : {}))
  return `${header}.${payload}.sig`
}

describe('providerSignIn (Google/Apple Sign-In: nonce -> google/apple -> link)', () => {
  let fetchImpl: (url: string, init?: RequestInit) => Promise<Response>

  beforeEach(() => {
    installFakeLocalStorage()
    installFakeWindow()
    // ゲストの device-token交換（authFetchが内部で叩く）は、この一連のテストでは
    // 成否を問わない——authFetchはトークンが取れなければ単に無認証でfetchするだけで、
    // 対象のURL自体には必ずリクエストが飛ぶため、検証対象のエンドポイントへの
    // 到達は妨げられない。
    fetchImpl = async () => jsonResponse(503, { ok: false, error: 'not_configured' })
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => fetchImpl(url, init))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('requestSignInNonce: サーバーが200+nonceを返せばそのnonceを返す', async () => {
    fetchImpl = async (url) => {
      if (url.includes('/api/auth/nonce')) return jsonResponse(200, { ok: true, nonce: 'nonce-abc' })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    const { requestSignInNonce } = await import('./providerSignIn')
    expect(await requestSignInNonce()).toBe('nonce-abc')
  })

  it('requestSignInNonce: 401/503等はnullを返す（ゲスト認証がまだ使えない環境でも例外を投げない）', async () => {
    fetchImpl = async () => jsonResponse(401, { ok: false, error: 'unauthorized' })
    const { requestSignInNonce } = await import('./providerSignIn')
    expect(await requestSignInNonce()).toBeNull()
  })

  it('completeSignIn: 成功時はaccountIdを返し、accountStorageへ記録し、以後のauthFetchが新トークンを使う', async () => {
    const idToken = fakeIdToken('foo@example.com')
    fetchImpl = async (url) => {
      if (url.includes('/api/auth/google')) {
        return jsonResponse(200, { ok: true, accountId: 'acc-1', token: 'new-token-after-signin', expiresAtMs: Date.now() + 10 * 60_000 })
      }
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    const { completeSignIn } = await import('./providerSignIn')
    const { getAuthToken } = await import('./deviceAuthClient')

    const result = await completeSignIn('google', idToken)
    expect(result).toEqual({ ok: true, accountId: 'acc-1' })
    expect(getAccountDisplayState()).toEqual({ accountId: 'acc-1', providers: [{ provider: 'google', email: 'foo@example.com' }] })

    // adoptSignedInTokenにより、再登録/再交換を経由せず直接この新トークンが返る。
    expect(await getAuthToken()).toBe('new-token-after-signin')
  })

  it('completeSignIn: サーバーがok:falseを返す場合は失敗理由を返し、何も記録しない', async () => {
    fetchImpl = async (url) => {
      if (url.includes('/api/auth/google')) return jsonResponse(401, { ok: false, error: 'nonce_mismatch' })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    const { completeSignIn } = await import('./providerSignIn')
    const result = await completeSignIn('google', fakeIdToken('foo@example.com'))
    expect(result).toEqual({ ok: false, reason: 'nonce_mismatch' })
    expect(getAccountDisplayState()).toBeNull()
  })

  it('linkProvider: 成功時はaccountStorageへ追加のproviderを記録する', async () => {
    fetchImpl = async (url) => {
      if (url.includes('/api/auth/link')) return jsonResponse(200, { ok: true })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    const { linkProvider } = await import('./providerSignIn')
    const result = await linkProvider('apple', fakeIdToken('foo@icloud.com'), 'acc-1')
    expect(result).toEqual({ ok: true })
    expect(getAccountDisplayState()).toEqual({ accountId: 'acc-1', providers: [{ provider: 'apple', email: 'foo@icloud.com' }] })
  })

  it('linkProvider: already_linked_elsewhereはそのまま失敗理由として返す', async () => {
    fetchImpl = async (url) => {
      if (url.includes('/api/auth/link')) return jsonResponse(409, { ok: false, error: 'already_linked_elsewhere' })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    const { linkProvider } = await import('./providerSignIn')
    const result = await linkProvider('apple', fakeIdToken(null), 'acc-1')
    expect(result).toEqual({ ok: false, reason: 'already_linked_elsewhere' })
  })

  /**
   * [post-QA統合ラウンド P4-15] Apple Guideline 5.1.1(v)対応: アプリ内アカウント/
   * デバイス削除。サーバー契約（DELETE /api/device・/api/account）自体は
   * index.test.tsで既に検証済みのため、ここではクライアント側のオーケストレーション
   * （成功時にローカルキャッシュを消す・失敗時は何も消さない）だけを検証する。
   */
  it('deleteThisDevice: 成功時はdeviceSecret・accountDisplayの両方を消す', async () => {
    const idToken = fakeIdToken('foo@example.com')
    fetchImpl = async (url, init) => {
      if (url.includes('/api/auth/google')) {
        return jsonResponse(200, { ok: true, accountId: 'acc-1', token: 'signed-in-token', expiresAtMs: Date.now() + 10 * 60_000 })
      }
      if (url.includes('/api/device') && init?.method === 'DELETE') return jsonResponse(200, { ok: true })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    const { completeSignIn, deleteThisDevice } = await import('./providerSignIn')
    await completeSignIn('google', idToken)
    expect(getAccountDisplayState()).not.toBeNull()

    // [第2回post-QA統合ラウンド P0-4] 実績/Heart等、auth以外のdopagaki:キーも
    // 成功時に一括で消えることを確認する(utils/localStateReset.ts)。
    localStorage.setItem('dopagaki:achievementUnlocksV1', '["dopa500"]')
    localStorage.setItem('dopagaki:heartStateV1', '{"count":5}')
    localStorage.setItem('unrelated:not-ours', 'keep-me')

    const result = await deleteThisDevice()
    expect(result).toEqual({ ok: true })
    expect(getAccountDisplayState()).toBeNull()
    expect(localStorage.getItem('dopagaki:achievementUnlocksV1')).toBeNull()
    expect(localStorage.getItem('dopagaki:heartStateV1')).toBeNull()
    expect(localStorage.getItem('unrelated:not-ours')).toBe('keep-me')
  })

  it('deleteThisDevice: サーバーが失敗を返した場合はローカルキャッシュを消さない', async () => {
    const idToken = fakeIdToken('foo@example.com')
    fetchImpl = async (url, init) => {
      if (url.includes('/api/auth/google')) {
        return jsonResponse(200, { ok: true, accountId: 'acc-1', token: 'signed-in-token', expiresAtMs: Date.now() + 10 * 60_000 })
      }
      if (url.includes('/api/device') && init?.method === 'DELETE') return jsonResponse(401, { ok: false, error: 'unauthorized' })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    const { completeSignIn, deleteThisDevice } = await import('./providerSignIn')
    await completeSignIn('google', idToken)

    const result = await deleteThisDevice()
    expect(result).toEqual({ ok: false })
    expect(getAccountDisplayState()).not.toBeNull()
  })

  it('deleteSignedInAccount: 成功時はdeviceSecret・accountDisplayの両方を消す', async () => {
    const idToken = fakeIdToken('foo@example.com')
    fetchImpl = async (url, init) => {
      if (url.includes('/api/auth/google')) {
        return jsonResponse(200, { ok: true, accountId: 'acc-1', token: 'signed-in-token', expiresAtMs: Date.now() + 10 * 60_000 })
      }
      if (url.includes('/api/account') && init?.method === 'DELETE') return jsonResponse(200, { ok: true })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    const { completeSignIn, deleteSignedInAccount } = await import('./providerSignIn')
    await completeSignIn('google', idToken)
    localStorage.setItem('dopagaki:profileV1', '{"nickname":"foo"}')

    const result = await deleteSignedInAccount()
    expect(result).toEqual({ ok: true })
    expect(getAccountDisplayState()).toBeNull()
    expect(localStorage.getItem('dopagaki:profileV1')).toBeNull()
  })
})
