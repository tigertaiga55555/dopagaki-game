import type { QuestionTextTopDict } from './questionTextTop'

export const questionTextTopKo: QuestionTextTopDict = {
  arrowSwipe: {
    instruction: '화살표 방향으로\n스와이프!',
  },
  biggerShape: {
    instruction: '더 큰 원을 눌러!',
  },
  bonusTime: {
    tapNow: '마구 두드려라！！！！',
  },
  clearNotifications: {
    onlyClear: (symbol) => `${symbol} 알림만 지워!`,
  },
  color: {
    pressSymbol: (symbol) => `${symbol}을 눌러!`,
  },
  colorWord: {
    sub: '글자의 의미는 무시할 것',
    instruction: '표시된\n도형을 눌러!',
    shapeWord: (shape) => ({ circle: '원', triangle: '삼각형', square: '사각형', cross: '엑스' })[shape],
  },
  differentOne: {
    instruction: '다른 모양을 눌러!',
  },
  dragGoal: {
    instruction: '공을 골까지\n옮겨!',
  },
  evenNumber: {
    instruction: '짝수를 눌러!',
  },
  fewerSide: {
    instruction: '점이 더 적은 쪽을 눌러!',
  },
  flashSpot: {
    instruction: '빛난 원을 눌러!',
  },
  findTarget: {
    findEmoji: (emoji) => `${emoji}를 찾아!`,
  },
  foodSort: {
    foodHint: '음식 → 왼쪽으로 스와이프',
    otherHint: '그 외 → 오른쪽으로 스와이프',
    nudge: '← → 로 스와이프!',
  },
  goWait: {
    pressWhenAppears: (symbol) => `${symbol}이 나오면 눌러!`,
  },
  holdPress: {
    sub: '손을 떼면 실패',
    instruction: '손을 떼지 말고\n길게 눌러!',
  },
  math: {
    sub: '계산한 답을 눌러',
    equation: (a, b) => `${a} + ${b} = ?`,
  },
  moreSide: {
    instruction: '점이 더 많은 쪽을 눌러!',
  },
  noPress: {
    instruction: '누르지 마!',
  },
  notifRush: {
    onlySymbol: (symbol) => `${symbol}만 지워!`,
  },
  numberExtreme: {
    pressMax: '가장 큰 숫자를 눌러!',
    pressMin: '가장 작은 숫자를 눌러!',
  },
  oddNumber: {
    instruction: '홀수를 눌러!',
  },
  oddOneOut: {
    instruction: '혼자 다른 것을 눌러!',
  },
  popTarget: {
    instruction: '나타난 원을\n눌러!',
  },
  rapidStop: {
    tapBadge: '🟢 연타',
    bigTap: '연타!',
  },
  releaseZone: {
    instruction: '구간 안에서 손을 떼!',
  },
  repeatTap: {
    countingSub: '정해진 횟수에서 멈춰',
    confirmStopSub: '손대지 말고 기다려',
    stopNow: '멈춰!',
    tapCount: (required) => `${required}번 눌러!`,
  },
  reverseArrowSwipe: {
    sub: '표시된 것과 반대 방향으로',
    instruction: '화살표와 반대로\n스와이프!',
  },
  rps: {
    sub: '상대의 손에 맞게 정확히 내',
    instructionLabel: {
      win: '이겨!',
      lose: '져!',
      tie: '비겨!',
    },
  },
  sameOne: {
    instruction: '2개 있는 같은 그림을 눌러!',
  },
  selectionProgress: {
    progress: (done, total) => `선택 ${done} / ${total}`,
  },
  sequenceTap: {
    instruction: '1 → 2 → 3 → 4\n순서대로 눌러!',
  },
  shortVideoSwipe: {
    instruction: '↑ 위로 3번 스와이프!',
    remainingCount: (remaining) => `${remaining}번 남음`,
    done: '완료!',
  },
  skipWait: {
    instruction: 'SKIP이 나오면 눌러!',
    countdown: (count) => `SKIP까지 ${count}`,
  },
  spotChange: {
    beforeChange: '그림이 바뀌면 눌러!',
    afterChange: '바뀐 그림을 눌러!',
  },
  stopAt100: {
    stopRange: (low, high) => `${low}~${high}에서 STOP!`,
  },
  swipe: {
    direction: (id) =>
      ({
        up: '위로 스와이프!',
        down: '아래로 스와이프!',
        left: '왼쪽으로 스와이프!',
        right: '오른쪽으로 스와이프!',
      })[id],
  },
}
