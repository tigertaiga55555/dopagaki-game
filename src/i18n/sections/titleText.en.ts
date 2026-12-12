import type { TitleTextDict } from './titleText'
import { titleTextDopaMilestoneEn } from './titleText.dopaMilestone.en'
import { titleTextEndlessEn } from './titleText.endless.en'
import { titleTextChallengeFriendEn } from './titleText.challengeFriend.en'
import { titleTextWorldBattleEn } from './titleText.worldBattle.en'

/** [多言語対応ラウンド] achievementText.en.tsと同じ統合パターン(titleText版、全85件)。 */
export const titleTextEn: TitleTextDict = {
  ...titleTextDopaMilestoneEn,
  ...titleTextEndlessEn,
  ...titleTextChallengeFriendEn,
  ...titleTextWorldBattleEn,
}
