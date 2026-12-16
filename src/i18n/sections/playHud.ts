/** [i18n再監査ラウンド] DOPA RUSHプレイ中HUD(PlayScreen.tsx/useRushGame.ts/useFinalTrial.ts/FinalFx.tsx/LimitBreakUnlockScreen.tsx)固有の文言。 */
export interface PlayHudDict {
  muteToggleAriaLabel: string
  finalRushRemainingLabel: (sec: number) => string
  comboFireLabel: (combo: number) => string
  comboLabel: (combo: number) => string
  comboMilestoneLabel: (combo: number) => string
  comboBreakBigLabel: (n: number) => string
  hundredPercentSubLabel: string
  finalTrialMilestone4Label: string
  finalTrialMilestoneHalfwayLabel: string
  finalTrialMilestone12Label: string
  finalTrialMilestone195Label: string
  finalTrialMilestoneClearLabel: (cleared: number, total: number) => string
  finalTrialIntroSubtitle: string
  limitBreakOverLabel: string
  limitBreakMoreAheadLabel: string
  ultimateQuestionSubLabel: string
  perfectClearKanjiLabel: string
}
