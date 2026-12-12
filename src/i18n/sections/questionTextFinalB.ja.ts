import type { QuestionTextFinalBDict } from './questionTextFinalB'

export const questionTextFinalBJa: QuestionTextFinalBDict = {
  nonMaxEvenAscending: {
    instruction: '最大以外の偶数を\n小さい順に全て押せ！',
  },
  notBiggerCircle: {
    instruction: '大きい丸じゃない方を\n押せ！',
  },
  oppositeFlash: {
    instruction: '光った場所の\n反対を押せ！',
  },
  redFoodSwipe: {
    leftLabel: '← それ以外は左へ',
    rightLabel: (symbol) => `${symbol}の食べ物は右へ →`,
  },
  redFoodSwipeTriple: {
    leftLabel: '← それ以外は左へ',
    rightLabel: (symbol) => `${symbol}の食べ物は右へ →`,
    remainingLabel: (remaining) => `あと${remaining}枚`,
    doneLabel: '完了！',
  },
  reverseSequence: {
    instructionMemorize: '順番を覚えろ！',
    instructionAnswer: '光った順番を\n逆から全て押せ！',
    slotTopLeft: '左上',
    slotTopRight: '右上',
    slotBottomLeft: '左下',
    slotBottomRight: '右下',
  },
  rpsForwardSequence: {
    instruction: '順番に全部勝て！',
    subMemorize: '相手の手を覚えろ',
    subAnswer: '覚えた順番通りに勝て',
  },
  rpsReverseSequence: {
    instruction: '逆順に全部勝て！',
    subMemorize: '相手の手を覚えろ',
    subAnswer: '覚えた順番の逆から勝て',
  },
  secondLargestEven: {
    instruction: '2番目に大きい偶数を押せ！',
  },
  secondLargestOdd: {
    instruction: '2番目に大きい奇数を押せ！',
  },
  secondLargest: {
    instruction: '2番目に大きい数字を押せ！',
  },
  secondSmallest: {
    instruction: '2番目に小さい数字を押せ！',
  },
  smallestBlueCircle: {
    instruction: (symbol) => `${symbol}の中で\n一番小さいものを押せ！`,
  },
  smallestEven: {
    instruction: '一番小さい偶数を押せ！',
  },
  splitRps: {
    instruction: '左には勝て、\n右には負けろ！',
  },
  top3Descending: {
    instruction: '大きい順に3つ押せ！',
  },
  ultimateColorEvenSort: {
    instruction: (symbol) => `${symbol}以外の偶数を\n小さい順に全て押せ！`,
  },
  ultimateMathInterferenceSwipe: {
    instruction: '文字は無視！\n矢印と逆方向へ\n答えの回数スワイプ！',
    remainingLabel: (remaining) => `あと${remaining}回`,
    doneLabel: '完了！',
    directionWord: { up: '上', down: '下', left: '左', right: '右' },
  },
  ultimateMathOddSort: {
    instruction: '計算の答えより大きい奇数を\n小さい順に全て押せ！',
  },
  ultimateMemoryOddReverse: {
    instruction: '光った数字のうち\n奇数だけ逆順に\n全て押せ！',
    subMemorize: '数字を覚えろ',
    subAnswer: '覚えた奇数の逆から',
  },
  ultimateRpsQuadReverse: {
    instruction: '逆順に全部勝て！',
    subMemorize: '相手の手を覚えろ',
    subAnswer: '覚えた順番の逆から勝て',
  },
}
