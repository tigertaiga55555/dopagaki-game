import type { ResultCommentDict } from './resultComment'

export const resultCommentId: ResultCommentDict = {
  nearMissOne: 'Hanya kurang 1%.',
  nearMissClose: 'Hampir mencapai 100%.',
  over100: 'Rasanya aku melihat sesuatu yang seharusnya tidak kulihat.',
  exactly100: 'Apa benar-benar mencapai 100%...?',
  great: 'Cukup tahan terhadap rangsangan.',
  good: 'DOPA% yang lumayan hebat.',
  okay: 'Awal yang cukup baik.',
  default: 'Sepertinya belum benar-benar serius.',
  finalTrialCleared200: 'Tanpa satu pun kesalahan, berhasil menaklukkan game sepenuhnya.',
  finalTrialZeroCleared: 'Membuka pintu FINAL DOPA TRIAL, lalu kehabisan tenaga di sana.',
  finalTrialProgress: (trialsCleared) => `FINAL DOPA TRIAL — mencapai ${trialsCleared} / 16, lalu kehabisan tenaga di sana.`,
  challenge500Cleared: 'Menaklukkan semua yang ada di balik 200%. Tak bisa kembali lagi.',
  challenge500Floor400: 'Menembus tembok 400%, dan mencapai batas di sana.',
  challenge500Floor300: 'Menembus tembok 300%, dan mencapai batas di sana.',
  challenge500Floor200: 'Menantang melampaui 200%, dan mencapai batas di sana.',
}
