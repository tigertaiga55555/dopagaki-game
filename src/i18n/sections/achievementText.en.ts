import type { AchievementTextDict } from './achievementText'
import { achievementTextDopaMilestoneEn } from './achievementText.dopaMilestone.en'
import { achievementTextEndlessEn } from './achievementText.endless.en'
import { achievementTextChallengeFriendEn } from './achievementText.challengeFriend.en'
import { achievementTextWorldBattleEn } from './achievementText.worldBattle.en'

/**
 * [多言語対応ラウンド] 4つの並列翻訳エージェント(dopaMilestone/endless/challengeFriend/
 * worldBattle、disjointなAchievementIdの集合)の出力を1つに結合する、コーディネーター専用の
 * 機械的な統合ファイル。AchievementTextDict(= Record<AchievementId, {...}>、全85件必須)への
 * 型アノテーションにより、4つのグループを合わせて85件すべてが揃っていることを
 * `tsc --noEmit`が自動検証する——1件でも欠けていれば型エラーになる。
 */
export const achievementTextEn: AchievementTextDict = {
  ...achievementTextDopaMilestoneEn,
  ...achievementTextEndlessEn,
  ...achievementTextChallengeFriendEn,
  ...achievementTextWorldBattleEn,
}
