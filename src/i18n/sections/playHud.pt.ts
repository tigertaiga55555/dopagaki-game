import type { PlayHudDict } from './playHud'

export const playHudPt: PlayHudDict = {
  muteToggleAriaLabel: 'Alternar mudo',
  finalRushRemainingLabel: (sec) => `FINAL DOPA RUSH · ${sec}s restantes`,
  comboFireLabel: (combo) => `🔥 ${combo} seguidas!`,
  comboLabel: (combo) => `${combo} seguidas`,
  comboMilestoneLabel: (combo) => `${combo} certas seguidas!`,
  comboBreakBigLabel: (n) => `Combo de ${n} encerrada`,
  hundredPercentSubLabel: 'DOPA completo',
  finalTrialMilestone4Label: '4 / 16 superado!',
  finalTrialMilestoneHalfwayLabel: 'Metade superada! 8 / 16',
  finalTrialMilestone12Label: '12 / 16 superado!',
  finalTrialMilestone195Label: '195% alcançado!',
  finalTrialMilestoneClearLabel: (cleared, total) => `${cleared} / ${total} CLEAR`,
  finalTrialIntroSubtitle: 'Acerte 16 seguidas',
  limitBreakOverLabel: 'Além dos 200%,',
  limitBreakMoreAheadLabel: 'ainda há mais……',
  ultimateQuestionSubLabel: 'Resolva isto para 200%',
  perfectClearKanjiLabel: 'Vitória perfeita',
}
