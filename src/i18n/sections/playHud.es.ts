import type { PlayHudDict } from './playHud'

export const playHudEs: PlayHudDict = {
  muteToggleAriaLabel: 'Alternar silencio',
  finalRushRemainingLabel: (sec) => `FINAL DOPA RUSH · ${sec}s restantes`,
  comboFireLabel: (combo) => `🔥 ¡${combo} seguidas!`,
  comboLabel: (combo) => `${combo} seguidas`,
  comboMilestoneLabel: (combo) => `¡${combo} correctas seguidas!`,
  comboBreakBigLabel: (n) => `Combo de ${n} terminada`,
  hundredPercentSubLabel: 'DOPA completo',
  finalTrialMilestone4Label: '¡4 / 16 superado!',
  finalTrialMilestoneHalfwayLabel: '¡Mitad superada! 8 / 16',
  finalTrialMilestone12Label: '¡12 / 16 superado!',
  finalTrialMilestone195Label: '¡195% alcanzado!',
  finalTrialMilestoneClearLabel: (cleared, total) => `${cleared} / ${total} CLEAR`,
  finalTrialIntroSubtitle: 'Acierta 16 seguidas',
  limitBreakOverLabel: 'Más allá del 200%,',
  limitBreakMoreAheadLabel: 'todavía hay más……',
  ultimateQuestionSubLabel: 'Resuelve esto para el 200%',
  perfectClearKanjiLabel: 'Despeje perfecto',
}
