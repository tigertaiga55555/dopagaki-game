import type { QuestionTextTopDict } from './questionTextTop'

export const questionTextTopZhHans: QuestionTextTopDict = {
  arrowSwipe: {
    instruction: '向箭头指示的方向\n滑动！',
  },
  biggerShape: {
    instruction: '点大的圆！',
  },
  bonusTime: {
    tapNow: '快速连点！！！！',
  },
  clearNotifications: {
    onlyClear: (symbol) => `只消除${symbol}的通知！`,
  },
  color: {
    pressSymbol: (symbol) => `点${symbol}！`,
  },
  colorWord: {
    sub: '忽略文字的意思',
    instruction: '点显示出来的\n图形！',
    shapeWord: (shape) => ({ circle: '圆形', triangle: '三角形', square: '方形', cross: '叉形' })[shape],
  },
  differentOne: {
    instruction: '点和别人不一样的图形！',
  },
  dragGoal: {
    instruction: '把圆拖到\n目标区！',
  },
  evenNumber: {
    instruction: '点偶数！',
  },
  fewerSide: {
    instruction: '点点数较少的一边！',
  },
  flashSpot: {
    instruction: '点闪过的圆！',
  },
  findTarget: {
    findEmoji: (emoji) => `找出${emoji}！`,
  },
  foodSort: {
    foodHint: '食物 → 向左滑',
    otherHint: '其他 → 向右滑',
    nudge: '向 ← → 滑动！',
  },
  goWait: {
    pressWhenAppears: (symbol) => `出现${symbol}时点一下！`,
  },
  holdPress: {
    sub: '松手即失败',
    instruction: '按住不要松手\n长按！',
  },
  math: {
    sub: '点算出来的答案',
    equation: (a, b) => `${a} + ${b} = ?`,
  },
  moreSide: {
    instruction: '点点数较多的一边！',
  },
  noPress: {
    instruction: '不要点！',
  },
  notifRush: {
    onlySymbol: (symbol) => `只消除${symbol}！`,
  },
  numberExtreme: {
    pressMax: '点最大的数字！',
    pressMin: '点最小的数字！',
  },
  oddNumber: {
    instruction: '点奇数！',
  },
  oddOneOut: {
    instruction: '点格格不入的那个！',
  },
  popTarget: {
    instruction: '点出现的圆！',
  },
  rapidStop: {
    tapBadge: '🟢 连点',
    bigTap: '连点！',
  },
  releaseZone: {
    instruction: '在区域内松手！',
  },
  repeatTap: {
    countingSub: '按规定次数停下',
    confirmStopSub: '不要碰，等待',
    stopNow: '停！',
    tapCount: (required) => `点${required}次！`,
  },
  reverseArrowSwipe: {
    sub: '向与显示相反的方向',
    instruction: '向箭头的相反方向\n滑动！',
  },
  rps: {
    sub: '正确应对对方出的手势',
    instructionLabel: {
      win: '获胜！',
      lose: '输掉！',
      tie: '打平！',
    },
  },
  sameOne: {
    instruction: '点出现两次的那个图案！',
  },
  selectionProgress: {
    progress: (done, total) => `已选 ${done} / ${total}`,
  },
  sequenceTap: {
    instruction: '按1 → 2 → 3 → 4\n的顺序点！',
  },
  shortVideoSwipe: {
    instruction: '↑ 向上滑动3次！',
    remainingCount: (remaining) => `还剩${remaining}次`,
    done: '完成！',
  },
  skipWait: {
    instruction: '出现SKIP时点一下！',
    countdown: (count) => `距SKIP还有 ${count}`,
  },
  spotChange: {
    beforeChange: '图案变化时点一下！',
    afterChange: '点变化后的图案！',
  },
  stopAt100: {
    stopRange: (low, high) => `在${low}~${high}之间STOP！`,
  },
  swipe: {
    direction: (id) =>
      ({
        up: '向上滑动！',
        down: '向下滑动！',
        left: '向左滑动！',
        right: '向右滑动！',
      })[id],
  },
}
