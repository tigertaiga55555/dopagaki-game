import type { QuestionTextFinalBDict } from './questionTextFinalB'

export const questionTextFinalBPt: QuestionTextFinalBDict = {
  nonMaxEvenAscending: {
    instruction: 'Toque todos os pares exceto o maior,\ndo menor para o maior!',
  },
  notBiggerCircle: {
    instruction: 'Toque no círculo que\nNÃO é o maior!',
  },
  oppositeFlash: {
    instruction: 'Toque no local oposto\nao que piscou!',
  },
  redFoodSwipe: {
    leftLabel: '← Tudo o mais vai para a esquerda',
    rightLabel: (symbol) => `Comida com ${symbol} vai para a direita →`,
  },
  redFoodSwipeTriple: {
    leftLabel: '← Tudo o mais vai para a esquerda',
    rightLabel: (symbol) => `Comida com ${symbol} vai para a direita →`,
    remainingLabel: (remaining) => `Faltam ${remaining}`,
    doneLabel: 'Concluído!',
  },
  reverseSequence: {
    instructionMemorize: 'Memorize a ordem!',
    instructionAnswer: 'Toque na ordem em que\nacenderam, de trás para frente!',
    slotTopLeft: 'Superior esquerdo',
    slotTopRight: 'Superior direito',
    slotBottomLeft: 'Inferior esquerdo',
    slotBottomRight: 'Inferior direito',
  },
  rpsForwardSequence: {
    instruction: 'Vença todos, em ordem!',
    subMemorize: 'Memorize as jogadas do oponente',
    subAnswer: 'Vença na ordem que você memorizou',
  },
  rpsReverseSequence: {
    instruction: 'Vença todos, em ordem inversa!',
    subMemorize: 'Memorize as jogadas do oponente',
    subAnswer: 'Vença na ordem inversa à que você memorizou',
  },
  secondLargestEven: {
    instruction: 'Toque no 2º maior número par!',
  },
  secondLargestOdd: {
    instruction: 'Toque no 2º maior número ímpar!',
  },
  secondLargest: {
    instruction: 'Toque no 2º maior número!',
  },
  secondSmallest: {
    instruction: 'Toque no 2º menor número!',
  },
  smallestBlueCircle: {
    instruction: (symbol) => `Entre as formas ${symbol},\ntoque na menor!`,
  },
  smallestEven: {
    instruction: 'Toque no menor número par!',
  },
  splitRps: {
    instruction: 'Vença à esquerda,\nperca à direita!',
  },
  top3Descending: {
    instruction: 'Toque nos 3 maiores, do maior para o menor!',
  },
  ultimateColorEvenSort: {
    instruction: (symbol) => `Toque todos os pares exceto as formas ${symbol},\ndo menor para o maior!`,
  },
  ultimateMathInterferenceSwipe: {
    instruction: 'Ignore a palavra! Deslize no sentido\ncontrário à seta, quantas vezes\nindicar a resposta!',
    remainingLabel: (remaining) => `Faltam ${remaining}`,
    doneLabel: 'Concluído!',
    directionWord: { up: 'Cima', down: 'Baixo', left: 'Esquerda', right: 'Direita' },
  },
  ultimateMathOddSort: {
    instruction: 'Toque todos os ímpares maiores que o resultado,\ndo menor para o maior!',
  },
  ultimateMemoryOddReverse: {
    instruction: 'Dos números que acenderam, toque os ímpares\nem ordem inversa!',
    subMemorize: 'Memorize os números',
    subAnswer: 'Ao contrário dos ímpares que você memorizou',
  },
  ultimateRpsQuadReverse: {
    instruction: 'Vença todos, em ordem inversa!',
    subMemorize: 'Memorize as jogadas do oponente',
    subAnswer: 'Vença na ordem inversa à que você memorizou',
  },
}
