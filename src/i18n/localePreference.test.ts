import { beforeEach, describe, expect, it } from 'vitest'
import { getStoredLocalePreference, resolveActiveLocale, setStoredLocalePreference } from './localePreference'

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

describe('getStoredLocalePreference / setStoredLocalePreference', () => {
  beforeEach(() => {
    installFakeLocalStorage()
  })

  it('未設定ならnullを返す', () => {
    expect(getStoredLocalePreference()).toBeNull()
  })

  it('保存した値(LocaleCode)をそのまま読み戻せる', () => {
    setStoredLocalePreference('es')
    expect(getStoredLocalePreference()).toBe('es')
  })

  it("'auto'も保存・読み戻しできる", () => {
    setStoredLocalePreference('auto')
    expect(getStoredLocalePreference()).toBe('auto')
  })

  it('不正な値が書き込まれていた場合はnullを返す(破損データで例外を投げない)', () => {
    localStorage.setItem('dopagaki:localeV1', 'not-a-real-locale')
    expect(getStoredLocalePreference()).toBeNull()
  })
})

describe('resolveActiveLocale', () => {
  it('明示的な保存値があれば、既存ユーザー/新規ユーザーに関わらず最優先する', () => {
    expect(resolveActiveLocale({ storedPreference: 'ko', navigatorLanguages: ['ja-JP'], isExistingUser: true })).toBe('ko')
    expect(resolveActiveLocale({ storedPreference: 'ko', navigatorLanguages: ['ja-JP'], isExistingUser: false })).toBe('ko')
  })

  it("保存値が'auto'なら、既存ユーザーでも毎回端末言語を再判定する", () => {
    expect(resolveActiveLocale({ storedPreference: 'auto', navigatorLanguages: ['es-ES'], isExistingUser: true })).toBe('es')
  })

  it('保存値が無く既存ユーザーなら日本語を維持する(CEO指示)', () => {
    expect(resolveActiveLocale({ storedPreference: null, navigatorLanguages: ['en-US'], isExistingUser: true })).toBe('ja')
  })

  it('保存値が無く新規ユーザー(初回起動)なら端末言語を自動判定する', () => {
    expect(resolveActiveLocale({ storedPreference: null, navigatorLanguages: ['pt-BR'], isExistingUser: false })).toBe('pt')
  })

  it('保存値が無く新規ユーザーで非対応言語なら英語にフォールバックする', () => {
    expect(resolveActiveLocale({ storedPreference: null, navigatorLanguages: ['fr-FR'], isExistingUser: false })).toBe('en')
  })
})
