import type { QuestionTextTopDict } from './questionTextTop'

export const questionTextTopZhHant: QuestionTextTopDict = {
  arrowSwipe: {
    instruction: '往箭頭指示的方向\n滑動！',
  },
  biggerShape: {
    instruction: '點大的圓！',
  },
  bonusTime: {
    tapNow: '快速連點！！！！',
  },
  clearNotifications: {
    onlyClear: (symbol) => `只消除${symbol}的通知！`,
  },
  color: {
    pressSymbol: (symbol) => `點${symbol}！`,
  },
  colorWord: {
    sub: '請忽略文字的意思',
    instruction: '點顯示出來的\n圖形！',
    shapeWord: (shape) => ({ circle: '圓形', triangle: '三角形', square: '方形', cross: '叉形' })[shape],
  },
  differentOne: {
    instruction: '點和大家不一樣的圖形！',
  },
  dragGoal: {
    instruction: '把圓拖到\n終點區！',
  },
  evenNumber: {
    instruction: '點偶數！',
  },
  fewerSide: {
    instruction: '點點數較少的一邊！',
  },
  flashSpot: {
    instruction: '點閃過的圓！',
  },
  findTarget: {
    findEmoji: (emoji) => `找出${emoji}！`,
  },
  foodSort: {
    foodHint: '食物 → 向左滑',
    otherHint: '其他 → 向右滑',
    nudge: '往 ← → 滑動！',
  },
  goWait: {
    pressWhenAppears: (symbol) => `出現${symbol}時點一下！`,
  },
  holdPress: {
    sub: '放手即失敗',
    instruction: '按住不要放手\n長按！',
  },
  math: {
    sub: '點出算好的答案',
    equation: (a, b) => `${a} + ${b} = ?`,
  },
  moreSide: {
    instruction: '點點數較多的一邊！',
  },
  noPress: {
    instruction: '不要按！',
  },
  notifRush: {
    onlySymbol: (symbol) => `只消除${symbol}！`,
  },
  numberExtreme: {
    pressMax: '點最大的數字！',
    pressMin: '點最小的數字！',
  },
  oddNumber: {
    instruction: '點奇數！',
  },
  oddOneOut: {
    instruction: '點格格不入的那個！',
  },
  popTarget: {
    instruction: '點出現的圓！',
  },
  rapidStop: {
    tapBadge: '🟢 連點',
    bigTap: '連點！',
  },
  releaseZone: {
    instruction: '在區域內放手！',
  },
  repeatTap: {
    countingSub: '按規定次數停下',
    confirmStopSub: '請不要碰，等待',
    stopNow: '停！',
    tapCount: (required) => `點${required}次！`,
  },
  reverseArrowSwipe: {
    sub: '往與顯示相反的方向',
    instruction: '往箭頭的相反方向\n滑動！',
  },
  rps: {
    sub: '正確應對對方出的手勢',
    instructionLabel: {
      win: '獲勝！',
      lose: '輸掉！',
      tie: '打平！',
    },
  },
  sameOne: {
    instruction: '點出現兩次的那個圖案！',
  },
  selectionProgress: {
    progress: (done, total) => `已選 ${done} / ${total}`,
  },
  sequenceTap: {
    instruction: '按1 → 2 → 3 → 4\n的順序點！',
  },
  shortVideoSwipe: {
    instruction: '↑ 向上滑動3次！',
    remainingCount: (remaining) => `還剩${remaining}次`,
    done: '完成！',
  },
  skipWait: {
    instruction: '出現SKIP時點一下！',
    countdown: (count) => `距SKIP還有 ${count}`,
  },
  spotChange: {
    beforeChange: '圖案變化時點一下！',
    afterChange: '點變化後的圖案！',
  },
  stopAt100: {
    stopRange: (low, high) => `在${low}~${high}之間STOP！`,
  },
  swipe: {
    direction: (id) =>
      ({
        up: '向上滑動！',
        down: '向下滑動！',
        left: '向左滑動！',
        right: '向右滑動！',
      })[id],
  },
}
