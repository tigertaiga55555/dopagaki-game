import type { HeartDict } from './heart'

export const heartZhHant: HeartDict = {
  closeAriaLabel: '關閉',
  unlimitedLabel: '∞ HEART / DOPA PASS',
  regenCapLabel: (cap) => `自然恢復上限：${cap}`,
  regenRateLabel: (minutes) => `恢復速度：每${minutes}分鐘恢復1個`,
  nextRegenLabel: '距離下次恢復：',
  nextRegenMax: 'MAX',
  heartGranted: '獲得 +1 Heart！',
  watchAdButton: (remainingToday) => `觀看影片獲得 +1 Heart（今天還可${remainingToday}次）`,
  passUpsellButton: '開通 DOPA PASS，暢玩無廣告、無限次',
  emptyTitle: '愛心已用盡',
  emptyNextRegenLabel: '距離下次恢復',
  closeButton: '關閉',
}
