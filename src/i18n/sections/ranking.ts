import type { RankingCategoryId } from '../../types'

/**
 * [多言語対応ラウンド] rankDisplay.tsのformatRankLabel()が使う3要素。「未プレイ」「ランク外」は
 * 単純な単語訳で済むが、「{rank}位」は言語によって構造が異なる(英語なら"#12"、スペイン語なら
 * "Puesto 12"等)ため、ranked自体を各言語が完全な関数として提供する——文字列テンプレートの
 * 断片連結にしない。
 */
export interface RankLabelWords {
  unplayed: string
  outOfRank: string
  ranked: (rank: number) => string
}

export interface RankingDict {
  /** 見出し。既存のPROFILE/ACHIEVEMENT/RANKING等と同じ、短い英語の固定UIラベルとして全言語共通にする。 */
  heading: string
  topBadge: (limit: number) => string
  myRankSectionTitle: (categoryLabel: string) => string
  localBestFallback: (value: number, unit: string) => string
  empty: string
  noTitleSet: string
  viewOtherRecords: string
  categoryLabels: Record<RankingCategoryId, string>
  categoryUnits: Record<RankingCategoryId, string>
  rankLabelWords: RankLabelWords
}
