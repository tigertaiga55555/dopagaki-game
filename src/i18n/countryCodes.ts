/**
 * [国・地域設定ラウンド] プロフィールの国・地域設定(CEO指示)。ISO 3166-1 alpha-2の
 * 国・地域コード一覧と、コードから「国旗」「8言語分の表示名」を得るための純粋関数。
 *
 * 外部翻訳APIを使わず追加運用費用も発生させない(CEO指示)ため、以下の2点はどちらも
 * 実行環境(ブラウザ/Node/iOS WebKit)に標準搭載されているAPIだけで解決する:
 *
 * - 国旗: 画像アセットを1枚も持たない。ISO 3166-1 alpha-2コードの各文字を
 *   Unicode「地域旗記号(Regional Indicator Symbol, U+1F1E6-U+1F1FF)」2文字に変換して
 *   連結するだけで、OS/ブラウザ側のフォントが絵文字の国旗として描画する
 *   (例: "JP" → 🇯🇵)。コード数がいくつあっても1行の計算で済み、将来コードを
 *   追加してもデータファイルの追加は不要。
 * - 8言語分の表示名: `Intl.DisplayNames(locale, { type: 'region' })` という、
 *   ES2020で標準化されブラウザ・Node・iOS WebKitに標準搭載済みのAPIを使う。
 *   ネットワーク通信も外部サービスも一切介さない「実行環境内の辞書引き」であり、
 *   「外部翻訳APIは使用しない」「追加運用費用なし」(CEO指示)を両立しつつ、
 *   250近い国・地域名を8言語分×自前で翻訳・保守する必要が無くなる。
 */
import type { LocaleCode } from './localeCodes'

/** ISO 3166-1 alpha-2コード。将来の追加・削除に強いよう、プレーンなstringのサブセットとして扱う。 */
export type CountryCode = string

/**
 * ISO 3166-1 alpha-2の実質的に全ての現行コード(249件、国連/ISO発行の一覧準拠)。
 * 表示名はIntl.DisplayNamesから動的に得るため、ここにはコードの値だけを持つ
 * ——将来コードが追加/削除された場合もこの配列を更新するだけでよい。
 */
export const COUNTRY_CODES: readonly CountryCode[] = [
  'AD', 'AE', 'AF', 'AG', 'AI', 'AL', 'AM', 'AO', 'AQ', 'AR', 'AS', 'AT', 'AU', 'AW', 'AX', 'AZ',
  'BA', 'BB', 'BD', 'BE', 'BF', 'BG', 'BH', 'BI', 'BJ', 'BL', 'BM', 'BN', 'BO', 'BQ', 'BR', 'BS',
  'BT', 'BV', 'BW', 'BY', 'BZ', 'CA', 'CC', 'CD', 'CF', 'CG', 'CH', 'CI', 'CK', 'CL', 'CM', 'CN',
  'CO', 'CR', 'CU', 'CV', 'CW', 'CX', 'CY', 'CZ', 'DE', 'DJ', 'DK', 'DM', 'DO', 'DZ', 'EC', 'EE',
  'EG', 'EH', 'ER', 'ES', 'ET', 'FI', 'FJ', 'FK', 'FM', 'FO', 'FR', 'GA', 'GB', 'GD', 'GE', 'GF',
  'GG', 'GH', 'GI', 'GL', 'GM', 'GN', 'GP', 'GQ', 'GR', 'GS', 'GT', 'GU', 'GW', 'GY', 'HK', 'HM',
  'HN', 'HR', 'HT', 'HU', 'ID', 'IE', 'IL', 'IM', 'IN', 'IO', 'IQ', 'IR', 'IS', 'IT', 'JE', 'JM',
  'JO', 'JP', 'KE', 'KG', 'KH', 'KI', 'KM', 'KN', 'KP', 'KR', 'KW', 'KY', 'KZ', 'LA', 'LB', 'LC',
  'LI', 'LK', 'LR', 'LS', 'LT', 'LU', 'LV', 'LY', 'MA', 'MC', 'MD', 'ME', 'MF', 'MG', 'MH', 'MK',
  'ML', 'MM', 'MN', 'MO', 'MP', 'MQ', 'MR', 'MS', 'MT', 'MU', 'MV', 'MW', 'MX', 'MY', 'MZ', 'NA',
  'NC', 'NE', 'NF', 'NG', 'NI', 'NL', 'NO', 'NP', 'NR', 'NU', 'NZ', 'OM', 'PA', 'PE', 'PF', 'PG',
  'PH', 'PK', 'PL', 'PM', 'PN', 'PR', 'PS', 'PT', 'PW', 'PY', 'QA', 'RE', 'RO', 'RS', 'RU', 'RW',
  'SA', 'SB', 'SC', 'SD', 'SE', 'SG', 'SH', 'SI', 'SJ', 'SK', 'SL', 'SM', 'SN', 'SO', 'SR', 'SS',
  'ST', 'SV', 'SX', 'SY', 'SZ', 'TC', 'TD', 'TF', 'TG', 'TH', 'TJ', 'TK', 'TL', 'TM', 'TN', 'TO',
  'TR', 'TT', 'TV', 'TW', 'TZ', 'UA', 'UG', 'UM', 'US', 'UY', 'UZ', 'VA', 'VC', 'VE', 'VG', 'VI',
  'VN', 'VU', 'WF', 'WS', 'YE', 'YT', 'ZA', 'ZM', 'ZW',
]

const COUNTRY_CODE_SET: ReadonlySet<CountryCode> = new Set(COUNTRY_CODES)

export function isValidCountryCode(value: unknown): value is CountryCode {
  return typeof value === 'string' && COUNTRY_CODE_SET.has(value)
}

const REGIONAL_INDICATOR_BASE = 0x1f1e6 - 'A'.charCodeAt(0)

/** "JP" → 🇯🇵 のような地域旗記号に変換する。無効なコードは空文字を返す(呼び出し側で「未設定」扱い)。 */
export function countryFlagEmoji(code: CountryCode): string {
  if (!isValidCountryCode(code)) return ''
  return code
    .toUpperCase()
    .split('')
    .map((ch) => String.fromCodePoint(REGIONAL_INDICATOR_BASE + ch.charCodeAt(0)))
    .join('')
}

/** `Intl.DisplayNames`非対応の極めて古い実行環境向けの最終フォールバック(コード自体を返す)。 */
function intlDisplayNamesSupported(): boolean {
  return typeof Intl !== 'undefined' && typeof (Intl as unknown as { DisplayNames?: unknown }).DisplayNames === 'function'
}

const displayNamesCache = new Map<string, Intl.DisplayNames>()

function getDisplayNamesFor(locale: LocaleCode): Intl.DisplayNames | null {
  if (!intlDisplayNamesSupported()) return null
  const cached = displayNamesCache.get(locale)
  if (cached) return cached
  try {
    // zh-Hans/zh-HantはIntl.DisplayNamesにそのままBCP-47タグとして渡せる(Node/ブラウザとも対応済み)。
    const instance = new Intl.DisplayNames(locale, { type: 'region' })
    displayNamesCache.set(locale, instance)
    return instance
  } catch {
    return null
  }
}

/** 指定ロケールでの国・地域名を得る。取得できない場合はコード自体を返す(表示が完全に消えることを防ぐ)。 */
export function getCountryDisplayName(code: CountryCode, locale: LocaleCode): string {
  const names = getDisplayNamesFor(locale)
  if (!names) return code
  try {
    return names.of(code) ?? code
  } catch {
    return code
  }
}
