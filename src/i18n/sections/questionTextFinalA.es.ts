import type { QuestionTextFinalADict } from './questionTextFinalA'

export const questionTextFinalAEs: QuestionTextFinalADict = {
  ascendingEvens: {
    instruction: '¡Toca solo los números pares\nen orden ascendente!',
  },
  ascendingOdds: {
    instruction: '¡Toca solo los números impares\nen orden ascendente!',
  },
  colorReverseSequence: {
    memorize: '¡Memoriza el orden en que se iluminan las figuras!',
    answer: '¡Toca las figuras que se iluminaron,\nen orden inverso!',
  },
  descendingEvens: {
    instruction: '¡Toca solo los números pares\nen orden descendente!',
  },
  descendingOdds: {
    instruction: '¡Toca solo los números impares\nen orden descendente!',
  },
  excludeColor: {
    instruction: (symbol) => `¡Toca todo excepto ${symbol}!`,
  },
  excludeColorSorted: {
    instruction: (symbol) => `¡Toca todo excepto ${symbol},\nen orden ascendente!`,
  },
  excludeOddOneOut: {
    instruction: '¡Toca todo\nexcepto el diferente!',
  },
  excludeWinningHand: {
    sub: 'Contra la mano del oponente',
    instruction: '¡Toca todo\nexcepto la mano ganadora!',
  },
  flashEvenReverse: {
    memorize: '¡Memoriza los números!',
    answer: '¡Toca solo los pares,\nen orden inverso!',
  },
  flashOddDescending: {
    memorize: '¡Memoriza los números!',
    answer: '¡Toca solo los impares,\nen orden descendente!',
  },
  ignoreArrowSwipe: {
    instruction: '¡Ignora la flecha!\n¡Desliza hacia donde indica la palabra!',
    directionWord: (dir) => ({ up: 'ARRIBA', down: 'ABAJO', left: 'IZQUIERDA', right: 'DERECHA' })[dir],
  },
  ignoreTextSwipe: {
    instruction: '¡Ignora la palabra!\n¡Desliza en el sentido opuesto a la flecha!',
    directionWord: (dir) => ({ up: 'ARRIBA', down: 'ABAJO', left: 'IZQUIERDA', right: 'DERECHA' })[dir],
  },
  largestNonRedCircle: {
    instruction: (symbol) => `¡Toca el más grande que no sea ${symbol}!`,
  },
  largestOdd: {
    instruction: '¡Toca el número impar más grande!',
  },
  mathRepeatTap: {
    promptSub: (a, b) => `${a} + ${b} = ? Toca esa cantidad de veces`,
    waitSub: 'No toques, espera',
    tapInstruction: '¡Toca tantas veces como indique la respuesta!',
    stopInstruction: '¡Alto!',
  },
  mathReverseSwipe: {
    instruction: '¡Desliza en el sentido opuesto a la flecha,\ntantas veces como indique la respuesta!',
    remaining: (count) => `¡Faltan ${count}!`,
    done: '¡Listo!',
  },
  mathThreshold: {
    instruction: '¡Toca el número más pequeño\nque sea mayor que la respuesta!',
  },
  memoryArrowReverseSwipe: {
    memorize: '¡Memoriza la flecha!',
    answer: '¡Desliza en el sentido opuesto\na la flecha que memorizaste!',
  },
  memoryEvenPick: {
    memorize: '¡Memoriza los números!',
    answerSub: 'De los números que memorizaste',
    answerInstruction: '¡Toca todos los números\nque eran pares!',
  },
  memoryPick: {
    memorize: '¡Memoriza los números!',
    answerSub: 'De los números que memorizaste',
    answerInstruction: '¡Toca el segundo número más grande!',
  },
  neverLitSpot: {
    memorize: '¡Memoriza dónde se ilumina!',
    answer: '¡Toca el lugar que\nnunca se iluminó!',
  },
}
