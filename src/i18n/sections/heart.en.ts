import type { HeartDict } from './heart'

export const heartEn: HeartDict = {
  closeAriaLabel: 'Close',
  unlimitedLabel: '∞ HEART / DOPA PASS',
  regenCapLabel: (cap) => `Natural recovery cap: ${cap}`,
  regenRateLabel: (minutes) => `Recovery rate: +1 every ${minutes} min`,
  nextRegenLabel: 'Next recovery in:',
  nextRegenMax: 'MAX',
  heartGranted: '+1 Heart earned!',
  watchAdButton: (remainingToday) => `Watch a video for +1 Heart (${remainingToday} left today)`,
  passUpsellButton: 'Go unlimited, no ads, with DOPA PASS',
  emptyTitle: 'Out of Hearts',
  emptyNextRegenLabel: 'Next recovery in',
  closeButton: 'Close',
}
