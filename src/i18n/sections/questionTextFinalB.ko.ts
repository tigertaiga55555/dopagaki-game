import type { QuestionTextFinalBDict } from './questionTextFinalB'

export const questionTextFinalBKo: QuestionTextFinalBDict = {
  nonMaxEvenAscending: {
    instruction: '최댓값을 제외한 짝수를\n작은 순서로 모두 눌러!',
  },
  notBiggerCircle: {
    instruction: '더 큰 원이 아닌 쪽을\n눌러!',
  },
  oppositeFlash: {
    instruction: '빛난 곳의\n반대쪽을 눌러!',
  },
  redFoodSwipe: {
    leftLabel: '← 나머지는 왼쪽으로',
    rightLabel: (symbol) => `${symbol} 음식은 오른쪽으로 →`,
  },
  redFoodSwipeTriple: {
    leftLabel: '← 나머지는 왼쪽으로',
    rightLabel: (symbol) => `${symbol} 음식은 오른쪽으로 →`,
    remainingLabel: (remaining) => `${remaining}개 남음`,
    doneLabel: '완료!',
  },
  reverseSequence: {
    instructionMemorize: '순서를 외워!',
    instructionAnswer: '빛난 순서를\n반대로 모두 눌러!',
    slotTopLeft: '왼쪽 위',
    slotTopRight: '오른쪽 위',
    slotBottomLeft: '왼쪽 아래',
    slotBottomRight: '오른쪽 아래',
  },
  rpsForwardSequence: {
    instruction: '순서대로 전부 이겨!',
    subMemorize: '상대의 손을 외워',
    subAnswer: '외운 순서대로 이겨',
  },
  rpsReverseSequence: {
    instruction: '역순으로 전부 이겨!',
    subMemorize: '상대의 손을 외워',
    subAnswer: '외운 순서의 반대로 이겨',
  },
  secondLargestEven: {
    instruction: '두 번째로 큰 짝수를 눌러!',
  },
  secondLargestOdd: {
    instruction: '두 번째로 큰 홀수를 눌러!',
  },
  secondLargest: {
    instruction: '두 번째로 큰 숫자를 눌러!',
  },
  secondSmallest: {
    instruction: '두 번째로 작은 숫자를 눌러!',
  },
  smallestBlueCircle: {
    instruction: (symbol) => `${symbol} 중에서\n가장 작은 것을 눌러!`,
  },
  smallestEven: {
    instruction: '가장 작은 짝수를 눌러!',
  },
  splitRps: {
    instruction: '왼쪽은 이기고,\n오른쪽은 져!',
  },
  top3Descending: {
    instruction: '큰 순서로 3개를 눌러!',
  },
  ultimateColorEvenSort: {
    instruction: (symbol) => `${symbol}을 제외한 짝수를\n작은 순서로 모두 눌러!`,
  },
  ultimateMathInterferenceSwipe: {
    instruction: '글자는 무시! 화살표와\n반대 방향으로 정답 횟수만큼\n스와이프!',
    remainingLabel: (remaining) => `${remaining}회 남음`,
    doneLabel: '완료!',
    directionWord: { up: '위', down: '아래', left: '왼쪽', right: '오른쪽' },
  },
  ultimateMathOddSort: {
    instruction: '계산 답보다 큰 홀수를\n작은 순서로 모두 눌러!',
  },
  ultimateMemoryOddReverse: {
    instruction: '빛난 숫자 중 홀수만\n역순으로\n모두 눌러!',
    subMemorize: '숫자를 외워',
    subAnswer: '외운 홀수의 반대로',
  },
  ultimateRpsQuadReverse: {
    instruction: '역순으로 전부 이겨!',
    subMemorize: '상대의 손을 외워',
    subAnswer: '외운 순서의 반대로 이겨',
  },
}
