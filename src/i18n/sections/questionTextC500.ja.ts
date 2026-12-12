import type { QuestionTextC500Dict } from './questionTextC500'

export const questionTextC500Ja: QuestionTextC500Dict = {
  excludePick: {
    prefix: '形が ',
    suffix: ' ものを全部押せ！',
  },
  insideOutsideCountPick: {
    onlyCountSuffix: 'の図形だけを数えて、',
    zoneSuffix: 'のグループの中で、',
    mostPrefix: '一番 ',
    mostSuffix: ' グループを選べ！',
  },
  interferenceSwipe: {
    ignoreArrow: '矢印は無視！',
    suffix: 'にスワイプ！',
  },
  lengthPick: {
    thickOnlyPrefix: '太い枠の棒だけを比べて、',
    sideSuffix: 'にある',
    mostPrefix: '一番 ',
    mostSuffix: ' 棒を押せ！',
  },
  numberPick: {
    evenOnlyPrefix: '偶数の中で、',
    sideSuffix: 'にある',
    mostPrefix: '一番 ',
    mostSuffix: ' 数字を押せ！',
  },
  positionPick: {
    evenOnlyPrefix: '偶数の数字だけを数えて、',
    rowSuffix: 'の行の',
    suffix: 'の数字を押せ！',
  },
  rpsCompound: {
    handLabel: {
      rock: 'グー',
      paper: 'パー',
      scissors: 'チョキ',
    },
    opponentSuffix: 'に',
    suffix: '手を出せ！',
  },
  secondRankPick: {
    evenOnlyPrefix: '偶数の中で、',
    sideSuffix: 'にある',
    secondPrefix: '2番目に ',
    suffix: ' 数字を押せ！',
  },
  sequenceRank: {
    evenOnlyPrefix: '偶数の中で、',
    sideSuffix: 'にある',
    suffix: '順に3つ押せ！',
  },
  shapeCountPick: {
    onlyCountSuffix: 'の図形だけを数えて、',
    sideSuffix: 'にある',
    mostPrefix: '一番 ',
    mostSuffix: ' グループを選べ！',
  },
  swipeDirection: {
    suffix: 'にスワイプ！',
  },
}
