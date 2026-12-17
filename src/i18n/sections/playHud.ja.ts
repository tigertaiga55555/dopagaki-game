import type { PlayHudDict } from './playHud'

export const playHudJa: PlayHudDict = {
  muteToggleAriaLabel: 'ミュート切り替え',
  finalRushRemainingLabel: (sec) => `FINAL DOPA RUSH ・残り${sec}秒`,
  comboFireLabel: (combo) => `🔥 ${combo}問連続正解中！`,
  comboLabel: (combo) => `${combo}問連続`,
  comboMilestoneLabel: (combo) => `${combo}問連続正解！`,
  comboBreakBigLabel: (n) => `${n}問連続で終了`,
  hundredPercentSubLabel: '完全体ドパガキ',
  finalTrialMilestone4Label: '4 / 16 突破！',
  finalTrialMilestoneHalfwayLabel: '折り返し突破！ 8 / 16',
  finalTrialMilestone12Label: '12 / 16 突破！',
  finalTrialMilestone195Label: '195% 到達！',
  finalTrialMilestoneClearLabel: (cleared, total) => `${cleared} / ${total} CLEAR`,
  finalTrialIntroSubtitle: '16問連続正解せよ',
  limitBreakOverLabel: '200%を超えて、',
  limitBreakMoreAheadLabel: 'まだ先がある……',
  ultimateQuestionSubLabel: 'これを解けば200%',
  perfectClearKanjiLabel: '完全攻略',
}
