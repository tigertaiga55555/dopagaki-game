import type { ChallengeLetterDict } from './challengeLetter'

export const challengeLetterEn: ChallengeLetterDict = {
  modeLabel: {
    normal: 'Normal Play',
    finalTrial: 'FINAL DOPA TRIAL',
    challenge500: 'LIMIT BREAK',
    endless: 'ENDLESS',
  },
  modeLabelWithRange: {
    normal: 'Normal Play (0–120%)',
    finalTrial: 'FINAL DOPA TRIAL (120–200%)',
    challenge500: 'LIMIT BREAK (200–500%)',
    endless: 'ENDLESS',
  },

  shared: {
    backToHomeButton: 'Back to Home',
    viewHistoryButton: 'View Challenge History',
    streakCount: (count) => `${count} STREAK`,
    percentValue: (value) => `${value}%`,
    freeUserHistoryLimitNotice: 'Free users only see the last 5 attempts. Get DOPA PASS to see the full history.',
    listLoading: 'Loading…',
    listLoadFailed: 'Failed to load the list.',
    filterEmpty: 'No Challenges match this filter',
    latestResultLabel: (resultLabel) => `Latest: ${resultLabel}`,
  },

  receive: {
    loadingLetter: 'Loading the Challenge…',
    errorNotFound: 'This Challenge could not be found. Please check that the URL is correct.',
    errorNotConfigured: 'The Challenge feature is not available in this environment right now.',
    errorGeneric: 'Failed to load the Challenge. Please check your connection and try again.',
    heading: 'A Challenge Has Arrived',
    subheading: 'This mode lets you take on this record.',
    acceptButton: 'Accept Challenge',
    targetLineEndless: (nickname, difficultyLabel, score) =>
      nickname
        ? `Beat ${nickname}'s ENDLESS ${difficultyLabel} streak — ${score} STREAK!`
        : `Beat the ENDLESS ${difficultyLabel} streak — ${score} STREAK!`,
    targetLinePercent: (nickname, score) => (nickname ? `Beat ${nickname}'s ${score}%!` : `Beat the ${score}%!`),
    beatRuleNote: 'Play under the same conditions — beat their record to win.',
    endlessWinDrawRule: (score) => `${score + 1} in a row wins. Match ${score} in a row for a DRAW.`,
    tiebreakNote:
      'If the final DOPA% ties, the base DOPA% earned, then accuracy, then max COMBO decide the result (an exact tie is a DRAW)',
  },

  result: {
    submitting: 'Submitting result…',
    submitFailed: 'Failed to submit the result. Please check your connection and try again.',
    retryButton: 'Try Again',
    heading: 'CHALLENGE RESULT',
    attemptCountLabel: (attemptNumber) => `Attempt #${attemptNumber}`,
    hostWithNickname: (nickname) => `Host (${nickname})`,
    youLabel: 'You',
    yourRecordLabel: 'Your Record',
    creatorRecordLabel: (nickname) => `${nickname}'s Record`,
  },

  sent: {
    heading: '⚔️ Challenge Ready!',
    performanceCaption: 'This record is what challengers will be compared against',
    perfLabelFinalDopaPercent: 'Final DOPA%',
    perfLabelBaseDopaPercent: 'Base DOPA%',
    perfLabelAccuracy: 'Accuracy',
    perfLabelMaxCombo: 'Max COMBO',
    shareButton: 'Share',
    copyButton: 'Copy URL',
    copiedButton: 'Copied!',
    shareDialogTitle: 'DOPA GAME Challenge',
    shareTextPercent: (nickname, modeLabel, score) => `${nickname}'s Challenge! Scored ${score}% in ${modeLabel}. Think you can beat it?`,
    shareTextEndless: (nickname, difficultyLabel, score) =>
      `${nickname}'s Challenge! Hit a streak of ${score} in ENDLESS ${difficultyLabel}. Can you top it?`,
  },

  history: {
    headerTitle: 'Challenge History',
    backButton: '← Back',
    plainBackButton: 'Back',
    loadingHistory: 'Loading history…',
    loadFailed: 'Failed to load the history.',
    emptyHistory: 'No attempts yet',
    targetLabel: 'TARGET',
    baselineTitleYou: 'Your Baseline',
    baselineTitleHost: "Host's Baseline",
    baselineLabelFinalPercent: 'Final %',
    baselineLabelBasePercent: 'Base %',
    baselineLabelAccuracy: 'Accuracy',
    baselineLabelCombo: 'COMBO',
    attemptChainSummary: (count, chain) => `${count} attempts · ${chain}`,
    attemptIndexLabel: (index) => `#${index}`,
    attemptDetailLine: (finalPercent, basePercent, accuracyText, combo) =>
      `Final ${finalPercent}% · Base ${basePercent}% · ${accuracyText} · COMBO ${combo}`,
    truncatedNoticeButton: 'Showing only the last 5 attempts (unlock the full history with DOPA PASS)',
    truncatedNoticeText: 'Showing only the last 5 attempts (full history coming with DOPA PASS)',
  },

  sentList: {
    title: 'Challenges Sent',
    empty: "You haven't sent any Challenges yet",
    rowTitle: (scoreText) => `Challenge: Beat ${scoreText}`,
    rowStatsLine: (challengerCount, attemptCount, clearedCount) =>
      `${challengerCount} challengers · ${attemptCount} attempts · ${clearedCount} cleared`,
  },

  participatedList: {
    title: 'Challenges Joined',
    empty: "You haven't joined any Challenges yet",
    rowTitle: (nickname) => `Challenge vs ${nickname}`,
    rowStatsLine: (attemptCount) => `${attemptCount} attempts`,
  },
}
