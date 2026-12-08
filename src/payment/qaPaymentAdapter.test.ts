import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { qaPaymentAdapter } from './qaPaymentAdapter'

function installFakeLocalStorage() {
  const store = new Map<string, string>()
  const fake: Storage = {
    getItem: (key) => (store.has(key) ? store.get(key)! : null),
    setItem: (key, value) => {
      store.set(key, value)
    },
    removeItem: (key) => {
      store.delete(key)
    },
    clear: () => store.clear(),
    key: (i) => [...store.keys()][i] ?? null,
    get length() {
      return store.size
    },
  }
  globalThis.localStorage = fake
  return fake
}

/**
 * [本番公開ラウンド] Web版Ver.6の一般公開に伴い、qaPaymentAdapter.startPurchaseが
 * 無料でDOPA PASSを付与してしまう穴を__DOPAGAKI_PREVIEW_ENABLED__で閉じたことの
 * 直接確認テスト（UIの非表示だけでは機能自体が無効化されているか保証できないため、
 * achievementQaRepository.test.tsと同じ方針）。
 */
describe('qaPaymentAdapter.startPurchase: Production build (__DOPAGAKI_PREVIEW_ENABLED__=false) では無効化されている', () => {
  beforeEach(() => {
    installFakeLocalStorage()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('Production相当: 無料でPASSを付与せず、not_configuredで失敗する', async () => {
    vi.stubGlobal('__DOPAGAKI_PREVIEW_ENABLED__', false)
    const result = await qaPaymentAdapter.startPurchase('dopa_pass')
    expect(result).toEqual({ ok: false, reason: 'not_configured' })
    expect(await qaPaymentAdapter.getEntitlements()).toEqual([])
  })

  it('Preview/開発中相当: 既存どおり即成功しPASSが付与される', async () => {
    vi.stubGlobal('__DOPAGAKI_PREVIEW_ENABLED__', true)
    const result = await qaPaymentAdapter.startPurchase('dopa_pass')
    expect(result).toEqual({ ok: true })
    expect(await qaPaymentAdapter.getEntitlements()).toContain('DOPA_PASS')
  })
})
