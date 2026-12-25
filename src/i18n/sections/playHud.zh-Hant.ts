import type { PlayHudDict } from './playHud'

export const playHudZhHant: PlayHudDict = {
  muteToggleAriaLabel: '切換靜音',
  finalRushRemainingLabel: (sec) => `FINAL DOPA RUSH · 剩餘${sec}秒`,
  comboFireLabel: (combo) => `🔥 連續${combo}次答對！`,
  comboLabel: (combo) => `連續${combo}次`,
  comboMilestoneLabel: (combo) => `連續答對${combo}題！`,
  comboBreakBigLabel: (n) => `連續${n}次中斷`,
  hundredPercentSubLabel: '完全體DOPA',
  finalTrialMilestone4Label: '4 / 16 突破！',
  finalTrialMilestoneHalfwayLabel: '過半突破！8 / 16',
  finalTrialMilestone12Label: '12 / 16 突破！',
  finalTrialMilestone195Label: '195% 達成！',
  finalTrialMilestoneClearLabel: (cleared, total) => `${cleared} / ${total} CLEAR`,
  finalTrialIntroSubtitle: '連續答對16題',
  limitBreakOverLabel: '超越200%，',
  limitBreakMoreAheadLabel: '還有更遠的地方……',
  ultimateQuestionSubLabel: '解開這題即可達到200%',
  perfectClearKanjiLabel: '完全攻略',
}
