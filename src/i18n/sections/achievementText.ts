import type { AchievementId } from '../../types'

/**
 * [多言語対応ラウンド] config/achievements.tsの全85個のAchievementDef（id/unlockCondition/
 * category/rarity/secretは一切翻訳しない——内部ロジック・解除判定・既存の解除済みフラグに
 * 影響させないため）のうち、翻訳対象の3フィールド（name/description/hint）だけを言語別に
 * 分離する。AchievementIdをキーにしたRecordなので、85個のうち1つでも欠けていれば
 * `tsc --noEmit`がコンパイルエラーとして検出する（CEO指示「未翻訳キーの自動検出」）。
 *
 * hintは元のAchievementDefでも`secret: true`の10個にしか存在しないoptionalフィールド
 * だが、ここでは全85個に対して型を揺らさないよう、non-secretの75個には単に`hint`を
 * 書かない（optional）運用にする。
 */
export interface AchievementTextEntry {
  name: string
  description: string
  hint?: string
}

export type AchievementTextDict = Record<AchievementId, AchievementTextEntry>
