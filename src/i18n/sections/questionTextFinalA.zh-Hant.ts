import type { QuestionTextFinalADict } from './questionTextFinalA'

export const questionTextFinalAZhHant: QuestionTextFinalADict = {
  ascendingEvens: {
    instruction: '只按偶數\n按從小到大的順序全部按下！',
  },
  ascendingOdds: {
    instruction: '只按奇數\n按從小到大的順序全部按下！',
  },
  colorReverseSequence: {
    memorize: '記住圖形發光的順序！',
    answer: '將發光的圖形\n按倒序全部按下！',
  },
  descendingEvens: {
    instruction: '只按偶數\n按從大到小的順序全部按下！',
  },
  descendingOdds: {
    instruction: '只按奇數\n按從大到小的順序全部按下！',
  },
  excludeColor: {
    instruction: (symbol) => `${symbol}以外的\n全部按下！`,
  },
  excludeColorSorted: {
    instruction: (symbol) => `${symbol}以外的\n按從小到大的順序全部按下！`,
  },
  excludeOddOneOut: {
    instruction: '除了落單的那個，\n其餘全部按下！',
  },
  excludeWinningHand: {
    sub: '針對對方出的手勢',
    instruction: '除了獲勝的手勢，\n其餘全部按下！',
  },
  flashEvenReverse: {
    memorize: '記住這些數字！',
    answer: '只按偶數，\n按倒序全部按下！',
  },
  flashOddDescending: {
    memorize: '記住這些數字！',
    answer: '只按奇數，\n按從大到小的順序全部按下！',
  },
  ignoreArrowSwipe: {
    instruction: '無視箭頭！\n朝文字所指的方向滑動！',
    directionWord: (dir) => ({ up: '上', down: '下', left: '左', right: '右' })[dir],
  },
  ignoreTextSwipe: {
    instruction: '無視文字！\n朝箭頭的反方向滑動！',
    directionWord: (dir) => ({ up: '上', down: '下', left: '左', right: '右' })[dir],
  },
  largestNonRedCircle: {
    instruction: (symbol) => `在${symbol}以外的圖形中，\n按下最大的那個！`,
  },
  largestOdd: {
    instruction: '按下最大的奇數！',
  },
  mathRepeatTap: {
    promptSub: (a, b) => `${a} ＋ ${b} ＝ ？ 按答案的次數點按`,
    waitSub: '不要觸碰，等待',
    tapInstruction: '按計算答案的次數點按！',
    stopInstruction: '停！',
  },
  mathReverseSwipe: {
    instruction: '朝箭頭的反方向，\n按計算答案的次數滑動！',
    remaining: (count) => `還差${count}次！`,
    done: '完成！',
  },
  mathThreshold: {
    instruction: '在比答案大的數字中，\n按下最小的那個！',
  },
  memoryArrowReverseSwipe: {
    memorize: '記住箭頭！',
    answer: '朝記住的箭頭的\n反方向滑動！',
  },
  memoryEvenPick: {
    memorize: '記住這些數字！',
    answerSub: '在記住的數字中',
    answerInstruction: '把是偶數的數字\n全部按下！',
  },
  memoryPick: {
    memorize: '記住這些數字！',
    answerSub: '在記住的數字中',
    answerInstruction: '按下第二大的數字！',
  },
  neverLitSpot: {
    memorize: '記住發光的位置！',
    answer: '按下\n從未發光的那個位置！',
  },
}
