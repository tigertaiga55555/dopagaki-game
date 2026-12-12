import type { ChallengeLetterDict } from './challengeLetter'

export const challengeLetterZhHant: ChallengeLetterDict = {
  modeLabel: {
    normal: '普通模式',
    finalTrial: 'FINAL DOPA TRIAL',
    challenge500: 'LIMIT BREAK',
    endless: 'ENDLESS',
  },
  modeLabelWithRange: {
    normal: '普通模式（0〜120%）',
    finalTrial: 'FINAL DOPA TRIAL（120〜200%）',
    challenge500: 'LIMIT BREAK（200〜500%）',
    endless: 'ENDLESS',
  },

  shared: {
    backToHomeButton: '返回首頁',
    viewHistoryButton: '查看挑戰記錄',
    streakCount: (count) => `${count} STREAK`,
    percentValue: (value) => `${value}%`,
    freeUserHistoryLimitNotice: '免費使用者只能查看最近5筆記錄。開通DOPA PASS即可查看完整記錄。',
    listLoading: '載入中…',
    listLoadFailed: '清單載入失敗。',
    filterEmpty: '沒有符合此篩選條件的挑戰',
    latestResultLabel: (resultLabel) => `最新: ${resultLabel}`,
  },

  receive: {
    loadingLetter: '正在載入挑戰書…',
    errorNotFound: '找不到這份挑戰書。請確認連結是否正確。',
    errorNotConfigured: '挑戰功能目前在此環境下無法使用。',
    errorGeneric: '挑戰書載入失敗。請確認網路連線後再試一次。',
    heading: '挑戰書已送達',
    subheading: '這是用來挑戰這項記錄的模式。',
    acceptButton: '接受挑戰',
    targetLineEndless: (nickname, difficultyLabel, score) =>
      nickname ? `超越${nickname}的 ENDLESS ${difficultyLabel} ${score} STREAK吧` : `超越 ENDLESS ${difficultyLabel} ${score} STREAK吧`,
    targetLinePercent: (nickname, score) => (nickname ? `超越${nickname}的${score}%吧` : `超越${score}%吧`),
    beatRuleNote: '在相同條件下遊玩，超過對方的記錄即可獲勝。',
    endlessWinDrawRule: (score) => `連續答對${score + 1}題即WIN，連續${score}題則為DRAW`,
    tiebreakNote: '最終DOPA%相同時，依序以通常獲得DOPA%→正確率→最大COMBO判定（完全相同則為DRAW）',
  },

  result: {
    submitting: '正在送出結果…',
    submitFailed: '結果送出失敗。請確認網路連線後再試一次。',
    retryButton: '再次挑戰',
    heading: 'CHALLENGE RESULT',
    attemptCountLabel: (attemptNumber) => `第${attemptNumber}次挑戰`,
    hostWithNickname: (nickname) => `發起者（${nickname}）`,
    youLabel: '你',
    yourRecordLabel: '你的記錄',
    creatorRecordLabel: (nickname) => `${nickname}的記錄`,
  },

  sent: {
    heading: '⚔️ 挑戰書已完成！',
    performanceCaption: '這項記錄將作為挑戰者的比較對象',
    perfLabelFinalDopaPercent: '最終DOPA%',
    perfLabelBaseDopaPercent: '通常獲得DOPA%',
    perfLabelAccuracy: '正確率',
    perfLabelMaxCombo: '最大COMBO',
    shareButton: '分享',
    copyButton: '複製連結',
    copiedButton: '已複製！',
    shareDialogTitle: 'DOPA GAME 挑戰書',
    shareTextPercent: (nickname, modeLabel, score) => `來自${nickname}的挑戰書！在${modeLabel}中記錄了${score}%。有本事就超過這個記錄！`,
    shareTextEndless: (nickname, difficultyLabel, score) => `來自${nickname}的挑戰書！在ENDLESS ${difficultyLabel}中連續答對了${score}題。能突破嗎？`,
  },

  history: {
    headerTitle: '挑戰記錄',
    backButton: '← 返回',
    plainBackButton: '返回',
    loadingHistory: '正在載入記錄…',
    loadFailed: '記錄載入失敗。',
    emptyHistory: '還沒有挑戰記錄',
    targetLabel: 'TARGET',
    baselineTitleYou: '你的基準記錄',
    baselineTitleHost: '發起者的基準記錄',
    baselineLabelFinalPercent: '最終%',
    baselineLabelBasePercent: '通常%',
    baselineLabelAccuracy: '正確率',
    baselineLabelCombo: 'COMBO',
    attemptChainSummary: (count, chain) => `挑戰${count}次 ・ ${chain}`,
    attemptIndexLabel: (index) => `第${index}次`,
    attemptDetailLine: (finalPercent, basePercent, accuracyText, combo) =>
      `最終${finalPercent}% ・ 通常${basePercent}% ・ ${accuracyText} ・ COMBO${combo}`,
    truncatedNoticeButton: '僅顯示最近5筆記錄（開通DOPA PASS可查看完整記錄）',
    truncatedNoticeText: '僅顯示最近5筆記錄（完整記錄將隨DOPA PASS開放）',
  },

  sentList: {
    title: '我建立的挑戰',
    empty: '還沒有建立過挑戰',
    rowTitle: (scoreText) => `挑戰：超越${scoreText}`,
    rowStatsLine: (challengerCount, attemptCount, clearedCount) => `挑戰者 ${challengerCount}人 ・ 挑戰 ${attemptCount}次 ・ 突破 ${clearedCount}人`,
  },

  participatedList: {
    title: '我參加的挑戰',
    empty: '還沒有參加過挑戰',
    rowTitle: (nickname) => `挑戰${nickname}`,
    rowStatsLine: (attemptCount) => `挑戰${attemptCount}次`,
  },
}
