import type { AchievementId } from '../../types'

/**
 * [多言語対応ラウンド] config/titles.tsの全85個のTitleDefのうち、翻訳対象の2フィールド
 * （name/description）だけを言語別に分離する。TitleDef.idの型は`TitleId = string`という
 * 緩いエイリアスだが(types.ts)、運用上は常に対応するAchievementIdと同じ文字列値を使う
 * 1:1規約（achievements.test.tsで保証）になっているため、ここではAchievementIdをキーにした
 * Recordとして定義し、ranking.ts等と同じ「`tsc --noEmit`で欠落を自動検出できる」構造を
 * 保つ（この規約が守られていることはachievements.test.tsが既に保証しているため、TitleId
 * ではなくAchievementIdをキーにしても安全）。rarity/unlockedByAchievementIdは翻訳しない。
 */
export interface TitleTextEntry {
  name: string
  description: string
}

export type TitleTextDict = Record<AchievementId, TitleTextEntry>
