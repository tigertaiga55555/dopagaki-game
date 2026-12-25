/**
 * [多言語対応ラウンド] config/titleRarityTheme.tsのバッジ文言（COMMON/RARE/EPIC/LEGENDARY/
 * MYTHIC/SECRET）の翻訳辞書。CEOの翻訳対象リストに明示的に含まれる「称号のレアリティ」
 * であり、かつブランド固有名称の例外リストには含まれていないため、DOPA RUSH等とは異なり
 * 言語ごとに翻訳する判断とした（最終報告で開示）。titleRarityTheme.ts自体の`label`
 * フィールド（内部デフォルト値として残置）は変更せず、実際の表示側はこの辞書を使う。
 */
export interface TitleRarityLabelDict {
  common: string
  rare: string
  epic: string
  legendary: string
  mythic: string
  /** SECRETはTitleRarityの5段階には属さない完全に別物の表示状態（titleRarityTheme.ts参照）。 */
  secret: string
}
