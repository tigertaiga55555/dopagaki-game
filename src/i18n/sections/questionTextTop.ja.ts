import type { QuestionTextTopDict } from './questionTextTop'

export const questionTextTopJa: QuestionTextTopDict = {
  arrowSwipe: {
    instruction: '矢印の方向へ\nスワイプ！',
  },
  biggerShape: {
    instruction: '大きい丸を押せ！',
  },
  bonusTime: {
    tapNow: '連打しろ！！！！',
  },
  clearNotifications: {
    onlyClear: (symbol) => `${symbol}の通知だけ消せ！`,
  },
  color: {
    pressSymbol: (symbol) => `${symbol}を押せ！`,
  },
  colorWord: {
    sub: '文字の意味は無視する',
    instruction: '表示されている\n図形を押せ！',
    shapeWord: (shape) => ({ circle: 'まる', triangle: 'さんかく', square: 'しかく', cross: 'ばつ' })[shape],
  },
  differentOne: {
    instruction: '仲間と違う形を押せ！',
  },
  dragGoal: {
    instruction: '丸をゴールへ\n運べ！',
  },
  evenNumber: {
    instruction: '偶数を押せ！',
  },
  fewerSide: {
    instruction: '点が少ない方を押せ！',
  },
  flashSpot: {
    instruction: '光った丸を押せ！',
  },
  findTarget: {
    findEmoji: (emoji) => `${emoji}を探せ！`,
  },
  foodSort: {
    foodHint: '食べ物 → 左へスワイプ',
    otherHint: 'その他 → 右へスワイプ',
    nudge: '← → にスワイプ！',
  },
  goWait: {
    pressWhenAppears: (symbol) => `${symbol}が出たら押せ！`,
  },
  holdPress: {
    sub: '離すと失敗',
    instruction: '指を離さず\n長押し！',
  },
  math: {
    sub: '計算した答えを押せ',
    equation: (a, b) => `${a} ＋ ${b} ＝ ？`,
  },
  moreSide: {
    instruction: '点が多い方を押せ！',
  },
  noPress: {
    instruction: '押すな！',
  },
  notifRush: {
    onlySymbol: (symbol) => `${symbol}だけ消せ！`,
  },
  numberExtreme: {
    pressMax: '一番大きい数字を押せ！',
    pressMin: '一番小さい数字を押せ！',
  },
  oddNumber: {
    instruction: '奇数を押せ！',
  },
  oddOneOut: {
    instruction: '仲間外れを押せ！',
  },
  popTarget: {
    instruction: '出てきた丸を\n押せ！',
  },
  rapidStop: {
    tapBadge: '🟢 連打',
    bigTap: '連打！',
  },
  releaseZone: {
    instruction: '枠の中で離せ！',
  },
  repeatTap: {
    countingSub: '規定回数で止まれ',
    confirmStopSub: '指を触れずに待て',
    stopNow: '止まれ！',
    tapCount: (required) => `${required}回タップせよ！`,
  },
  reverseArrowSwipe: {
    sub: '表示と反対の向きへ',
    instruction: '矢印と逆に\nスワイプ！',
  },
  rps: {
    sub: '相手の手に正しく応じろ',
    instructionLabel: {
      win: '勝て！',
      lose: '負けろ！',
      tie: 'あいこにしろ！',
    },
  },
  sameOne: {
    instruction: '2つある同じ絵を押せ！',
  },
  selectionProgress: {
    progress: (done, total) => `選択 ${done} / ${total}`,
  },
  sequenceTap: {
    instruction: '1 → 2 → 3 → 4\nの順に押せ！',
  },
  shortVideoSwipe: {
    instruction: '↑ 上に3回スワイプ！',
    remainingCount: (remaining) => `あと${remaining}回`,
    done: '完了！',
  },
  skipWait: {
    instruction: 'SKIPが出たら押せ！',
    countdown: (count) => `SKIPまで ${count}`,
  },
  spotChange: {
    beforeChange: '絵が変わったら押せ！',
    afterChange: '変わった絵を押せ！',
  },
  stopAt100: {
    stopRange: (low, high) => `${low}〜${high}でSTOP！`,
  },
  swipe: {
    direction: (id) =>
      ({
        up: '上にスワイプ！',
        down: '下にスワイプ！',
        left: '左にスワイプ！',
        right: '右にスワイプ！',
      })[id],
  },
}
