import type { HeartDict } from './heart'

export const heartJa: HeartDict = {
  closeAriaLabel: '閉じる',
  unlimitedLabel: '∞ HEART / DOPA PASS',
  regenCapLabel: (cap) => `自然回復の上限：${cap}`,
  regenRateLabel: (minutes) => `回復レート：${minutes}分で1回復`,
  nextRegenLabel: '次の回復まで：',
  nextRegenMax: 'MAX',
  heartGranted: '+1 Heart 獲得しました',
  watchAdButton: (remainingToday) => `動画を見て +1 Heart（本日あと${remainingToday}回）`,
  passUpsellButton: 'DOPA PASSで広告無し・無制限に',
  emptyTitle: 'ハートがありません',
  emptyNextRegenLabel: '次の回復まで',
  closeButton: '閉じる',
}
