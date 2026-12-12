import type { TitleTextDict } from './titleText'
import { titleTextDopaMilestoneJa } from './titleText.dopaMilestone.ja'
import { titleTextEndlessJa } from './titleText.endless.ja'
import { titleTextChallengeFriendJa } from './titleText.challengeFriend.ja'
import { titleTextWorldBattleJa } from './titleText.worldBattle.ja'

/** [多言語対応ラウンド] achievementText.ja.tsと同じ統合パターン(titleText版、全85件)。 */
export const titleTextJa: TitleTextDict = {
  ...titleTextDopaMilestoneJa,
  ...titleTextEndlessJa,
  ...titleTextChallengeFriendJa,
  ...titleTextWorldBattleJa,
}
