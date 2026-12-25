import type { EndlessPlayDict } from './endlessPlay'

export const endlessPlayZhHant: EndlessPlayDict = {
  difficultyLabels:   {
    beginner: '初級',
    intermediate: '中級',
    advanced: '高級',
  },
  selectHeading: '你能連續答對幾題？',
  selectSub: '1次失誤=結束　超時也會結束',
  advancedRule:   {
    badge: '⚠️ 高級規則',
    underlineExplainLine1: '帶底線的部分，',
    underlineExplainLine2: '指令要反過來',
    viewExampleButton: '查看規則(含範例)',
    examplePrompt: '！',
    exampleExplain: (word, correctWord) => `底線的「${word}」表示相反的意思 → 正確答案是「${correctWord}」`,
    noUnderlineNote: '(沒有底線的指令按字面意思理解)',
  },
  remainingToWinLabel: (n) => `還差${n}`,
  surpassStreakLabel: (score) => `超越${score}連續`,
  challengeThisRecordButton: '⚔️ 用這個記錄發送挑戰書',
  retryButton: '再來一次',
  changeDifficultyButton: '選擇難度',
  shareText: (difficultyLabel, streak) => `ENDLESS ${difficultyLabel} ${streak} STREAK。你能堅持多久？`,
}
