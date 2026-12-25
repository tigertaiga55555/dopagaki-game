import type { QuestionTextFinalADict } from './questionTextFinalA'

export const questionTextFinalAKo: QuestionTextFinalADict = {
  ascendingEvens: {
    instruction: '짝수만\n작은 순서대로 모두 눌러라!',
  },
  ascendingOdds: {
    instruction: '홀수만\n작은 순서대로 모두 눌러라!',
  },
  colorReverseSequence: {
    memorize: '도형이 빛나는 순서를 기억해라!',
    answer: '빛난 도형을\n역순으로 모두 눌러라!',
  },
  descendingEvens: {
    instruction: '짝수만\n큰 순서대로 모두 눌러라!',
  },
  descendingOdds: {
    instruction: '홀수만\n큰 순서대로 모두 눌러라!',
  },
  excludeColor: {
    instruction: (symbol) => `${symbol} 이외를\n모두 눌러라!`,
  },
  excludeColorSorted: {
    instruction: (symbol) => `${symbol} 이외를\n작은 순서대로 모두 눌러라!`,
  },
  excludeOddOneOut: {
    instruction: '홀로 다른 것 이외를\n모두 눌러라!',
  },
  excludeWinningHand: {
    sub: '상대의 패에 대해',
    instruction: '이기는 패 이외를\n모두 눌러라!',
  },
  flashEvenReverse: {
    memorize: '숫자를 기억해라!',
    answer: '짝수만\n역순으로 모두 눌러라!',
  },
  flashOddDescending: {
    memorize: '숫자를 기억해라!',
    answer: '홀수만\n큰 순서대로 모두 눌러라!',
  },
  ignoreArrowSwipe: {
    instruction: '화살표는 무시!\n글자가 가리키는 방향으로 스와이프!',
    directionWord: (dir) => ({ up: '위', down: '아래', left: '왼쪽', right: '오른쪽' })[dir],
  },
  ignoreTextSwipe: {
    instruction: '글자는 무시!\n화살표의 반대 방향으로 스와이프!',
    directionWord: (dir) => ({ up: '위', down: '아래', left: '왼쪽', right: '오른쪽' })[dir],
  },
  largestNonRedCircle: {
    instruction: (symbol) => `${symbol} 이외에서\n가장 큰 것을 눌러라!`,
  },
  largestOdd: {
    instruction: '가장 큰 홀수를 눌러라!',
  },
  mathRepeatTap: {
    promptSub: (a, b) => `${a} ＋ ${b} ＝ ? 답의 횟수만큼 탭하라`,
    waitSub: '손을 떼고 기다려라',
    tapInstruction: '계산 답의 횟수만큼 탭하라!',
    stopInstruction: '멈춰라!',
  },
  mathReverseSwipe: {
    instruction: '화살표의 반대 방향으로\n계산 답의 횟수만큼 스와이프!',
    remaining: (count) => `앞으로 ${count}번!`,
    done: '완료!',
  },
  mathThreshold: {
    instruction: '계산 답보다 큰 숫자 중에서\n가장 작은 것을 눌러라!',
  },
  memoryArrowReverseSwipe: {
    memorize: '화살표를 기억해라!',
    answer: '기억한 화살표와\n반대 방향으로 스와이프!',
  },
  memoryEvenPick: {
    memorize: '숫자를 기억해라!',
    answerSub: '기억한 숫자 중에서',
    answerInstruction: '짝수였던 숫자를\n모두 눌러라!',
  },
  memoryPick: {
    memorize: '숫자를 기억해라!',
    answerSub: '기억한 숫자 중에서',
    answerInstruction: '두 번째로 큰 숫자를 눌러라!',
  },
  neverLitSpot: {
    memorize: '빛나는 곳을 기억해라!',
    answer: '한 번도 빛나지 않은 곳을\n눌러라!',
  },
}
