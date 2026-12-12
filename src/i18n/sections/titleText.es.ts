import type { TitleTextDict } from './titleText'
import { titleTextDopaMilestoneEs } from './titleText.dopaMilestone.es'
import { titleTextEndlessEs } from './titleText.endless.es'
import { titleTextChallengeFriendEs } from './titleText.challengeFriend.es'
import { titleTextWorldBattleEs } from './titleText.worldBattle.es'

/** [多言語対応ラウンド] achievementText.es.tsと同じ統合パターン(titleText版、全85件)。 */
export const titleTextEs: TitleTextDict = {
  ...titleTextDopaMilestoneEs,
  ...titleTextEndlessEs,
  ...titleTextChallengeFriendEs,
  ...titleTextWorldBattleEs,
}
