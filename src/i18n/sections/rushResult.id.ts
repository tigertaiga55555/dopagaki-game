import type { RushResultDict } from './rushResult'

export const rushResultId: RushResultDict = {
  newBestBanner: '🎉 Rekor terbaik baru!',
  currentLabel: 'Kali ini',
  bestLabel: 'Rekor terbaik',
  limitBreakChallengeLabel: '⚡ TANTANGAN LIMIT BREAK ⚡',
  statLabels:   {
    dopaPercent: 'DOPA%',
    maxCombo: 'COMBO MAKS',
    fastestReaction: 'Reaksi tercepat',
    accuracy: 'Akurasi',
    crimeRecord: 'Catatan kejahatanmu',
  },
  retryLabel: (percent) => {
    if (percent > 100) return 'Tembus batas'
    if (percent === 100) return 'Lanjut lebih jauh'
    if (percent >= 99) return 'Balas dendam'
    if (percent >= 90) return 'Sekali lagi'
    return 'Capai 100%'
  },
  sendChallengeButton: '⚔️ Kirim tantangan',
  shareText: (percent, typeName) => `Mencapai DOPA% sebesar ${percent}%. ${typeName}. Seberapa jauh kamu bisa mencapainya?`,
  statusLine:   {
    absoluteClear: 'Mencapai 500%. Sudah bukan manusia lagi.',
    aimFor500: 'Bidik 500%.',
    perfectClear: 'Berhasil ditaklukkan sepenuhnya.',
    oneMoreQuestion: 'Satu soal lagi. Bisakah kamu mencapai 200%?',
    aimFor200: 'Bisakah kamu mencapai 200%?',
    aimForFinal: 'Bisakah kamu mencapai FINAL?',
    aimFor100: 'Bisakah kamu mencapai 100%?',
  },
}
