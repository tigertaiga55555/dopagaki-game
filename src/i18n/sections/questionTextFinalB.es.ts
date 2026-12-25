import type { QuestionTextFinalBDict } from './questionTextFinalB'

export const questionTextFinalBEs: QuestionTextFinalBDict = {
  nonMaxEvenAscending: {
    instruction: 'Toca todos los pares excepto el mayor,\n¡de menor a mayor!',
  },
  notBiggerCircle: {
    instruction: '¡Toca el círculo que\nNO es el más grande!',
  },
  oppositeFlash: {
    instruction: '¡Toca el lugar opuesto\nal que brilló!',
  },
  redFoodSwipe: {
    leftLabel: '← Todo lo demás a la izquierda',
    rightLabel: (symbol) => `La comida con ${symbol} a la derecha →`,
  },
  redFoodSwipeTriple: {
    leftLabel: '← Todo lo demás a la izquierda',
    rightLabel: (symbol) => `La comida con ${symbol} a la derecha →`,
    remainingLabel: (remaining) => `Quedan ${remaining}`,
    doneLabel: '¡Listo!',
  },
  reverseSequence: {
    instructionMemorize: '¡Memoriza el orden!',
    instructionAnswer: '¡Toca el orden en que\nbrillaron, al revés!',
    slotTopLeft: 'Arriba izquierda',
    slotTopRight: 'Arriba derecha',
    slotBottomLeft: 'Abajo izquierda',
    slotBottomRight: 'Abajo derecha',
  },
  rpsForwardSequence: {
    instruction: '¡Gánales a todos, en orden!',
    subMemorize: 'Memoriza las jugadas del rival',
    subAnswer: 'Gánales en el orden que memorizaste',
  },
  rpsReverseSequence: {
    instruction: '¡Gánales a todos, en orden inverso!',
    subMemorize: 'Memoriza las jugadas del rival',
    subAnswer: 'Gánales en el orden inverso al que memorizaste',
  },
  secondLargestEven: {
    instruction: '¡Toca el segundo número par más grande!',
  },
  secondLargestOdd: {
    instruction: '¡Toca el segundo número impar más grande!',
  },
  secondLargest: {
    instruction: '¡Toca el segundo número más grande!',
  },
  secondSmallest: {
    instruction: '¡Toca el segundo número más pequeño!',
  },
  smallestBlueCircle: {
    instruction: (symbol) => `Entre las formas ${symbol},\n¡toca la más pequeña!`,
  },
  smallestEven: {
    instruction: '¡Toca el número par más pequeño!',
  },
  splitRps: {
    instruction: '¡Gana a la izquierda,\npierde a la derecha!',
  },
  top3Descending: {
    instruction: '¡Toca los 3 más grandes, de mayor a menor!',
  },
  ultimateColorEvenSort: {
    instruction: (symbol) => `Toca todos los pares excepto las formas ${symbol},\n¡de menor a mayor!`,
  },
  ultimateMathInterferenceSwipe: {
    instruction: '¡Ignora la palabra! Desliza en\nsentido contrario a la flecha,\ntantas veces como la respuesta!',
    remainingLabel: (remaining) => `Quedan ${remaining}`,
    doneLabel: '¡Listo!',
    directionWord: { up: 'Arriba', down: 'Abajo', left: 'Izquierda', right: 'Derecha' },
  },
  ultimateMathOddSort: {
    instruction: 'Toca todos los impares mayores que el resultado,\n¡de menor a mayor!',
  },
  ultimateMemoryOddReverse: {
    instruction: 'De los números que brillaron, toca los impares\n¡en orden inverso!',
    subMemorize: 'Memoriza los números',
    subAnswer: 'Al revés de los impares que memorizaste',
  },
  ultimateRpsQuadReverse: {
    instruction: '¡Gánales a todos, en orden inverso!',
    subMemorize: 'Memoriza las jugadas del rival',
    subAnswer: 'Gánales en el orden inverso al que memorizaste',
  },
}
