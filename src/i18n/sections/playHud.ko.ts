import type { PlayHudDict } from './playHud'

export const playHudKo: PlayHudDict = {
  muteToggleAriaLabel: '음소거 전환',
  finalRushRemainingLabel: (sec) => `FINAL DOPA RUSH · 남은 시간 ${sec}초`,
  comboFireLabel: (combo) => `🔥 ${combo}연속 정답!`,
  comboLabel: (combo) => `${combo}연속`,
  comboMilestoneLabel: (combo) => `${combo}문제 연속 정답!`,
  comboBreakBigLabel: (n) => `${n}연속에서 종료`,
  hundredPercentSubLabel: '완전체 DOPA',
  finalTrialMilestone4Label: '4 / 16 돌파!',
  finalTrialMilestoneHalfwayLabel: '절반 돌파! 8 / 16',
  finalTrialMilestone12Label: '12 / 16 돌파!',
  finalTrialMilestone195Label: '195% 도달!',
  finalTrialMilestoneClearLabel: (cleared, total) => `${cleared} / ${total} CLEAR`,
  finalTrialIntroSubtitle: '16문제 연속 정답하라',
  limitBreakOverLabel: '200%를 넘어서,',
  limitBreakMoreAheadLabel: '아직 그 너머가 있다……',
  ultimateQuestionSubLabel: '이걸 풀면 200%',
  perfectClearKanjiLabel: '완전 공략',
}
