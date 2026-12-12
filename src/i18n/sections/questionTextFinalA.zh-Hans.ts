import type { QuestionTextFinalADict } from './questionTextFinalA'

export const questionTextFinalAZhHans: QuestionTextFinalADict = {
  ascendingEvens: {
    instruction: '只按偶数\n按从小到大的顺序全部按下！',
  },
  ascendingOdds: {
    instruction: '只按奇数\n按从小到大的顺序全部按下！',
  },
  colorReverseSequence: {
    memorize: '记住图形发光的顺序！',
    answer: '将发光的图形\n按倒序全部按下！',
  },
  descendingEvens: {
    instruction: '只按偶数\n按从大到小的顺序全部按下！',
  },
  descendingOdds: {
    instruction: '只按奇数\n按从大到小的顺序全部按下！',
  },
  excludeColor: {
    instruction: (symbol) => `${symbol}以外的\n全部按下！`,
  },
  excludeColorSorted: {
    instruction: (symbol) => `${symbol}以外的\n按从小到大的顺序全部按下！`,
  },
  excludeOddOneOut: {
    instruction: '除了落单的那个，\n其余全部按下！',
  },
  excludeWinningHand: {
    sub: '针对对方出的手势',
    instruction: '除了获胜的手势，\n其余全部按下！',
  },
  flashEvenReverse: {
    memorize: '记住这些数字！',
    answer: '只按偶数，\n按倒序全部按下！',
  },
  flashOddDescending: {
    memorize: '记住这些数字！',
    answer: '只按奇数，\n按从大到小的顺序全部按下！',
  },
  ignoreArrowSwipe: {
    instruction: '无视箭头！\n朝文字所指的方向滑动！',
    directionWord: (dir) => ({ up: '上', down: '下', left: '左', right: '右' })[dir],
  },
  ignoreTextSwipe: {
    instruction: '无视文字！\n朝箭头的反方向滑动！',
    directionWord: (dir) => ({ up: '上', down: '下', left: '左', right: '右' })[dir],
  },
  largestNonRedCircle: {
    instruction: (symbol) => `在${symbol}以外的图形中，\n按下最大的那个！`,
  },
  largestOdd: {
    instruction: '按下最大的奇数！',
  },
  mathRepeatTap: {
    promptSub: (a, b) => `${a} ＋ ${b} ＝ ？ 按答案的次数点按`,
    waitSub: '不要触碰，等待',
    tapInstruction: '按计算答案的次数点按！',
    stopInstruction: '停！',
  },
  mathReverseSwipe: {
    instruction: '朝箭头的反方向，\n按计算答案的次数滑动！',
    remaining: (count) => `还差${count}次！`,
    done: '完成！',
  },
  mathThreshold: {
    instruction: '在比答案大的数字中，\n按下最小的那个！',
  },
  memoryArrowReverseSwipe: {
    memorize: '记住箭头！',
    answer: '朝记住的箭头的\n反方向滑动！',
  },
  memoryEvenPick: {
    memorize: '记住这些数字！',
    answerSub: '在记住的数字中',
    answerInstruction: '把是偶数的数字\n全部按下！',
  },
  memoryPick: {
    memorize: '记住这些数字！',
    answerSub: '在记住的数字中',
    answerInstruction: '按下第二大的数字！',
  },
  neverLitSpot: {
    memorize: '记住发光的位置！',
    answer: '按下\n从未发光的那个位置！',
  },
}
