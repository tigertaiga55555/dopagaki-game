import { beforeEach, describe, expect, it } from 'vitest'
import { qaGrantDopaPass, qaRevokeDopaPass } from '../payment/entitlementRepository'
import { checkAndConsumeInterstitial, recordEligiblePlayCompleted } from './adPolicyStorage'

/**
 * [Phase11] 独立レビューで発見された問題への対応: DOPA PASS所有者（AD_FREE）が
 * 強制インタースティシャルの対象から確実に除外されることを検証する——修正前は
 * ここにガードが一切無く、PASS所有者のプレイでもカウンターが蓄積し、実際に
 * インタースティシャルが表示されてしまっていた。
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

describe('adPolicyStorage (AD_FREE所有者は強制インタースティシャルの対象から除外される)', () => {
  beforeEach(() => {
    installFakeLocalStorage()
  })

  it('無料ユーザー: 3回完了でインタースティシャルが発火する(既存挙動の確認)', () => {
    recordEligiblePlayCompleted()
    recordEligiblePlayCompleted()
    expect(checkAndConsumeInterstitial(0)).toBe(false)
    recordEligiblePlayCompleted()
    expect(checkAndConsumeInterstitial(0)).toBe(true)
  })

  it('DOPA PASS所有者: 何度プレイを完了してもインタースティシャルが発火しない', () => {
    qaGrantDopaPass(Date.now(), false)
    for (let i = 0; i < 10; i++) recordEligiblePlayCompleted()
    expect(checkAndConsumeInterstitial(0)).toBe(false)
  })

  it('PASS購入前に既に蓄積していたカウンターがあっても、PASS購入後は発火しない(二重ガードの確認)', () => {
    recordEligiblePlayCompleted()
    recordEligiblePlayCompleted()
    recordEligiblePlayCompleted()
    qaGrantDopaPass(Date.now(), false)
    expect(checkAndConsumeInterstitial(0)).toBe(false)
  })

  it('PASSを失効させれば、再び通常どおりカウントされる', () => {
    qaGrantDopaPass(Date.now(), false)
    recordEligiblePlayCompleted() // PASS中なのでカウントされない
    qaRevokeDopaPass()
    recordEligiblePlayCompleted()
    recordEligiblePlayCompleted()
    recordEligiblePlayCompleted()
    expect(checkAndConsumeInterstitial(0)).toBe(true)
  })
})
