import type { QuestionTextC500Dict } from './questionTextC500'

export const questionTextC500Pt: QuestionTextC500Dict = {
  excludePick: {
    prefix: 'Toque em todas as formas que forem ',
    suffix: '!',
  },
  insideOutsideCountPick: {
    onlyCountSuffix: ' formas apenas, ',
    zoneSuffix: ' grupo: ',
    mostPrefix: 'escolha o grupo com a quantidade mais ',
    mostSuffix: '!',
  },
  interferenceSwipe: {
    ignoreArrow: 'Ignore a seta!',
    suffix: ': Deslize!',
  },
  lengthPick: {
    thickOnlyPrefix: 'Compare apenas as barras de borda grossa. ',
    sideSuffix: ': ',
    mostPrefix: 'toque na barra mais ',
    mostSuffix: '!',
  },
  numberPick: {
    evenOnlyPrefix: 'Entre os números pares, ',
    sideSuffix: ': ',
    mostPrefix: 'toque no número mais ',
    mostSuffix: '!',
  },
  positionPick: {
    evenOnlyPrefix: 'Conte apenas os números pares. ',
    rowSuffix: ' fileira: ',
    suffix: ' — toque nele!',
  },
  rpsCompound: {
    handLabel: {
      rock: 'Pedra',
      paper: 'Papel',
      scissors: 'Tesoura',
    },
    opponentSuffix: ': jogue para ',
    suffix: ' contra ela!',
  },
  secondRankPick: {
    evenOnlyPrefix: 'Entre os números pares, ',
    sideSuffix: ': ',
    secondPrefix: 'toque no 2º número mais ',
    suffix: '!',
  },
  sequenceRank: {
    evenOnlyPrefix: 'Entre os números pares, ',
    sideSuffix: ': ',
    suffix: ' — toque 3 em ordem!',
  },
  shapeCountPick: {
    onlyCountSuffix: ' formas apenas, ',
    sideSuffix: ': ',
    mostPrefix: 'escolha o grupo com a quantidade mais ',
    mostSuffix: '!',
  },
  swipeDirection: {
    suffix: ': Deslize!',
  },
}
