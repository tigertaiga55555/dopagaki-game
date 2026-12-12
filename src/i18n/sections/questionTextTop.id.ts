import type { QuestionTextTopDict } from './questionTextTop'

export const questionTextTopId: QuestionTextTopDict = {
  arrowSwipe: {
    instruction: 'Geser ke arah\ntanda panah!',
  },
  biggerShape: {
    instruction: 'Ketuk lingkaran yang lebih besar!',
  },
  bonusTime: {
    tapNow: 'KETUK SECEPAT MUNGKIN!!!!',
  },
  clearNotifications: {
    onlyClear: (symbol) => `Hapus hanya notifikasi ${symbol}!`,
  },
  color: {
    pressSymbol: (symbol) => `Ketuk ${symbol}!`,
  },
  colorWord: {
    sub: 'Abaikan arti katanya',
    instruction: 'Ketuk bentuk\nyang kamu lihat!',
    shapeWord: (shape) => ({ circle: 'bulat', triangle: 'segitiga', square: 'kotak', cross: 'silang' })[shape],
  },
  differentOne: {
    instruction: 'Ketuk bentuk yang berbeda!',
  },
  dragGoal: {
    instruction: 'Seret bola\nke gawang!',
  },
  evenNumber: {
    instruction: 'Ketuk angka genap!',
  },
  fewerSide: {
    instruction: 'Ketuk sisi dengan titik lebih sedikit!',
  },
  flashSpot: {
    instruction: 'Ketuk lingkaran yang berkedip!',
  },
  findTarget: {
    findEmoji: (emoji) => `Cari ${emoji}!`,
  },
  foodSort: {
    foodHint: 'Makanan → geser ke kiri',
    otherHint: 'Lainnya → geser ke kanan',
    nudge: 'Geser ke ← atau →!',
  },
  goWait: {
    pressWhenAppears: (symbol) => `Ketuk saat ${symbol} muncul!`,
  },
  holdPress: {
    sub: 'Melepas berarti gagal',
    instruction: 'Tahan terus\njangan lepas!',
  },
  math: {
    sub: 'Ketuk jawaban yang benar',
    equation: (a, b) => `${a} + ${b} = ?`,
  },
  moreSide: {
    instruction: 'Ketuk sisi dengan titik lebih banyak!',
  },
  noPress: {
    instruction: 'Jangan tekan!',
  },
  notifRush: {
    onlySymbol: (symbol) => `Hapus hanya ${symbol}!`,
  },
  numberExtreme: {
    pressMax: 'Ketuk angka terbesar!',
    pressMin: 'Ketuk angka terkecil!',
  },
  oddNumber: {
    instruction: 'Ketuk angka ganjil!',
  },
  oddOneOut: {
    instruction: 'Ketuk yang beda sendiri!',
  },
  popTarget: {
    instruction: 'Ketuk lingkaran\nyang muncul!',
  },
  rapidStop: {
    tapBadge: '🟢 Ketuk terus',
    bigTap: 'Ketuk terus!',
  },
  releaseZone: {
    instruction: 'Lepas di dalam zona!',
  },
  repeatTap: {
    countingSub: 'Berhenti pas di jumlah yang ditentukan',
    confirmStopSub: 'Tunggu, jangan sentuh',
    stopNow: 'Berhenti!',
    tapCount: (required) => `Ketuk ${required} kali!`,
  },
  reverseArrowSwipe: {
    sub: 'Geser ke arah berlawanan',
    instruction: 'Geser berlawanan\ndengan tanda panah!',
  },
  rps: {
    sub: 'Tanggapi tangan lawan dengan benar',
    instructionLabel: {
      win: 'Menang!',
      lose: 'Kalah!',
      tie: 'Seri!',
    },
  },
  sameOne: {
    instruction: 'Ketuk yang muncul dua kali!',
  },
  selectionProgress: {
    progress: (done, total) => `Terpilih ${done} / ${total}`,
  },
  sequenceTap: {
    instruction: 'Ketuk sesuai urutan:\n1 → 2 → 3 → 4!',
  },
  shortVideoSwipe: {
    instruction: 'Geser ke atas 3 kali!',
    remainingCount: (remaining) => `Sisa ${remaining}`,
    done: 'Selesai!',
  },
  skipWait: {
    instruction: 'Ketuk saat SKIP muncul!',
    countdown: (count) => `SKIP dalam ${count}`,
  },
  spotChange: {
    beforeChange: 'Ketuk saat gambarnya berubah!',
    afterChange: 'Ketuk gambar yang berubah!',
  },
  stopAt100: {
    stopRange: (low, high) => `STOP di antara ${low}-${high}!`,
  },
  swipe: {
    direction: (id) =>
      ({
        up: 'Geser ke atas!',
        down: 'Geser ke bawah!',
        left: 'Geser ke kiri!',
        right: 'Geser ke kanan!',
      })[id],
  },
}
