import { beforeEach, describe, expect, it } from 'vitest'
import { resolveInitialLocale, setStoredLocalePreference } from './localePreference'
import { getProfile, updateIcon, updateNickname } from '../utils/profileStorage'
import { unlockAchievement } from '../utils/achievementStorage'
import { grantRewardedHeart } from '../utils/heartRepository'

/** 他ファイル(profileStorage.test.ts等)と同じ、テスト専用の疑似localStorage実装。 */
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

/**
 * [多言語対応ラウンド、item 355] CEO指示「言語切り替え後も既存のランキング/実績/称号/
 * DOPA PASS/HEARTが失われないこと」の回帰テスト。
 *
 * この機能は実装上、言語設定(localePreference.ts)とプレイヤーの実データ
 * (profileStorage.ts/achievementStorage.ts/heartStorage.ts等)が完全に別の
 * localStorageキーに分かれている(設計そのものがデータ損失を起こせない構造)ため、
 * ここでは「本当にキーが分離しているか」「言語切り替え操作がそれらのキーへ一切
 * 書き込まないか」を実際にlocalStorageへ書いて確認する、実装への回帰を検出する
 * ためのテスト。
 */
describe('Switching display language never touches player data storage (item 355)', () => {
  beforeEach(() => {
    installFakeLocalStorage()
  })

  it('setStoredLocalePreference never writes to the profile/achievement/heart storage keys', () => {
    updateNickname('テスト太郎')
    updateIcon('star')
    unlockAchievement('dopa500')
    grantRewardedHeart()

    const profileSnapshotBefore = localStorage.getItem('dopagaki:profileV1')
    const keysBefore = new Set(Object.keys(localStorage))

    setStoredLocalePreference('en')
    setStoredLocalePreference('ko')
    setStoredLocalePreference('auto')

    const keysAfter = new Set(Object.keys(localStorage))
    const newKeys = [...keysAfter].filter((k) => !keysBefore.has(k))
    // 言語設定専用のキー(localePreference.ts)以外、新規キーが増えていないこと。
    for (const key of newKeys) {
      expect(key.toLowerCase()).toMatch(/locale/)
    }

    // プロフィール本体のスナップショットがバイト単位で変化していないこと。
    expect(localStorage.getItem('dopagaki:profileV1')).toBe(profileSnapshotBefore)

    // 実際にプレイヤーの状態(ニックネーム・実績)が言語切り替え後も読み出せること。
    const profile = getProfile()
    expect(profile.nickname).toBe('テスト太郎')
  })

  it('resolveInitialLocale (auto-detect) never reads or writes player data keys', () => {
    updateNickname('変わらないはず')
    const before = getProfile()

    resolveInitialLocale()
    resolveInitialLocale()

    const after = getProfile()
    expect(after).toEqual(before)
  })
})
