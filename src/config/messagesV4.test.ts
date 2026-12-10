import { describe, expect, it } from 'vitest'
import { SHARE_HASHTAG, buildShareText } from './messagesV4'

/**
 * [公開後アップデートラウンド] buildShareText()の全分岐（通常/FINAL DOPA TRIAL/
 * Challenge500、それぞれのクリア有無）で、SHARE_HASHTAGが必ず1個だけ含まれることを
 * 直接確認する（share機能全体の唯一の生成元のため、ここで保証すれば
 * utils/share.ts経由の画像共有・結果コピー・フォールバックの全経路に伝播する）。
 */
describe('buildShareText: SHARE_HASHTAGを必ず1個だけ含む', () => {
  it('通常（finalTrial/challenge500どちらも無し）', () => {
    const text = buildShareText(80, 'テストタイプ')
    expect(text.split(SHARE_HASHTAG).length - 1).toBe(1)
  })

  it('通常・100%超え', () => {
    const text = buildShareText(150, 'テストタイプ')
    expect(text.split(SHARE_HASHTAG).length - 1).toBe(1)
  })

  it('FINAL DOPA TRIAL・未クリア', () => {
    const text = buildShareText(120, 'テストタイプ', { trialsCleared: 9, cleared200: false })
    expect(text.split(SHARE_HASHTAG).length - 1).toBe(1)
  })

  it('FINAL DOPA TRIAL・200%クリア', () => {
    const text = buildShareText(200, 'テストタイプ', { trialsCleared: 16, cleared200: true })
    expect(text.split(SHARE_HASHTAG).length - 1).toBe(1)
  })

  it('Challenge500・未クリア', () => {
    const text = buildShareText(250, 'テストタイプ', undefined, { floor: 250, cleared: false })
    expect(text.split(SHARE_HASHTAG).length - 1).toBe(1)
  })

  it('Challenge500・クリア', () => {
    const text = buildShareText(500, 'テストタイプ', undefined, { floor: 500, cleared: true })
    expect(text.split(SHARE_HASHTAG).length - 1).toBe(1)
  })
})
