import type { ResultShareDict } from './resultShare'

export const resultShareId: ResultShareDict = {
  challengeCreatingLabel: 'Membuat tantangan…',
  challengeInfoAriaLabel: 'Apa itu tantangan?',
  challengeCreateFailedToast: 'Gagal membuat tantangan. Coba lagi.',
  xShareButton: '𝕏 Bagikan hasil',
  shareRewardRemainingLabel: (count) => `Bagikan untuk +1 Heart (tersisa ${count} kali hari ini)`,
  shareRewardClaimedLabel: 'Hadiah Heart hari ini sudah diklaim',
  webShareButton: 'Bagikan hasil',
  webShareUnsupportedCopiedToast: 'Berbagi tidak didukung di sini, jadi teks dan tautan telah disalin',
  webShareFailedToast: 'Gagal membagikan. Coba lagi.',
}
