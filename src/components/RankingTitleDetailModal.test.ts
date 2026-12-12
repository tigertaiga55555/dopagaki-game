import { describe, expect, it } from 'vitest'
import { resolveRankingTitleDetailContent } from './RankingTitleDetailModal'
import { getAchievementDefById } from '../config/achievements'
import { TITLE_DEFS_BY_ID } from '../config/titles'
import { ja } from '../i18n/locales/ja'

/**
 * [多言語対応ラウンド] resolveRankingTitleDetailContentはt(Dictionary)を引数に取るよう
 * 変更された——このテストでは基準言語(ja)辞書を渡す。jaのachievementText/titleRarityの
 * 値は既存の日本語UI文言(achievements.ts/titles.ts/titleRarityTheme.ts)と1文字も変えずに
 * 移植されているため、この単体テストの期待値（'MYTHIC'・getAchievementDefById(...).description
 * 等）は従来どおり成立する。シークレットのマスク文字列だけ'？？？'から'???'へ変更した
 * （CEO指示: 全角Japaneseの？？？をASCIIの???へ統一）。
 */
describe('[称号レアリティ可視化ラウンド] resolveRankingTitleDetailContent', () => {
  it('通常(非SECRET)の称号は実績本体の説明文とレアリティラベルをそのまま返す(???に隠さない)', () => {
    const title = TITLE_DEFS_BY_ID.dopa500
    const content = resolveRankingTitleDetailContent(title, ja)
    expect(content.badgeLabel).toBe('MYTHIC')
    expect(content.description).toBe(getAchievementDefById(title.id)?.description)
    expect(content.description).not.toBe('???')
  })

  it('[CEO指示] SECRET実績の称号は実績内容(説明文)だけ???に隠す。バッジラベルはSECRET固定', () => {
    const title = TITLE_DEFS_BY_ID.endlessTripleCrown
    const content = resolveRankingTitleDetailContent(title, ja)
    expect(content.badgeLabel).toBe('SECRET')
    expect(content.description).toBe('???')
  })

  it('SECRETのもう一方(全部水の泡)でも同様に説明文が隠される', () => {
    const title = TITLE_DEFS_BY_ID.dopaFinalWipeout
    const content = resolveRankingTitleDetailContent(title, ja)
    expect(content.badgeLabel).toBe('SECRET')
    expect(content.description).toBe('???')
  })
})
