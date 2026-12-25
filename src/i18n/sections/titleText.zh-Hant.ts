import type { TitleTextDict } from './titleText'
import { titleTextDopaMilestoneZhHant } from './titleText.dopaMilestone.zh-Hant'
import { titleTextEndlessZhHant } from './titleText.endless.zh-Hant'
import { titleTextChallengeFriendZhHant } from './titleText.challengeFriend.zh-Hant'
import { titleTextWorldBattleZhHant } from './titleText.worldBattle.zh-Hant'

/** [多言語対応ラウンド] achievementText.zh-Hant.tsと同じ統合パターン(titleText版、全85件)。 */
export const titleTextZhHant: TitleTextDict = {
  ...titleTextDopaMilestoneZhHant,
  ...titleTextEndlessZhHant,
  ...titleTextChallengeFriendZhHant,
  ...titleTextWorldBattleZhHant,
}
