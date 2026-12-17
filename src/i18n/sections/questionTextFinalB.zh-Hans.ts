import type { QuestionTextFinalBDict } from './questionTextFinalB'

export const questionTextFinalBZhHans: QuestionTextFinalBDict = {
  nonMaxEvenAscending: {
    instruction: '按从小到大的顺序\n点击除最大值以外的所有偶数！',
  },
  notBiggerCircle: {
    instruction: '点击不是更大的\n那个圆！',
  },
  oppositeFlash: {
    instruction: '点击闪光位置\n的对面！',
  },
  redFoodSwipe: {
    leftLabel: '← 其他的向左滑',
    rightLabel: (symbol) => `带${symbol}的食物向右滑 →`,
  },
  redFoodSwipeTriple: {
    leftLabel: '← 其他的向左滑',
    rightLabel: (symbol) => `带${symbol}的食物向右滑 →`,
    remainingLabel: (remaining) => `还剩${remaining}张`,
    doneLabel: '完成！',
  },
  reverseSequence: {
    instructionMemorize: '记住顺序！',
    instructionAnswer: '按闪光顺序的\n倒序全部点击！',
    slotTopLeft: '左上',
    slotTopRight: '右上',
    slotBottomLeft: '左下',
    slotBottomRight: '右下',
  },
  rpsForwardSequence: {
    instruction: '按顺序全部获胜！',
    subMemorize: '记住对手的出拳',
    subAnswer: '按记住的顺序获胜',
  },
  rpsReverseSequence: {
    instruction: '按倒序全部获胜！',
    subMemorize: '记住对手的出拳',
    subAnswer: '按记住顺序的倒序获胜',
  },
  secondLargestEven: {
    instruction: '点击第二大的偶数！',
  },
  secondLargestOdd: {
    instruction: '点击第二大的奇数！',
  },
  secondLargest: {
    instruction: '点击第二大的数字！',
  },
  secondSmallest: {
    instruction: '点击第二小的数字！',
  },
  smallestBlueCircle: {
    instruction: (symbol) => `在${symbol}中\n点击最小的那个！`,
  },
  smallestEven: {
    instruction: '点击最小的偶数！',
  },
  splitRps: {
    instruction: '左边要赢，\n右边要输！',
  },
  top3Descending: {
    instruction: '按从大到小点击前3个！',
  },
  ultimateColorEvenSort: {
    instruction: (symbol) => `按从小到大的顺序\n点击除${symbol}以外的所有偶数！`,
  },
  ultimateMathInterferenceSwipe: {
    instruction: '忽略文字！按答案的次数\n向箭头的反方向\n滑动！',
    remainingLabel: (remaining) => `还剩${remaining}次`,
    doneLabel: '完成！',
    directionWord: { up: '上', down: '下', left: '左', right: '右' },
  },
  ultimateMathOddSort: {
    instruction: '按从小到大的顺序\n点击大于计算答案的所有奇数！',
  },
  ultimateMemoryOddReverse: {
    instruction: '在闪过的数字中，将奇数\n按倒序\n全部点击！',
    subMemorize: '记住数字',
    subAnswer: '按记住的奇数的倒序',
  },
  ultimateRpsQuadReverse: {
    instruction: '按倒序全部获胜！',
    subMemorize: '记住对手的出拳',
    subAnswer: '按记住顺序的倒序获胜',
  },
}
