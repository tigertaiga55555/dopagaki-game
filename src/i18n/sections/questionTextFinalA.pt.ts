import type { QuestionTextFinalADict } from './questionTextFinalA'

export const questionTextFinalAPt: QuestionTextFinalADict = {
  ascendingEvens: {
    instruction: 'Toque apenas nos números pares\nem ordem crescente!',
  },
  ascendingOdds: {
    instruction: 'Toque apenas nos números ímpares\nem ordem crescente!',
  },
  colorReverseSequence: {
    memorize: 'Memorize a ordem em que as formas se iluminam!',
    answer: 'Toque nas formas que se iluminaram,\nem ordem inversa!',
  },
  descendingEvens: {
    instruction: 'Toque apenas nos números pares\nem ordem decrescente!',
  },
  descendingOdds: {
    instruction: 'Toque apenas nos números ímpares\nem ordem decrescente!',
  },
  excludeColor: {
    instruction: (symbol) => `Toque em tudo, exceto ${symbol}!`,
  },
  excludeColorSorted: {
    instruction: (symbol) => `Toque em tudo, exceto ${symbol},\nem ordem crescente!`,
  },
  excludeOddOneOut: {
    instruction: 'Toque em tudo,\nexceto o diferente!',
  },
  excludeWinningHand: {
    sub: 'Contra a mão do oponente',
    instruction: 'Toque em tudo,\nexceto a mão vencedora!',
  },
  flashEvenReverse: {
    memorize: 'Memorize os números!',
    answer: 'Toque apenas nos pares,\nem ordem inversa!',
  },
  flashOddDescending: {
    memorize: 'Memorize os números!',
    answer: 'Toque apenas nos ímpares,\nem ordem decrescente!',
  },
  ignoreArrowSwipe: {
    instruction: 'Ignore a seta!\nDeslize na direção que a palavra indica!',
    directionWord: (dir) => ({ up: 'CIMA', down: 'BAIXO', left: 'ESQUERDA', right: 'DIREITA' })[dir],
  },
  ignoreTextSwipe: {
    instruction: 'Ignore a palavra!\nDeslize no sentido contrário à seta!',
    directionWord: (dir) => ({ up: 'CIMA', down: 'BAIXO', left: 'ESQUERDA', right: 'DIREITA' })[dir],
  },
  largestNonRedCircle: {
    instruction: (symbol) => `Toque no maior que não seja ${symbol}!`,
  },
  largestOdd: {
    instruction: 'Toque no maior número ímpar!',
  },
  mathRepeatTap: {
    promptSub: (a, b) => `${a} + ${b} = ? Toque essa quantidade de vezes`,
    waitSub: 'Não toque, espere',
    tapInstruction: 'Toque a quantidade de vezes da resposta!',
    stopInstruction: 'Pare!',
  },
  mathReverseSwipe: {
    instruction: 'Deslize no sentido contrário à seta,\na quantidade de vezes da resposta!',
    remaining: (count) => `Faltam ${count}!`,
    done: 'Concluído!',
  },
  mathThreshold: {
    instruction: 'Toque no menor número\nque seja maior que a resposta!',
  },
  memoryArrowReverseSwipe: {
    memorize: 'Memorize a seta!',
    answer: 'Deslize no sentido contrário\nà seta que você memorizou!',
  },
  memoryEvenPick: {
    memorize: 'Memorize os números!',
    answerSub: 'Entre os números memorizados',
    answerInstruction: 'Toque em todos os números\nque eram pares!',
  },
  memoryPick: {
    memorize: 'Memorize os números!',
    answerSub: 'Entre os números memorizados',
    answerInstruction: 'Toque no segundo maior número!',
  },
  neverLitSpot: {
    memorize: 'Memorize onde acende!',
    answer: 'Toque no lugar que\nnunca acendeu!',
  },
}
