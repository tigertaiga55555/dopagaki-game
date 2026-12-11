import { describe, expect, it } from 'vitest'
import { resolveRankingTitleDetailContent } from './RankingTitleDetailModal'
import { getAchievementDefById } from '../config/achievements'
import { TITLE_DEFS_BY_ID } from '../config/titles'

describe('[称号レアリティ可視化ラウンド] resolveRankingTitleDetailContent', () => {
  it('通常(非SECRET)の称号は実績本体の説明文とレアリティラベルをそのまま返す(???に隠さない)', () => {
    const title = TITLE_DEFS_BY_ID.dopa500
    const content = resolveRankingTitleDetailContent(title)
    expect(content.badgeLabel).toBe('MYTHIC')
    expect(content.description).toBe(getAchievementDefById(title.id)?.description)
    expect(content.description).not.toBe('？？？')
  })

  it('[CEO指示] SECRET実績の称号は実績内容(説明文)だけ???に隠す。バッジラベルはSECRET固定', () => {
    const title = TITLE_DEFS_BY_ID.endlessTripleCrown
    const content = resolveRankingTitleDetailContent(title)
    expect(content.badgeLabel).toBe('SECRET')
    expect(content.description).toBe('？？？')
  })

  it('SECRETのもう一方(全部水の泡)でも同様に説明文が隠される', () => {
    const title = TITLE_DEFS_BY_ID.dopaFinalWipeout
    const content = resolveRankingTitleDetailContent(title)
    expect(content.badgeLabel).toBe('SECRET')
    expect(content.description).toBe('？？？')
  })
})
