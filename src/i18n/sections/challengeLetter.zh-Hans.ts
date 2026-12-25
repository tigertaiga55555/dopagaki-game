import type { ChallengeLetterDict } from './challengeLetter'

export const challengeLetterZhHans: ChallengeLetterDict = {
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
    backToHomeButton: '返回首页',
    viewHistoryButton: '查看挑战记录',
    streakCount: (count) => `${count} STREAK`,
    percentValue: (value) => `${value}%`,
    freeUserHistoryLimitNotice: '免费用户只能查看最近5条记录。开通DOPA PASS即可查看完整记录。',
    listLoading: '加载中…',
    listLoadFailed: '列表加载失败。',
    filterEmpty: '没有符合该筛选条件的挑战',
    latestResultLabel: (resultLabel) => `最新: ${resultLabel}`,
  },

  receive: {
    loadingLetter: '正在加载挑战书…',
    errorNotFound: '未找到该挑战书。请确认链接是否正确。',
    errorNotConfigured: '挑战功能目前在此环境下不可用。',
    errorGeneric: '挑战书加载失败。请检查网络连接后重试。',
    heading: '挑战书已送达',
    subheading: '这是用来挑战这项记录的模式。',
    acceptButton: '接受挑战',
    targetLineEndless: (nickname, difficultyLabel, score) =>
      nickname ? `超越${nickname}的 ENDLESS ${difficultyLabel} ${score} STREAK吧` : `超越 ENDLESS ${difficultyLabel} ${score} STREAK吧`,
    targetLinePercent: (nickname, score) => (nickname ? `超越${nickname}的${score}%吧` : `超越${score}%吧`),
    beatRuleNote: '在相同条件下游玩，超过对方的记录即可获胜。',
    endlessWinDrawRule: (score) => `连续答对${score + 1}题即WIN，连续${score}题则为DRAW`,
    tiebreakNote: '最终DOPA%相同时，依次按通常获得DOPA%→正确率→最大COMBO判定（完全相同则为DRAW）',
  },

  result: {
    submitting: '正在提交结果…',
    submitFailed: '结果提交失败。请检查网络连接后重试。',
    retryButton: '再次挑战',
    heading: 'CHALLENGE RESULT',
    attemptCountLabel: (attemptNumber) => `第${attemptNumber}次挑战`,
    hostWithNickname: (nickname) => `发起者（${nickname}）`,
    youLabel: '你',
    yourRecordLabel: '你的记录',
    creatorRecordLabel: (nickname) => `${nickname}的记录`,
  },

  sent: {
    heading: '⚔️ 挑战书已完成！',
    performanceCaption: '这项记录将作为挑战者的比较对象',
    perfLabelFinalDopaPercent: '最终DOPA%',
    perfLabelBaseDopaPercent: '通常获得DOPA%',
    perfLabelAccuracy: '正确率',
    perfLabelMaxCombo: '最大COMBO',
    shareButton: '分享',
    copyButton: '复制链接',
    copiedButton: '已复制！',
    shareDialogTitle: 'DOPA GAME 挑战书',
    shareTextPercent: (nickname, modeLabel, score) => `来自${nickname}的挑战书！在${modeLabel}中记录了${score}%。有本事就超过这个记录！`,
    shareTextEndless: (nickname, difficultyLabel, score) => `来自${nickname}的挑战书！在ENDLESS ${difficultyLabel}中连续答对了${score}题。能突破吗？`,
  },

  history: {
    headerTitle: '挑战记录',
    backButton: '← 返回',
    plainBackButton: '返回',
    loadingHistory: '正在加载记录…',
    loadFailed: '记录加载失败。',
    emptyHistory: '还没有挑战记录',
    targetLabel: 'TARGET',
    baselineTitleYou: '你的基准记录',
    baselineTitleHost: '发起者的基准记录',
    baselineLabelFinalPercent: '最终%',
    baselineLabelBasePercent: '通常%',
    baselineLabelAccuracy: '正确率',
    baselineLabelCombo: 'COMBO',
    attemptChainSummary: (count, chain) => `挑战${count}次 ・ ${chain}`,
    attemptIndexLabel: (index) => `第${index}次`,
    attemptDetailLine: (finalPercent, basePercent, accuracyText, combo) =>
      `最终${finalPercent}% ・ 通常${basePercent}% ・ ${accuracyText} ・ COMBO${combo}`,
    truncatedNoticeButton: '仅显示最近5条记录（开通DOPA PASS可查看完整记录）',
    truncatedNoticeText: '仅显示最近5条记录（完整记录将随DOPA PASS开放）',
  },

  sentList: {
    title: '我创建的挑战',
    empty: '还没有创建过挑战',
    rowTitle: (scoreText) => `挑战：超越${scoreText}`,
    rowStatsLine: (challengerCount, attemptCount, clearedCount) => `挑战者 ${challengerCount}人 ・ 挑战 ${attemptCount}次 ・ 突破 ${clearedCount}人`,
  },

  participatedList: {
    title: '我参加的挑战',
    empty: '还没有参加过挑战',
    rowTitle: (nickname) => `挑战${nickname}`,
    rowStatsLine: (attemptCount) => `挑战${attemptCount}次`,
  },
}
