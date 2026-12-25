import { describe, expect, it } from 'vitest'
import { SUPPORTED_LOCALES } from '../i18n/localeCodes'
import { buildShareText, getShareHashtags } from './messagesV4'

const JA_HASHTAGS = '#ドパガキ #ドパガキゲーム'

describe('getShareHashtags: 表示言語ごとの固定ハッシュタグ', () => {
  it.each(SUPPORTED_LOCALES)('%s', (locale) => {
    expect(getShareHashtags(locale)).toBe(locale === 'ja' ? JA_HASHTAGS : '#DOPAGAME #Gaming')
  })
})

/**
 * [公開後アップデートラウンド] buildShareText()の全分岐（通常/FINAL DOPA TRIAL/
 * Challenge500、それぞれのクリア有無）で、ハッシュタグが必ず1回だけ含まれることを
 * 直接確認する（share機能全体の唯一の生成元のため、ここで保証すれば
 * utils/share.ts経由の画像共有・結果コピー・フォールバックの全経路に伝播する）。
 */
describe('buildShareText: ハッシュタグを必ず1回だけ含む', () => {
  it('通常（finalTrial/challenge500どちらも無し）', () => {
    const text = buildShareText(80, 'テストタイプ')
    expect(text.split(JA_HASHTAGS).length - 1).toBe(1)
  })

  it('通常・100%超え', () => {
    const text = buildShareText(150, 'テストタイプ')
    expect(text.split(JA_HASHTAGS).length - 1).toBe(1)
  })

  it('FINAL DOPA TRIAL・未クリア', () => {
    const text = buildShareText(120, 'テストタイプ', { trialsCleared: 9, cleared200: false })
    expect(text.split(JA_HASHTAGS).length - 1).toBe(1)
  })

  it('FINAL DOPA TRIAL・200%クリア', () => {
    const text = buildShareText(200, 'テストタイプ', { trialsCleared: 16, cleared200: true })
    expect(text.split(JA_HASHTAGS).length - 1).toBe(1)
  })

  it('Challenge500・未クリア', () => {
    const text = buildShareText(250, 'テストタイプ', undefined, { floor: 250, cleared: false })
    expect(text.split(JA_HASHTAGS).length - 1).toBe(1)
  })

  it('Challenge500・クリア', () => {
    const text = buildShareText(500, 'テストタイプ', undefined, { floor: 500, cleared: true })
    expect(text.split(JA_HASHTAGS).length - 1).toBe(1)
  })
})
