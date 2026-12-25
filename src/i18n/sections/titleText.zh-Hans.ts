import type { TitleTextDict } from './titleText'
import { titleTextDopaMilestoneZhHans } from './titleText.dopaMilestone.zh-Hans'
import { titleTextEndlessZhHans } from './titleText.endless.zh-Hans'
import { titleTextChallengeFriendZhHans } from './titleText.challengeFriend.zh-Hans'
import { titleTextWorldBattleZhHans } from './titleText.worldBattle.zh-Hans'

/** [多言語対応ラウンド] achievementText.zh-Hans.tsと同じ統合パターン(titleText版、全85件)。 */
export const titleTextZhHans: TitleTextDict = {
  ...titleTextDopaMilestoneZhHans,
  ...titleTextEndlessZhHans,
  ...titleTextChallengeFriendZhHans,
  ...titleTextWorldBattleZhHans,
}
