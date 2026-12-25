import type { EndlessPlayDict } from './endlessPlay'

export const endlessPlayEn: EndlessPlayDict = {
  difficultyLabels:   {
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced',
  },
  selectHeading: 'How many in a row can you get?',
  selectSub: '1 MISS = END — running out of time also ends it',
  advancedRule:   {
    badge: '⚠️ Advanced rule',
    underlineExplainLine1: 'Underlined parts',
    underlineExplainLine2: 'reverse the instruction',
    viewExampleButton: 'See the rule (with example)',
    examplePrompt: '!',
    exampleExplain: (word, correctWord) => `The underlined "${word}" means the opposite → the answer is "${correctWord}"`,
    noUnderlineNote: '(instructions without underline mean what they say)',
  },
  remainingToWinLabel: (n) => `${n} to go`,
  surpassStreakLabel: (score) => `Beat ${score} in a row`,
  challengeThisRecordButton: '⚔️ Challenge others with this record',
  retryButton: 'Try again',
  changeDifficultyButton: 'Choose difficulty',
  shareText: (difficultyLabel, streak) => `ENDLESS ${difficultyLabel} ${streak} STREAK. How long can you last?`,
}
