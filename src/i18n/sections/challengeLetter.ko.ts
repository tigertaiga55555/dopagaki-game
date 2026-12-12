import type { ChallengeLetterDict } from './challengeLetter'

export const challengeLetterKo: ChallengeLetterDict = {
  modeLabel: {
    normal: '일반 플레이',
    finalTrial: 'FINAL DOPA TRIAL',
    challenge500: 'LIMIT BREAK',
    endless: 'ENDLESS',
  },
  modeLabelWithRange: {
    normal: '일반 플레이(0~120%)',
    finalTrial: 'FINAL DOPA TRIAL(120~200%)',
    challenge500: 'LIMIT BREAK(200~500%)',
    endless: 'ENDLESS',
  },

  shared: {
    backToHomeButton: '홈으로 돌아가기',
    viewHistoryButton: '도전 기록 보기',
    streakCount: (count) => `${count} STREAK`,
    percentValue: (value) => `${value}%`,
    freeUserHistoryLimitNotice: '무료 사용자는 최근 5건만 볼 수 있습니다. DOPA PASS로 전체 기록을 확인하세요.',
    listLoading: '불러오는 중…',
    listLoadFailed: '목록을 불러오지 못했습니다.',
    filterEmpty: '이 필터에 해당하는 도전장이 없습니다',
    latestResultLabel: (resultLabel) => `최신: ${resultLabel}`,
  },

  receive: {
    loadingLetter: '도전장을 불러오는 중…',
    errorNotFound: '이 도전장을 찾을 수 없습니다. URL이 올바른지 확인해 주세요.',
    errorNotConfigured: '도전장 기능은 현재 이 환경에서 사용할 수 없습니다.',
    errorGeneric: '도전장을 불러오지 못했습니다. 네트워크 상태를 확인한 후 다시 시도해 주세요.',
    heading: '도전장이 도착했습니다',
    subheading: '이 기록에 도전하는 모드입니다.',
    acceptButton: '도전하기',
    targetLineEndless: (nickname, difficultyLabel, score) =>
      nickname ? `${nickname}의 ENDLESS ${difficultyLabel} ${score} STREAK를 넘어라` : `ENDLESS ${difficultyLabel} ${score} STREAK를 넘어라`,
    targetLinePercent: (nickname, score) => (nickname ? `${nickname}의 ${score}%를 넘어라` : `${score}%를 넘어라`),
    beatRuleNote: '같은 조건으로 플레이해 상대의 기록을 넘으면 승리합니다.',
    endlessWinDrawRule: (score) => `${score + 1}연속 정답이면 WIN, ${score}연속이면 DRAW`,
    tiebreakNote: '최종 DOPA%가 같을 경우 기본 획득 DOPA% → 정답률 → 최대 COMBO 순으로 판정합니다(완전히 같으면 DRAW)',
  },

  result: {
    submitting: '결과를 전송하는 중…',
    submitFailed: '결과 전송에 실패했습니다. 네트워크 상태를 확인한 후 다시 시도해 주세요.',
    retryButton: '다시 도전하기',
    heading: 'CHALLENGE RESULT',
    attemptCountLabel: (attemptNumber) => `${attemptNumber}번째 도전`,
    hostWithNickname: (nickname) => `호스트 (${nickname})`,
    youLabel: '나',
    yourRecordLabel: '나의 기록',
    creatorRecordLabel: (nickname) => `${nickname}의 기록`,
  },

  sent: {
    heading: '⚔️ 도전장 완성!',
    performanceCaption: '이 기록이 도전자의 비교 대상이 됩니다',
    perfLabelFinalDopaPercent: '최종 DOPA%',
    perfLabelBaseDopaPercent: '기본 획득 DOPA%',
    perfLabelAccuracy: '정답률',
    perfLabelMaxCombo: '최대 COMBO',
    shareButton: '공유하기',
    copyButton: 'URL 복사',
    copiedButton: '복사했습니다!',
    shareDialogTitle: 'DOPA GAME 도전장',
    shareTextPercent: (nickname, modeLabel, score) => `${nickname}의 도전장! ${modeLabel}에서 ${score}%를 기록했다. 이 기록을 넘어봐!`,
    shareTextEndless: (nickname, difficultyLabel, score) => `${nickname}의 도전장! ENDLESS ${difficultyLabel}에서 ${score}연속을 기록했다. 뚫어볼래?`,
  },

  history: {
    headerTitle: '도전 기록',
    backButton: '← 뒤로',
    plainBackButton: '뒤로',
    loadingHistory: '기록을 불러오는 중…',
    loadFailed: '기록을 불러오지 못했습니다.',
    emptyHistory: '아직 도전 기록이 없습니다',
    targetLabel: 'TARGET',
    baselineTitleYou: '나의 기준 기록',
    baselineTitleHost: '호스트의 기준 기록',
    baselineLabelFinalPercent: '최종%',
    baselineLabelBasePercent: '기본%',
    baselineLabelAccuracy: '정답률',
    baselineLabelCombo: 'COMBO',
    attemptChainSummary: (count, chain) => `도전 ${count}회 ・ ${chain}`,
    attemptIndexLabel: (index) => `${index}번째`,
    attemptDetailLine: (finalPercent, basePercent, accuracyText, combo) =>
      `최종${finalPercent}% ・ 기본${basePercent}% ・ ${accuracyText} ・ COMBO${combo}`,
    truncatedNoticeButton: '최근 5건만 표시하고 있습니다(DOPA PASS로 전체 기록 보기)',
    truncatedNoticeText: '최근 5건만 표시하고 있습니다(DOPA PASS로 전체 기록 표시 예정)',
  },

  sentList: {
    title: '내가 만든 도전장',
    empty: '아직 만든 도전장이 없습니다',
    rowTitle: (scoreText) => `${scoreText}에 대한 도전장`,
    rowStatsLine: (challengerCount, attemptCount, clearedCount) => `도전자 ${challengerCount}명 ・ ${attemptCount}회 도전 ・ 돌파 ${clearedCount}명`,
  },

  participatedList: {
    title: '참가한 도전장',
    empty: '아직 참가한 도전장이 없습니다',
    rowTitle: (nickname) => `${nickname}에게 도전`,
    rowStatsLine: (attemptCount) => `${attemptCount}회 도전`,
  },
}
