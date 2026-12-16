import type { PlayHudDict } from './playHud'

export const playHudEn: PlayHudDict = {
  muteToggleAriaLabel: 'Toggle mute',
  finalRushRemainingLabel: (sec) => `FINAL DOPA RUSH · ${sec}s left`,
  comboFireLabel: (combo) => `🔥 ${combo} in a row!`,
  comboLabel: (combo) => `${combo} combo`,
  comboMilestoneLabel: (combo) => `${combo} correct in a row!`,
  comboBreakBigLabel: (n) => `Combo of ${n} ended`,
  hundredPercentSubLabel: 'Complete DOPA Form',
  finalTrialMilestone4Label: '4 / 16 cleared!',
  finalTrialMilestoneHalfwayLabel: 'Halfway there! 8 / 16',
  finalTrialMilestone12Label: '12 / 16 cleared!',
  finalTrialMilestone195Label: '195% reached!',
  finalTrialMilestoneClearLabel: (cleared, total) => `${cleared} / ${total} CLEAR`,
  finalTrialIntroSubtitle: 'Answer 16 in a row',
  limitBreakOverLabel: 'Beyond 200%,',
  limitBreakMoreAheadLabel: "there's still more ahead……",
  ultimateQuestionSubLabel: 'Solve this for 200%',
  perfectClearKanjiLabel: 'Flawless Clear',
}
