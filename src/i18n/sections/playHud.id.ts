import type { PlayHudDict } from './playHud'

export const playHudId: PlayHudDict = {
  muteToggleAriaLabel: 'Alihkan bisu',
  finalRushRemainingLabel: (sec) => `FINAL DOPA RUSH · sisa ${sec} detik`,
  comboFireLabel: (combo) => `🔥 ${combo} beruntun!`,
  comboLabel: (combo) => `${combo} beruntun`,
  comboMilestoneLabel: (combo) => `${combo} benar beruntun!`,
  comboBreakBigLabel: (n) => `Combo ${n} berakhir`,
  hundredPercentSubLabel: 'DOPA lengkap',
  finalTrialMilestone4Label: '4 / 16 berhasil!',
  finalTrialMilestoneHalfwayLabel: 'Separuh jalan! 8 / 16',
  finalTrialMilestone12Label: '12 / 16 berhasil!',
  finalTrialMilestone195Label: '195% tercapai!',
  finalTrialMilestoneClearLabel: (cleared, total) => `${cleared} / ${total} CLEAR`,
  finalTrialIntroSubtitle: 'Jawab 16 beruntun',
  limitBreakOverLabel: 'Melampaui 200%,',
  limitBreakMoreAheadLabel: 'masih ada lagi……',
  ultimateQuestionSubLabel: 'Selesaikan ini untuk 200%',
  perfectClearKanjiLabel: 'Penaklukan sempurna',
}
