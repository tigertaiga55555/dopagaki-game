import type { TitleTextDict } from './titleText'
import { titleTextDopaMilestoneId } from './titleText.dopaMilestone.id'
import { titleTextEndlessId } from './titleText.endless.id'
import { titleTextChallengeFriendId } from './titleText.challengeFriend.id'
import { titleTextWorldBattleId } from './titleText.worldBattle.id'

/** [多言語対応ラウンド] achievementText.id.tsと同じ統合パターン(titleText版、全85件)。 */
export const titleTextId: TitleTextDict = {
  ...titleTextDopaMilestoneId,
  ...titleTextEndlessId,
  ...titleTextChallengeFriendId,
  ...titleTextWorldBattleId,
}
