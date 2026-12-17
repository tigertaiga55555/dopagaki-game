import type { EndlessPlayDict } from './endlessPlay'

export const endlessPlayZhHans: EndlessPlayDict = {
  difficultyLabels:   {
    beginner: '初级',
    intermediate: '中级',
    advanced: '高级',
  },
  selectHeading: '你能连续答对几题？',
  selectSub: '1次失误=结束　超时也会结束',
  advancedRule:   {
    badge: '⚠️ 高级规则',
    underlineExplainLine1: '带下划线的部分，',
    underlineExplainLine2: '指令要反着来',
    viewExampleButton: '查看规则(含示例)',
    examplePrompt: '！',
    exampleExplain: (word, correctWord) => `下划线的「${word}」表示相反的意思 → 正确答案是「${correctWord}」`,
    noUnderlineNote: '(没有下划线的指令按字面意思理解)',
  },
  remainingToWinLabel: (n) => `还差${n}`,
  surpassStreakLabel: (score) => `超越${score}连续`,
  challengeThisRecordButton: '⚔️ 用这个记录发送挑战书',
  retryButton: '再来一次',
  changeDifficultyButton: '选择难度',
  shareText: (difficultyLabel, streak) => `ENDLESS ${difficultyLabel} ${streak} STREAK。你能坚持多久？`,
}
