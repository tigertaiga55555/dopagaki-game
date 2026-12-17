import type { QuestionTextFinalADict } from './questionTextFinalA'

export const questionTextFinalAEn: QuestionTextFinalADict = {
  ascendingEvens: {
    instruction: 'Tap only the even numbers\nin ascending order!',
  },
  ascendingOdds: {
    instruction: 'Tap only the odd numbers\nin ascending order!',
  },
  colorReverseSequence: {
    memorize: 'Memorize the order the shapes light up!',
    answer: 'Tap the shapes that lit up,\nin reverse order!',
  },
  descendingEvens: {
    instruction: 'Tap only the even numbers\nin descending order!',
  },
  descendingOdds: {
    instruction: 'Tap only the odd numbers\nin descending order!',
  },
  excludeColor: {
    instruction: (symbol) => `Tap everything except ${symbol}!`,
  },
  excludeColorSorted: {
    instruction: (symbol) => `Tap everything except ${symbol},\nin ascending order!`,
  },
  excludeOddOneOut: {
    instruction: 'Tap everything\nexcept the odd one out!',
  },
  excludeWinningHand: {
    sub: "Against the opponent's hand",
    instruction: 'Tap everything\nexcept the winning hand!',
  },
  flashEvenReverse: {
    memorize: 'Memorize the numbers!',
    answer: 'Tap only the even numbers,\nin reverse order!',
  },
  flashOddDescending: {
    memorize: 'Memorize the numbers!',
    answer: 'Tap only the odd numbers,\nin descending order!',
  },
  ignoreArrowSwipe: {
    instruction: 'Ignore the arrow!\nSwipe the direction the word says!',
    directionWord: (dir) => ({ up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT' })[dir],
  },
  ignoreTextSwipe: {
    instruction: 'Ignore the word!\nSwipe opposite the arrow!',
    directionWord: (dir) => ({ up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT' })[dir],
  },
  largestNonRedCircle: {
    instruction: (symbol) => `Tap the biggest one that isn't ${symbol}!`,
  },
  largestOdd: {
    instruction: 'Tap the biggest odd number!',
  },
  mathRepeatTap: {
    promptSub: (a, b) => `${a} + ${b} = ? Tap that many times`,
    waitSub: "Hold still, don't tap",
    tapInstruction: 'Tap as many times as the answer!',
    stopInstruction: 'Stop!',
  },
  mathReverseSwipe: {
    instruction: 'Swipe opposite the arrow,\nas many times as the answer!',
    remaining: (count) => `${count} more!`,
    done: 'Done!',
  },
  mathThreshold: {
    instruction: "Tap the smallest number\nthat's bigger than the answer!",
  },
  memoryArrowReverseSwipe: {
    memorize: 'Memorize the arrow!',
    answer: 'Swipe opposite\nthe arrow you memorized!',
  },
  memoryEvenPick: {
    memorize: 'Memorize the numbers!',
    answerSub: 'From the numbers you memorized',
    answerInstruction: 'Tap all the numbers\nthat were even!',
  },
  memoryPick: {
    memorize: 'Memorize the numbers!',
    answerSub: 'From the numbers you memorized',
    answerInstruction: 'Tap the 2nd biggest number!',
  },
  neverLitSpot: {
    memorize: 'Memorize where it lights up!',
    answer: 'Tap the spot that\nnever lit up!',
  },
}
