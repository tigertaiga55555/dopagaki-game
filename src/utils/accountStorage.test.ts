import { beforeEach, describe, expect, it } from 'vitest'
import { getAccountDisplayState, recordProviderSignIn } from './accountStorage'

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

describe('accountStorage (表示専用キャッシュ——認可判断には使わない)', () => {
  beforeEach(() => {
    installFakeLocalStorage()
  })

  it('初期状態はnull（ゲスト、まだ誰もサインインしていない）', () => {
    expect(getAccountDisplayState()).toBeNull()
  })

  it('サインイン後、accountIdとproviderが記録される', () => {
    recordProviderSignIn('acc-1', 'google', 'foo@example.com')
    expect(getAccountDisplayState()).toEqual({ accountId: 'acc-1', providers: [{ provider: 'google', email: 'foo@example.com' }] })
  })

  it('同じaccountへ2つ目のproviderを連携すると、両方が並ぶ', () => {
    recordProviderSignIn('acc-1', 'google', 'foo@example.com')
    recordProviderSignIn('acc-1', 'apple', 'foo@icloud.com')
    expect(getAccountDisplayState()).toEqual({
      accountId: 'acc-1',
      providers: [
        { provider: 'google', email: 'foo@example.com' },
        { provider: 'apple', email: 'foo@icloud.com' },
      ],
    })
  })

  it('同じproviderを同じaccountへ再度記録すると上書きされる（重複しない）', () => {
    recordProviderSignIn('acc-1', 'google', 'old@example.com')
    recordProviderSignIn('acc-1', 'google', 'new@example.com')
    const state = getAccountDisplayState()
    expect(state?.providers).toHaveLength(1)
    expect(state?.providers[0]).toEqual({ provider: 'google', email: 'new@example.com' })
  })

  it('別のaccountIdでサインインすると、表示状態はそのaccountのものだけに置き換わる', () => {
    recordProviderSignIn('acc-1', 'google', 'foo@example.com')
    recordProviderSignIn('acc-2', 'apple', 'bar@icloud.com')
    expect(getAccountDisplayState()).toEqual({ accountId: 'acc-2', providers: [{ provider: 'apple', email: 'bar@icloud.com' }] })
  })
})
