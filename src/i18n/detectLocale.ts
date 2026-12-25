import { FALLBACK_LOCALE, type LocaleCode } from './localeCodes'

/**
 * [多言語対応ラウンド] BCP-47相当の言語タグ(navigator.languages等が返す"ja-JP"/"zh-TW"等)を
 * SUPPORTED_LOCALESのいずれかへ正規化する。該当しないタグはnullを返す——呼び出し元
 * (detectLocaleFromTags)が複数タグを優先順に試し、どれも該当しなければFALLBACK_LOCALEへ
 * 落とす構造にするため。
 *
 * 中国語の簡体字/繁体字の判定: 地域サブタグ(CN/SG→簡体字、TW/HK/MO→繁体字)を優先し、
 * 地域が無い裸の"zh"はUnicode CLDRの一般的な既定(簡体字)に倣う。スクリプトサブタグ
 * ("zh-Hans"/"zh-Hant")が明示されていればそれを最優先する。
 */
function normalizeTag(tag: string): LocaleCode | null {
  const lower = tag.toLowerCase()
  if (lower.startsWith('ja')) return 'ja'
  if (lower.startsWith('ko')) return 'ko'
  if (lower.startsWith('es')) return 'es'
  if (lower.startsWith('pt')) return 'pt'
  if (lower.startsWith('id')) return 'id'
  if (lower.startsWith('en')) return 'en'
  if (lower.startsWith('zh')) {
    if (lower.includes('hant') || lower.endsWith('-tw') || lower.endsWith('-hk') || lower.endsWith('-mo')) return 'zh-Hant'
    return 'zh-Hans'
  }
  return null
}

/**
 * navigator.languages(優先順の配列)を先頭から順に正規化し、最初に対応言語に当たったものを
 * 返す。全く該当しなければFALLBACK_LOCALE(英語)を返す(CEO指示「非対応言語の場合は英語」)。
 */
export function detectLocaleFromTags(tags: readonly string[]): LocaleCode {
  for (const tag of tags) {
    const normalized = normalizeTag(tag)
    if (normalized) return normalized
  }
  return FALLBACK_LOCALE
}
