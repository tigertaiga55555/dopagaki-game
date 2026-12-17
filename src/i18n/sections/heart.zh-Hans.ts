import type { HeartDict } from './heart'

export const heartZhHans: HeartDict = {
  closeAriaLabel: '关闭',
  unlimitedLabel: '∞ HEART / DOPA PASS',
  regenCapLabel: (cap) => `自然回复上限：${cap}`,
  regenRateLabel: (minutes) => `回复速度：每${minutes}分钟恢复1个`,
  nextRegenLabel: '下次恢复倒计时：',
  nextRegenMax: 'MAX',
  heartGranted: '获得 +1 Heart！',
  watchAdButton: (remainingToday) => `观看视频获得 +1 Heart（今日还可${remainingToday}次）`,
  passUpsellButton: '开通 DOPA PASS，畅玩无广告无限次',
  emptyTitle: '爱心已用尽',
  emptyNextRegenLabel: '下次恢复倒计时',
  closeButton: '关闭',
}
