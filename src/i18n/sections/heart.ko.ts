import type { HeartDict } from './heart'

export const heartKo: HeartDict = {
  closeAriaLabel: '닫기',
  unlimitedLabel: '∞ HEART / DOPA PASS',
  regenCapLabel: (cap) => `자연 회복 한도: ${cap}`,
  regenRateLabel: (minutes) => `회복 속도: ${minutes}분마다 1회복`,
  nextRegenLabel: '다음 회복까지:',
  nextRegenMax: 'MAX',
  heartGranted: '+1 Heart 획득!',
  watchAdButton: (remainingToday) => `영상 보고 +1 Heart (오늘 ${remainingToday}회 남음)`,
  passUpsellButton: 'DOPA PASS로 광고 없이 무제한으로',
  emptyTitle: '하트가 없습니다',
  emptyNextRegenLabel: '다음 회복까지',
  closeButton: '닫기',
}
