/**
 * [多言語対応ラウンド] 対応8言語の定義そのもの。この配列を増やすだけで対応言語を追加できる
 * 構造にするため（CEO指示「将来的に対応言語を追加しやすい構造」）、LocaleCodeの統合編集点は
 * このファイル1つに集約する。
 */
export type LocaleCode = 'ja' | 'en' | 'ko' | 'zh-Hans' | 'zh-Hant' | 'es' | 'pt' | 'id'

export const SUPPORTED_LOCALES: readonly LocaleCode[] = ['ja', 'en', 'ko', 'zh-Hans', 'zh-Hant', 'es', 'pt', 'id']

/** 言語名はそれぞれの言語自身の表記を使う(CEO指示)——「English」を日本語で「英語」と出したりしない。 */
export const NATIVE_LOCALE_NAMES: Record<LocaleCode, string> = {
  ja: '日本語',
  en: 'English',
  ko: '한국어',
  'zh-Hans': '简体中文',
  'zh-Hant': '繁體中文',
  es: 'Español',
  pt: 'Português',
  id: 'Bahasa Indonesia',
}

/** 「端末の言語に合わせる（自動）」も選択できるため、保存される値はLocaleCodeそのものか'auto'のいずれか。 */
export type LocalePreference = LocaleCode | 'auto'

/** 非対応言語の場合はこの言語を使う(CEO指示)。 */
export const FALLBACK_LOCALE: LocaleCode = 'en'

/** 既存ユーザー(=このi18nラウンド以前からのユーザー)は初期状態で日本語を維持する(CEO指示)。 */
export const EXISTING_USER_DEFAULT_LOCALE: LocaleCode = 'ja'

export function isSupportedLocale(value: unknown): value is LocaleCode {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value)
}

/**
 * [海外向け名称ラウンド] CEO決定: 海外向けの正式ゲーム名称は「DOPA GAME」。日本語設定時のみ
 * 「ドパガキゲーム」のまま、それ以外の7言語は全て「DOPA GAME」で統一する(翻訳しない固有名詞)。
 * ブランド表記が必要な全箇所(Home見出し・結果カード・共有文・シェアリンク誘導画面・
 * Webページタイトル/OGP)はこの1関数を参照点とする。
 */
export function gameDisplayName(locale: LocaleCode): string {
  return locale === 'ja' ? 'ドパガキゲーム' : 'DOPA GAME'
}
