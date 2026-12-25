import { hasExistingPlayerId } from '../utils/profileStorage'
import { detectLocaleFromTags } from './detectLocale'
import { EXISTING_USER_DEFAULT_LOCALE, isSupportedLocale, type LocaleCode, type LocalePreference } from './localeCodes'

const LOCALE_PREFERENCE_KEY = 'dopagaki:localeV1'

/** 保存されている言語設定を読む。未設定・不正値ならnull。 */
export function getStoredLocalePreference(): LocalePreference | null {
  try {
    const raw = localStorage.getItem(LOCALE_PREFERENCE_KEY)
    if (raw === 'auto') return 'auto'
    if (isSupportedLocale(raw)) return raw
    return null
  } catch {
    return null
  }
}

/** 選択した言語を永続保存する(CEO指示)。'auto'を選んだ場合は'auto'自体を保存し、次回起動時も
 * 都度その時点の端末言語を再判定できるようにする(固定値へ解決して保存しない)。 */
export function setStoredLocalePreference(preference: LocalePreference): void {
  try {
    localStorage.setItem(LOCALE_PREFERENCE_KEY, preference)
  } catch {
    // localStorageが使えない環境でも表示言語の切り替え自体はメモリ上で機能する(次回起動時は再度判定されるだけ)。
  }
}

/**
 * [多言語対応ラウンド] 実際に使う言語を1つに決定する純粋関数(テスト容易性のため環境依存の
 * 入力を全て引数として受け取る)。
 *
 * ルール(CEO指示を正確に反映):
 * - 明示的にLocaleCodeが保存されていれば、それを最優先でそのまま使う。
 * - 保存値が'auto'(明示的に「端末の言語に合わせる」を選んだ場合)なら、既存ユーザーか
 *   どうかに関わらず毎回端末言語を再判定する。
 * - 保存値が無い(一度も選択したことがない)場合だけ、既存ユーザーなら日本語を維持し、
 *   新規ユーザー(初回起動)なら端末言語を自動判定する。
 */
export function resolveActiveLocale(input: { storedPreference: LocalePreference | null; navigatorLanguages: readonly string[]; isExistingUser: boolean }): LocaleCode {
  const { storedPreference, navigatorLanguages, isExistingUser } = input
  if (storedPreference !== null && storedPreference !== 'auto') return storedPreference
  if (storedPreference === null && isExistingUser) return EXISTING_USER_DEFAULT_LOCALE
  return detectLocaleFromTags(navigatorLanguages)
}

/** 実環境(localStorage/navigator)から実際に使う言語を決定する。App起動時に1回呼ぶ。 */
export function resolveInitialLocale(): LocaleCode {
  const navigatorLanguages = typeof navigator !== 'undefined' && navigator.languages?.length ? navigator.languages : typeof navigator !== 'undefined' && navigator.language ? [navigator.language] : []
  return resolveActiveLocale({
    storedPreference: getStoredLocalePreference(),
    navigatorLanguages,
    isExistingUser: hasExistingPlayerId(),
  })
}
