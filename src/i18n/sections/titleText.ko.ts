import type { TitleTextDict } from './titleText'
import { titleTextDopaMilestoneKo } from './titleText.dopaMilestone.ko'
import { titleTextEndlessKo } from './titleText.endless.ko'
import { titleTextChallengeFriendKo } from './titleText.challengeFriend.ko'
import { titleTextWorldBattleKo } from './titleText.worldBattle.ko'

/** [多言語対応ラウンド] achievementText.ko.tsと同じ統合パターン(titleText版、全85件)。 */
export const titleTextKo: TitleTextDict = {
  ...titleTextDopaMilestoneKo,
  ...titleTextEndlessKo,
  ...titleTextChallengeFriendKo,
  ...titleTextWorldBattleKo,
}
