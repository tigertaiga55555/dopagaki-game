import type { QuestionTextFinalBDict } from './questionTextFinalB'

export const questionTextFinalBZhHant: QuestionTextFinalBDict = {
  nonMaxEvenAscending: {
    instruction: '按從小到大的順序\n點擊除最大值以外的所有偶數！',
  },
  notBiggerCircle: {
    instruction: '點擊不是較大的\n那個圓！',
  },
  oppositeFlash: {
    instruction: '點擊閃光位置\n的對面！',
  },
  redFoodSwipe: {
    leftLabel: '← 其他的向左滑',
    rightLabel: (symbol) => `帶${symbol}的食物向右滑 →`,
  },
  redFoodSwipeTriple: {
    leftLabel: '← 其他的向左滑',
    rightLabel: (symbol) => `帶${symbol}的食物向右滑 →`,
    remainingLabel: (remaining) => `還剩${remaining}張`,
    doneLabel: '完成！',
  },
  reverseSequence: {
    instructionMemorize: '記住順序！',
    instructionAnswer: '按閃光順序的\n倒序全部點擊！',
    slotTopLeft: '左上',
    slotTopRight: '右上',
    slotBottomLeft: '左下',
    slotBottomRight: '右下',
  },
  rpsForwardSequence: {
    instruction: '按順序全部獲勝！',
    subMemorize: '記住對手的出拳',
    subAnswer: '按記住的順序獲勝',
  },
  rpsReverseSequence: {
    instruction: '按倒序全部獲勝！',
    subMemorize: '記住對手的出拳',
    subAnswer: '按記住順序的倒序獲勝',
  },
  secondLargestEven: {
    instruction: '點擊第二大的偶數！',
  },
  secondLargestOdd: {
    instruction: '點擊第二大的奇數！',
  },
  secondLargest: {
    instruction: '點擊第二大的數字！',
  },
  secondSmallest: {
    instruction: '點擊第二小的數字！',
  },
  smallestBlueCircle: {
    instruction: (symbol) => `在${symbol}中\n點擊最小的那個！`,
  },
  smallestEven: {
    instruction: '點擊最小的偶數！',
  },
  splitRps: {
    instruction: '左邊要贏，\n右邊要輸！',
  },
  top3Descending: {
    instruction: '按從大到小點擊前3個！',
  },
  ultimateColorEvenSort: {
    instruction: (symbol) => `按從小到大的順序\n點擊除${symbol}以外的所有偶數！`,
  },
  ultimateMathInterferenceSwipe: {
    instruction: '忽略文字！按答案的次數\n向箭頭的反方向\n滑動！',
    remainingLabel: (remaining) => `還剩${remaining}次`,
    doneLabel: '完成！',
    directionWord: { up: '上', down: '下', left: '左', right: '右' },
  },
  ultimateMathOddSort: {
    instruction: '按從小到大的順序\n點擊大於計算答案的所有奇數！',
  },
  ultimateMemoryOddReverse: {
    instruction: '在閃過的數字中，將奇數\n按倒序\n全部點擊！',
    subMemorize: '記住數字',
    subAnswer: '按記住的奇數的倒序',
  },
  ultimateRpsQuadReverse: {
    instruction: '按倒序全部獲勝！',
    subMemorize: '記住對手的出拳',
    subAnswer: '按記住順序的倒序獲勝',
  },
}
