import type { QuestionTextFinalBDict } from './questionTextFinalB'

export const questionTextFinalBEn: QuestionTextFinalBDict = {
  nonMaxEvenAscending: {
    instruction: 'Tap every even number except the biggest,\nsmallest to largest!',
  },
  notBiggerCircle: {
    instruction: 'Tap the circle that is NOT\nthe bigger one!',
  },
  oppositeFlash: {
    instruction: 'Tap the spot opposite\nthe one that flashed!',
  },
  redFoodSwipe: {
    leftLabel: '← Everything else goes left',
    rightLabel: (symbol) => `Food with ${symbol} goes right →`,
  },
  redFoodSwipeTriple: {
    leftLabel: '← Everything else goes left',
    rightLabel: (symbol) => `Food with ${symbol} goes right →`,
    remainingLabel: (remaining) => `${remaining} left`,
    doneLabel: 'Done!',
  },
  reverseSequence: {
    instructionMemorize: 'Memorize the order!',
    instructionAnswer: 'Tap the flashed order\nin reverse!',
    slotTopLeft: 'Top left',
    slotTopRight: 'Top right',
    slotBottomLeft: 'Bottom left',
    slotBottomRight: 'Bottom right',
  },
  rpsForwardSequence: {
    instruction: 'Beat them all, in order!',
    subMemorize: "Memorize the opponent's hands",
    subAnswer: 'Beat them in the order you memorized',
  },
  rpsReverseSequence: {
    instruction: 'Beat them all, in reverse order!',
    subMemorize: "Memorize the opponent's hands",
    subAnswer: 'Beat them in reverse of the order you memorized',
  },
  secondLargestEven: {
    instruction: 'Tap the 2nd largest even number!',
  },
  secondLargestOdd: {
    instruction: 'Tap the 2nd largest odd number!',
  },
  secondLargest: {
    instruction: 'Tap the 2nd largest number!',
  },
  secondSmallest: {
    instruction: 'Tap the 2nd smallest number!',
  },
  smallestBlueCircle: {
    instruction: (symbol) => `Among the ${symbol} shapes,\ntap the smallest one!`,
  },
  smallestEven: {
    instruction: 'Tap the smallest even number!',
  },
  splitRps: {
    instruction: 'Beat the left,\nlose to the right!',
  },
  top3Descending: {
    instruction: 'Tap the top 3, largest first!',
  },
  ultimateColorEvenSort: {
    instruction: (symbol) => `Tap every even number except ${symbol} shapes,\nsmallest to largest!`,
  },
  ultimateMathInterferenceSwipe: {
    instruction: 'Ignore the word! Swipe opposite\nthe arrow, as many times\nas the answer!',
    remainingLabel: (remaining) => `${remaining} left`,
    doneLabel: 'Done!',
    directionWord: { up: 'Up', down: 'Down', left: 'Left', right: 'Right' },
  },
  ultimateMathOddSort: {
    instruction: 'Tap every odd number greater than the answer,\nsmallest to largest!',
  },
  ultimateMemoryOddReverse: {
    instruction: 'Among the flashed numbers, tap the odd ones\nin reverse order!',
    subMemorize: 'Memorize the numbers',
    subAnswer: 'Reverse of the odd numbers you memorized',
  },
  ultimateRpsQuadReverse: {
    instruction: 'Beat them all, in reverse order!',
    subMemorize: "Memorize the opponent's hands",
    subAnswer: 'Beat them in reverse of the order you memorized',
  },
}
