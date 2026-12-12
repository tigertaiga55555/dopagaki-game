import type { QuestionTextFinalADict } from './questionTextFinalA'

export const questionTextFinalAJa: QuestionTextFinalADict = {
  ascendingEvens: {
    instruction: '偶数だけ\n小さい順に全て押せ！',
  },
  ascendingOdds: {
    instruction: '奇数だけ\n小さい順に全て押せ！',
  },
  colorReverseSequence: {
    memorize: '光る図形の順番を覚えろ！',
    answer: '光った図形を\n逆順に全て押せ！',
  },
  descendingEvens: {
    instruction: '偶数だけ\n大きい順に全て押せ！',
  },
  descendingOdds: {
    instruction: '奇数だけ\n大きい順に全て押せ！',
  },
  excludeColor: {
    instruction: (symbol) => `${symbol}以外を\n全て押せ！`,
  },
  excludeColorSorted: {
    instruction: (symbol) => `${symbol}以外を\n小さい順に全て押せ！`,
  },
  excludeOddOneOut: {
    instruction: '仲間外れ以外を\n全て押せ！',
  },
  excludeWinningHand: {
    sub: '相手の手に対して',
    instruction: '勝つ手以外を\n全て押せ！',
  },
  flashEvenReverse: {
    memorize: '数字を覚えろ！',
    answer: '偶数だけ\n逆順に全て押せ！',
  },
  flashOddDescending: {
    memorize: '数字を覚えろ！',
    answer: '奇数だけ\n大きい順に全て押せ！',
  },
  ignoreArrowSwipe: {
    instruction: '矢印は無視！\n文字の方向へスワイプ！',
    directionWord: (dir) => ({ up: 'うえ', down: 'した', left: 'ひだり', right: 'みぎ' })[dir],
  },
  ignoreTextSwipe: {
    instruction: '文字は無視！\n矢印と逆へスワイプ！',
    directionWord: (dir) => ({ up: 'うえ', down: 'した', left: 'ひだり', right: 'みぎ' })[dir],
  },
  largestNonRedCircle: {
    instruction: (symbol) => `${symbol}以外で\n一番大きいものを押せ！`,
  },
  largestOdd: {
    instruction: '一番大きい奇数を押せ！',
  },
  mathRepeatTap: {
    promptSub: (a, b) => `${a} ＋ ${b} ＝ ？ 回タップせよ`,
    waitSub: '指を触れずに待て',
    tapInstruction: '計算の答えの回数だけタップ！',
    stopInstruction: '止まれ！',
  },
  mathReverseSwipe: {
    instruction: '矢印と逆方向へ\n計算の答えの回数スワイプ！',
    remaining: (count) => `あと${count}回`,
    done: '完了！',
  },
  mathThreshold: {
    instruction: '計算の答えより大きい数字の中で\n一番小さいものを押せ！',
  },
  memoryArrowReverseSwipe: {
    memorize: '矢印を覚えろ！',
    answer: '覚えた矢印と\n逆方向へスワイプ！',
  },
  memoryEvenPick: {
    memorize: '数字を覚えろ！',
    answerSub: '覚えた数字の中から',
    answerInstruction: '偶数だった数字を\n全て押せ！',
  },
  memoryPick: {
    memorize: '数字を覚えろ！',
    answerSub: '覚えた数字の中から',
    answerInstruction: '2番目に大きかった数字を押せ！',
  },
  neverLitSpot: {
    memorize: '光る場所を覚えろ！',
    answer: '光らなかった場所を\n押せ！',
  },
}
