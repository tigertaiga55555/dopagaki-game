import type { EndlessPlayDict } from './endlessPlay'

export const endlessPlayKo: EndlessPlayDict = {
  difficultyLabels:   {
    beginner: '초급',
    intermediate: '중급',
    advanced: '상급',
  },
  selectHeading: '몇 문제 연속으로 맞힐 수 있어?',
  selectSub: '1 MISS = 종료　시간 초과도 종료',
  advancedRule:   {
    badge: '⚠️ 상급 규칙',
    underlineExplainLine1: '밑줄이 그어진 부분은',
    underlineExplainLine2: '지시를 반대로 한다',
    viewExampleButton: '규칙 보기 (예시 포함)',
    examplePrompt: '를 눌러!',
    exampleExplain: (word, correctWord) => `밑줄 친 "${word}"는 반대 의미 → 정답은 "${correctWord}"`,
    noUnderlineNote: '(밑줄 없는 지시는 그대로의 의미로 읽는다)',
  },
  remainingToWinLabel: (n) => `${n}개 남음`,
  surpassStreakLabel: (score) => `${score}연속을 넘어라`,
  challengeThisRecordButton: '⚔️ 이 기록으로 도전장 보내기',
  retryButton: '다시하기',
  changeDifficultyButton: '난이도 선택',
  shareText: (difficultyLabel, streak) => `ENDLESS ${difficultyLabel} ${streak} STREAK. 얼마나 버틸 수 있나요?`,
}
