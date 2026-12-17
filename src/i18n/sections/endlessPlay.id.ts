import type { EndlessPlayDict } from './endlessPlay'

export const endlessPlayId: EndlessPlayDict = {
  difficultyLabels:   {
    beginner: 'Pemula',
    intermediate: 'Menengah',
    advanced: 'Mahir',
  },
  selectHeading: 'Berapa banyak yang bisa kamu jawab benar berturut-turut?',
  selectSub: '1 SALAH = SELESAI　waktu habis juga mengakhiri',
  advancedRule:   {
    badge: '⚠️ Aturan tingkat lanjut',
    underlineExplainLine1: 'Bagian yang digarisbawahi',
    underlineExplainLine2: 'membalik instruksinya',
    viewExampleButton: 'Lihat aturan (dengan contoh)',
    examplePrompt: '!',
    exampleExplain: (word, correctWord) => `"${word}" yang digarisbawahi berarti kebalikannya → jawabannya adalah "${correctWord}"`,
    noUnderlineNote: '(instruksi tanpa garis bawah dibaca apa adanya)',
  },
  remainingToWinLabel: (n) => `${n} lagi`,
  surpassStreakLabel: (score) => `Lampaui ${score} berturut-turut`,
  challengeThisRecordButton: '⚔️ Tantang dengan rekor ini',
  retryButton: 'Coba lagi',
  changeDifficultyButton: 'Pilih tingkat kesulitan',
  shareText: (difficultyLabel, streak) => `ENDLESS ${difficultyLabel} ${streak} STREAK. Seberapa lama kamu bisa bertahan?`,
}
