import { describe, expect, it } from 'vitest'
import { detectLocaleFromTags } from './detectLocale'

describe('detectLocaleFromTags', () => {
  it('対応言語タグはそのまま対応するLocaleCodeへ正規化する', () => {
    expect(detectLocaleFromTags(['ja-JP'])).toBe('ja')
    expect(detectLocaleFromTags(['en-US'])).toBe('en')
    expect(detectLocaleFromTags(['ko-KR'])).toBe('ko')
    expect(detectLocaleFromTags(['es-MX'])).toBe('es')
    expect(detectLocaleFromTags(['pt-BR'])).toBe('pt')
    expect(detectLocaleFromTags(['id-ID'])).toBe('id')
  })

  it('中国語: 地域/スクリプトサブタグで簡体字・繁体字を判別する', () => {
    expect(detectLocaleFromTags(['zh-CN'])).toBe('zh-Hans')
    expect(detectLocaleFromTags(['zh-SG'])).toBe('zh-Hans')
    expect(detectLocaleFromTags(['zh-TW'])).toBe('zh-Hant')
    expect(detectLocaleFromTags(['zh-HK'])).toBe('zh-Hant')
    expect(detectLocaleFromTags(['zh-Hans-CN'])).toBe('zh-Hans')
    expect(detectLocaleFromTags(['zh-Hant-TW'])).toBe('zh-Hant')
    // 地域無しの裸の"zh"はCLDRの一般的な既定である簡体字を使う。
    expect(detectLocaleFromTags(['zh'])).toBe('zh-Hans')
  })

  it('非対応言語のみの場合は英語にフォールバックする', () => {
    expect(detectLocaleFromTags(['fr-FR', 'de-DE'])).toBe('en')
    expect(detectLocaleFromTags([])).toBe('en')
  })

  it('複数タグは優先順に試し、最初に対応したものを使う', () => {
    expect(detectLocaleFromTags(['fr-FR', 'ko-KR', 'en-US'])).toBe('ko')
  })
})
