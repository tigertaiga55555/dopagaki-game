import type { TitleTextDict } from './titleText'
import { titleTextDopaMilestonePt } from './titleText.dopaMilestone.pt'
import { titleTextEndlessPt } from './titleText.endless.pt'
import { titleTextChallengeFriendPt } from './titleText.challengeFriend.pt'
import { titleTextWorldBattlePt } from './titleText.worldBattle.pt'

/** [多言語対応ラウンド] achievementText.pt.tsと同じ統合パターン(titleText版、全85件)。 */
export const titleTextPt: TitleTextDict = {
  ...titleTextDopaMilestonePt,
  ...titleTextEndlessPt,
  ...titleTextChallengeFriendPt,
  ...titleTextWorldBattlePt,
}
