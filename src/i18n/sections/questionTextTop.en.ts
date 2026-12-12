import type { QuestionTextTopDict } from './questionTextTop'

export const questionTextTopEn: QuestionTextTopDict = {
  arrowSwipe: {
    instruction: 'Swipe in the\narrow\'s direction!',
  },
  biggerShape: {
    instruction: 'Tap the bigger circle!',
  },
  bonusTime: {
    tapNow: 'TAP AS FAST AS YOU CAN!!!!',
  },
  clearNotifications: {
    onlyClear: (symbol) => `Clear only the ${symbol} notifications!`,
  },
  color: {
    pressSymbol: (symbol) => `Tap ${symbol}!`,
  },
  colorWord: {
    sub: 'Ignore what the word says',
    instruction: 'Tap the\nshape you see!',
    shapeWord: (shape) => ({ circle: 'circle', triangle: 'triangle', square: 'square', cross: 'cross' })[shape],
  },
  differentOne: {
    instruction: 'Tap the odd shape out!',
  },
  dragGoal: {
    instruction: 'Drag the ball\nto the goal!',
  },
  evenNumber: {
    instruction: 'Tap the even number!',
  },
  fewerSide: {
    instruction: 'Tap the side with fewer dots!',
  },
  flashSpot: {
    instruction: 'Tap the circle that flashed!',
  },
  findTarget: {
    findEmoji: (emoji) => `Find ${emoji}!`,
  },
  foodSort: {
    foodHint: 'Food → swipe left',
    otherHint: 'Other → swipe right',
    nudge: 'Swipe ← or →!',
  },
  goWait: {
    pressWhenAppears: (symbol) => `Tap when ${symbol} appears!`,
  },
  holdPress: {
    sub: 'Letting go fails',
    instruction: 'Hold down\nwithout letting go!',
  },
  math: {
    sub: 'Tap the correct answer',
    equation: (a, b) => `${a} + ${b} = ?`,
  },
  moreSide: {
    instruction: 'Tap the side with more dots!',
  },
  noPress: {
    instruction: 'Don\'t press!',
  },
  notifRush: {
    onlySymbol: (symbol) => `Clear only ${symbol}!`,
  },
  numberExtreme: {
    pressMax: 'Tap the biggest number!',
    pressMin: 'Tap the smallest number!',
  },
  oddNumber: {
    instruction: 'Tap the odd number!',
  },
  oddOneOut: {
    instruction: 'Tap the one that doesn\'t belong!',
  },
  popTarget: {
    instruction: 'Tap the circle\nthat appears!',
  },
  rapidStop: {
    tapBadge: '🟢 Tap',
    bigTap: 'Tap!',
  },
  releaseZone: {
    instruction: 'Let go inside the zone!',
  },
  repeatTap: {
    countingSub: 'Stop at the exact count',
    confirmStopSub: 'Wait without touching',
    stopNow: 'Stop!',
    tapCount: (required) => `Tap ${required} times!`,
  },
  reverseArrowSwipe: {
    sub: 'Swipe the opposite way',
    instruction: 'Swipe opposite\nthe arrow!',
  },
  rps: {
    sub: 'Respond correctly to their hand',
    instructionLabel: {
      win: 'Win!',
      lose: 'Lose!',
      tie: 'Tie!',
    },
  },
  sameOne: {
    instruction: 'Tap the one that appears twice!',
  },
  selectionProgress: {
    progress: (done, total) => `Selected ${done} / ${total}`,
  },
  sequenceTap: {
    instruction: 'Tap in order:\n1 → 2 → 3 → 4',
  },
  shortVideoSwipe: {
    instruction: 'Swipe up 3 times!',
    remainingCount: (remaining) => `${remaining} left`,
    done: 'Done!',
  },
  skipWait: {
    instruction: 'Tap when SKIP appears!',
    countdown: (count) => `SKIP in ${count}`,
  },
  spotChange: {
    beforeChange: 'Tap when the picture changes!',
    afterChange: 'Tap the picture that changed!',
  },
  stopAt100: {
    stopRange: (low, high) => `STOP between ${low}-${high}!`,
  },
  swipe: {
    direction: (id) =>
      ({
        up: 'Swipe up!',
        down: 'Swipe down!',
        left: 'Swipe left!',
        right: 'Swipe right!',
      })[id],
  },
}
