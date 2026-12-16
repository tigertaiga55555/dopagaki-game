import type { PlayHudDict } from './playHud'

export const playHudZhHans: PlayHudDict = {
  muteToggleAriaLabel: '切换静音',
  finalRushRemainingLabel: (sec) => `FINAL DOPA RUSH · 剩余${sec}秒`,
  comboFireLabel: (combo) => `🔥 连续${combo}次答对！`,
  comboLabel: (combo) => `连续${combo}次`,
  comboMilestoneLabel: (combo) => `连续答对${combo}题！`,
  comboBreakBigLabel: (n) => `连续${n}次中断`,
  hundredPercentSubLabel: '完全体DOPA',
  finalTrialMilestone4Label: '4 / 16 突破！',
  finalTrialMilestoneHalfwayLabel: '过半突破！8 / 16',
  finalTrialMilestone12Label: '12 / 16 突破！',
  finalTrialMilestone195Label: '195% 达成！',
  finalTrialMilestoneClearLabel: (cleared, total) => `${cleared} / ${total} CLEAR`,
  finalTrialIntroSubtitle: '连续答对16题',
  limitBreakOverLabel: '超越200%，',
  limitBreakMoreAheadLabel: '还有更远的地方……',
  ultimateQuestionSubLabel: '解开这题即可达到200%',
  perfectClearKanjiLabel: '完全攻略',
}
