import type { EndlessPlayDict } from './endlessPlay'

export const endlessPlayJa: EndlessPlayDict = {
  difficultyLabels:   {
    beginner: '初級',
    intermediate: '中級',
    advanced: '上級',
  },
  selectHeading: '何問連続で正解できる？',
  selectSub: '1 MISS = END　時間切れも終了',
  advancedRule:   {
    badge: '⚠️ 上級ルール',
    underlineExplainLine1: '下線が付いた部分は、',
    underlineExplainLine2: '指示を逆にする',
    viewExampleButton: 'ルールを見る（実例つき）',
    examplePrompt: 'を押せ！',
    exampleExplain: (word, correctWord) => `下線の「${word}」は逆の意味 → 正解は「${correctWord}」`,
    noUnderlineNote: '（下線なしの指示はそのままの意味で読む）',
  },
  remainingToWinLabel: (n) => `あと${n}`,
  surpassStreakLabel: (score) => `${score}連続を超えろ`,
  challengeThisRecordButton: '⚔️ この記録で挑戦状を送る',
  retryButton: 'もう一度',
  changeDifficultyButton: '難易度を選ぶ',
  shareText: (difficultyLabel, streak) => `ENDLESS ${difficultyLabel} ${streak} STREAK。どこまで耐えられる？`,
}
