import type { QuestionTextFinalADict } from './questionTextFinalA'

export const questionTextFinalAId: QuestionTextFinalADict = {
  ascendingEvens: {
    instruction: 'Tekan hanya angka genap,\nsecara berurutan dari kecil ke besar!',
  },
  ascendingOdds: {
    instruction: 'Tekan hanya angka ganjil,\nsecara berurutan dari kecil ke besar!',
  },
  colorReverseSequence: {
    memorize: 'Hafalkan urutan bentuk yang menyala!',
    answer: 'Tekan bentuk yang menyala,\nsecara berurutan terbalik!',
  },
  descendingEvens: {
    instruction: 'Tekan hanya angka genap,\nsecara berurutan dari besar ke kecil!',
  },
  descendingOdds: {
    instruction: 'Tekan hanya angka ganjil,\nsecara berurutan dari besar ke kecil!',
  },
  excludeColor: {
    instruction: (symbol) => `Tekan semua kecuali ${symbol}!`,
  },
  excludeColorSorted: {
    instruction: (symbol) => `Tekan semua kecuali ${symbol},\nsecara berurutan dari kecil ke besar!`,
  },
  excludeOddOneOut: {
    instruction: 'Tekan semua\nkecuali yang berbeda!',
  },
  excludeWinningHand: {
    sub: 'Melawan tangan lawan',
    instruction: 'Tekan semua\nkecuali tangan yang menang!',
  },
  flashEvenReverse: {
    memorize: 'Hafalkan angka-angkanya!',
    answer: 'Tekan hanya yang genap,\nsecara berurutan terbalik!',
  },
  flashOddDescending: {
    memorize: 'Hafalkan angka-angkanya!',
    answer: 'Tekan hanya yang ganjil,\ndari besar ke kecil!',
  },
  ignoreArrowSwipe: {
    instruction: 'Abaikan tanda panahnya!\nGeser ke arah yang ditunjukkan kata!',
    directionWord: (dir) => ({ up: 'ATAS', down: 'BAWAH', left: 'KIRI', right: 'KANAN' })[dir],
  },
  ignoreTextSwipe: {
    instruction: 'Abaikan katanya!\nGeser ke arah berlawanan dari tanda panah!',
    directionWord: (dir) => ({ up: 'ATAS', down: 'BAWAH', left: 'KIRI', right: 'KANAN' })[dir],
  },
  largestNonRedCircle: {
    instruction: (symbol) => `Tekan yang terbesar selain ${symbol}!`,
  },
  largestOdd: {
    instruction: 'Tekan angka ganjil terbesar!',
  },
  mathRepeatTap: {
    promptSub: (a, b) => `${a} + ${b} = ? Tekan sebanyak itu`,
    waitSub: 'Jangan sentuh, tunggu',
    tapInstruction: 'Tekan sebanyak jawaban hitungannya!',
    stopInstruction: 'Berhenti!',
  },
  mathReverseSwipe: {
    instruction: 'Geser ke arah berlawanan dari tanda panah,\nsebanyak jawaban hitungannya!',
    remaining: (count) => `Kurang ${count} lagi!`,
    done: 'Selesai!',
  },
  mathThreshold: {
    instruction: 'Tekan angka terkecil\nyang lebih besar dari jawabannya!',
  },
  memoryArrowReverseSwipe: {
    memorize: 'Hafalkan tanda panahnya!',
    answer: 'Geser ke arah berlawanan\ndari tanda panah yang kamu hafal!',
  },
  memoryEvenPick: {
    memorize: 'Hafalkan angka-angkanya!',
    answerSub: 'Dari angka yang kamu hafal',
    answerInstruction: 'Tekan semua angka\nyang genap!',
  },
  memoryPick: {
    memorize: 'Hafalkan angka-angkanya!',
    answerSub: 'Dari angka yang kamu hafal',
    answerInstruction: 'Tekan angka terbesar kedua!',
  },
  neverLitSpot: {
    memorize: 'Hafalkan tempat yang menyala!',
    answer: 'Tekan tempat yang\ntidak pernah menyala!',
  },
}
