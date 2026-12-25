import type { HeartDict } from './heart'

export const heartId: HeartDict = {
  closeAriaLabel: 'Tutup',
  unlimitedLabel: '∞ HEART / DOPA PASS',
  regenCapLabel: (cap) => `Batas pemulihan alami: ${cap}`,
  regenRateLabel: (minutes) => `Kecepatan pemulihan: +1 setiap ${minutes} menit`,
  nextRegenLabel: 'Pemulihan berikutnya dalam:',
  nextRegenMax: 'MAX',
  heartGranted: 'Dapat +1 Heart!',
  watchAdButton: (remainingToday) => `Tonton video untuk +1 Heart (sisa ${remainingToday} kali hari ini)`,
  passUpsellButton: 'Bebas iklan dan tanpa batas dengan DOPA PASS',
  emptyTitle: 'Heart Habis',
  emptyNextRegenLabel: 'Pemulihan berikutnya dalam',
  closeButton: 'Tutup',
}
