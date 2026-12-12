import type { QuestionTextFinalBDict } from './questionTextFinalB'

export const questionTextFinalBId: QuestionTextFinalBDict = {
  nonMaxEvenAscending: {
    instruction: 'Tekan semua angka genap kecuali yang terbesar,\ndari yang terkecil!',
  },
  notBiggerCircle: {
    instruction: 'Tekan lingkaran yang\nBUKAN yang lebih besar!',
  },
  oppositeFlash: {
    instruction: 'Tekan sisi yang berlawanan\ndengan yang menyala!',
  },
  redFoodSwipe: {
    leftLabel: '← Selain itu geser ke kiri',
    rightLabel: (symbol) => `Makanan dengan ${symbol} geser ke kanan →`,
  },
  redFoodSwipeTriple: {
    leftLabel: '← Selain itu geser ke kiri',
    rightLabel: (symbol) => `Makanan dengan ${symbol} geser ke kanan →`,
    remainingLabel: (remaining) => `Sisa ${remaining}`,
    doneLabel: 'Selesai!',
  },
  reverseSequence: {
    instructionMemorize: 'Hafalkan urutannya!',
    instructionAnswer: 'Tekan urutan yang menyala\nsecara terbalik!',
    slotTopLeft: 'Kiri atas',
    slotTopRight: 'Kanan atas',
    slotBottomLeft: 'Kiri bawah',
    slotBottomRight: 'Kanan bawah',
  },
  rpsForwardSequence: {
    instruction: 'Kalahkan semuanya, sesuai urutan!',
    subMemorize: 'Hafalkan gerakan lawan',
    subAnswer: 'Kalahkan sesuai urutan yang kamu hafal',
  },
  rpsReverseSequence: {
    instruction: 'Kalahkan semuanya, secara terbalik!',
    subMemorize: 'Hafalkan gerakan lawan',
    subAnswer: 'Kalahkan secara terbalik dari urutan yang kamu hafal',
  },
  secondLargestEven: {
    instruction: 'Tekan angka genap terbesar ke-2!',
  },
  secondLargestOdd: {
    instruction: 'Tekan angka ganjil terbesar ke-2!',
  },
  secondLargest: {
    instruction: 'Tekan angka terbesar ke-2!',
  },
  secondSmallest: {
    instruction: 'Tekan angka terkecil ke-2!',
  },
  smallestBlueCircle: {
    instruction: (symbol) => `Di antara bentuk ${symbol},\ntekan yang paling kecil!`,
  },
  smallestEven: {
    instruction: 'Tekan angka genap terkecil!',
  },
  splitRps: {
    instruction: 'Menang di kiri,\nkalah di kanan!',
  },
  top3Descending: {
    instruction: 'Tekan 3 angka terbesar, dari yang terbesar!',
  },
  ultimateColorEvenSort: {
    instruction: (symbol) => `Tekan semua angka genap kecuali bentuk ${symbol},\ndari yang terkecil!`,
  },
  ultimateMathInterferenceSwipe: {
    instruction: 'Abaikan kata! Geser ke arah\nberlawanan dari tanda panah,\nsebanyak jawabannya!',
    remainingLabel: (remaining) => `Sisa ${remaining}`,
    doneLabel: 'Selesai!',
    directionWord: { up: 'Atas', down: 'Bawah', left: 'Kiri', right: 'Kanan' },
  },
  ultimateMathOddSort: {
    instruction: 'Tekan semua angka ganjil yang lebih besar dari jawabannya,\ndari yang terkecil!',
  },
  ultimateMemoryOddReverse: {
    instruction: 'Dari angka yang menyala, tekan yang ganjil\nsecara terbalik!',
    subMemorize: 'Hafalkan angkanya',
    subAnswer: 'Kebalikan dari angka ganjil yang kamu hafal',
  },
  ultimateRpsQuadReverse: {
    instruction: 'Kalahkan semuanya, secara terbalik!',
    subMemorize: 'Hafalkan gerakan lawan',
    subAnswer: 'Kalahkan secara terbalik dari urutan yang kamu hafal',
  },
}
