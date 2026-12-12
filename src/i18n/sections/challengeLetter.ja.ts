import type { ChallengeLetterDict } from './challengeLetter'

export const challengeLetterJa: ChallengeLetterDict = {
  modeLabel: {
    normal: '通常プレイ',
    finalTrial: 'FINAL DOPA TRIAL',
    challenge500: 'LIMIT BREAK',
    endless: 'ENDLESS',
  },
  modeLabelWithRange: {
    normal: '通常プレイ（0〜120%）',
    finalTrial: 'FINAL DOPA TRIAL（120〜200%）',
    challenge500: 'LIMIT BREAK（200〜500%）',
    endless: 'ENDLESS',
  },

  shared: {
    backToHomeButton: 'ホームへ戻る',
    viewHistoryButton: '挑戦の履歴を見る',
    streakCount: (count) => `${count}連続`,
    percentValue: (value) => `${value}％`,
    freeUserHistoryLimitNotice: '無料ユーザーは直近5件のみ表示されます。DOPA PASSで全履歴を表示できます。',
    listLoading: '読み込み中…',
    listLoadFailed: '一覧の読み込みに失敗しました。',
    filterEmpty: 'このフィルターに該当するChallengeはありません',
    latestResultLabel: (resultLabel) => `最新: ${resultLabel}`,
  },

  receive: {
    loadingLetter: '挑戦状を読み込み中…',
    errorNotFound: 'この挑戦状は見つかりませんでした。URLが正しいかご確認ください。',
    errorNotConfigured: 'Challenge機能は現在この環境では利用できません。',
    errorGeneric: '挑戦状の読み込みに失敗しました。通信環境をご確認のうえ、もう一度お試しください。',
    heading: '挑戦状が届きました',
    subheading: 'この記録に挑戦するためのモードです。',
    acceptButton: '挑戦する',
    targetLineEndless: (nickname, difficultyLabel, score) =>
      nickname ? `${nickname}の ENDLESS ${difficultyLabel} ${score} STREAKを超えろ` : `ENDLESS ${difficultyLabel} ${score} STREAKを超えろ`,
    targetLinePercent: (nickname, score) => (nickname ? `${nickname}の${score}%を超えろ` : `${score}%を超えろ`),
    beatRuleNote: '同じ条件でプレイし、相手の記録を超えれば勝利です。',
    endlessWinDrawRule: (score) => `${score + 1}連続正解でWIN　${score}連続ならDRAW`,
    tiebreakNote: '最終DOPA%が同じ場合、通常獲得DOPA%→正答率→最大COMBOの順で判定します（完全同値はDRAW）',
  },

  result: {
    submitting: '結果を送信中…',
    submitFailed: '結果の送信に失敗しました。通信環境をご確認のうえ、もう一度お試しください。',
    retryButton: 'もう一度挑戦する',
    heading: 'CHALLENGE RESULT',
    attemptCountLabel: (attemptNumber) => `挑戦${attemptNumber}回目`,
    hostWithNickname: (nickname) => `ホスト（${nickname}）`,
    youLabel: 'あなた',
    yourRecordLabel: 'あなたの記録',
    creatorRecordLabel: (nickname) => `${nickname}の記録`,
  },

  sent: {
    heading: '⚔️ 挑戦状が完成！',
    performanceCaption: 'この記録が挑戦者の比較対象になります',
    perfLabelFinalDopaPercent: '最終DOPA%',
    perfLabelBaseDopaPercent: '通常獲得DOPA%',
    perfLabelAccuracy: '正答率',
    perfLabelMaxCombo: '最大COMBO',
    shareButton: '共有する',
    copyButton: 'URLをコピー',
    copiedButton: 'コピーしました！',
    shareDialogTitle: 'ドパガキゲーム 挑戦状',
    shareTextPercent: (nickname, modeLabel, score) => `${nickname}からの挑戦状！${modeLabel}で${score}％を記録した。この記録を超えてみろ！`,
    shareTextEndless: (nickname, difficultyLabel, score) => `${nickname}からの挑戦状！ENDLESS ${difficultyLabel}で${score}連続を記録した。これ抜ける？`,
  },

  history: {
    headerTitle: '挑戦の履歴',
    backButton: '← 戻る',
    plainBackButton: '戻る',
    loadingHistory: '履歴を読み込み中…',
    loadFailed: '履歴の読み込みに失敗しました。',
    emptyHistory: 'まだ挑戦記録がありません',
    targetLabel: 'TARGET',
    baselineTitleYou: 'あなたの基準記録',
    baselineTitleHost: 'ホストの基準記録',
    baselineLabelFinalPercent: '最終%',
    baselineLabelBasePercent: '通常%',
    baselineLabelAccuracy: '正答率',
    baselineLabelCombo: 'COMBO',
    attemptChainSummary: (count, chain) => `挑戦${count}回 ・ ${chain}`,
    attemptIndexLabel: (index) => `${index}回目`,
    attemptDetailLine: (finalPercent, basePercent, accuracyText, combo) =>
      `最終${finalPercent}% ・ 通常${basePercent}% ・ ${accuracyText} ・ COMBO${combo}`,
    truncatedNoticeButton: '直近5件のみ表示しています（DOPA PASSで全履歴表示）',
    truncatedNoticeText: '直近5件のみ表示しています（DOPA PASSで全履歴表示予定）',
  },

  sentList: {
    title: '作成したChallenge',
    empty: 'まだ作成したChallengeはありません',
    rowTitle: (scoreText) => `${scoreText}への挑戦状`,
    rowStatsLine: (challengerCount, attemptCount, clearedCount) => `挑戦者 ${challengerCount}人 ・ ${attemptCount}回挑戦 ・ 突破 ${clearedCount}人`,
  },

  participatedList: {
    title: '参加したChallenge',
    empty: 'まだ参加したChallengeはありません',
    rowTitle: (nickname) => `${nickname}への挑戦`,
    rowStatsLine: (attemptCount) => `${attemptCount}回挑戦`,
  },
}
