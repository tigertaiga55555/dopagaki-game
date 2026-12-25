import type { QuestionTextC500Dict } from './questionTextC500'

export const questionTextC500Id: QuestionTextC500Dict = {
  excludePick: {
    prefix: 'Ketuk semua bentuk yang ',
    suffix: '!',
  },
  insideOutsideCountPick: {
    onlyCountSuffix: ' bentuk saja, ',
    zoneSuffix: ' grup: ',
    mostPrefix: 'pilih grup dengan jumlah paling ',
    mostSuffix: '!',
  },
  interferenceSwipe: {
    ignoreArrow: 'Abaikan tanda panah!',
    suffix: ': Geser!',
  },
  lengthPick: {
    thickOnlyPrefix: 'Bandingkan hanya batang berbingkai tebal. ',
    sideSuffix: ': ',
    mostPrefix: 'ketuk batang yang paling ',
    mostSuffix: '!',
  },
  numberPick: {
    evenOnlyPrefix: 'Di antara angka genap, ',
    sideSuffix: ': ',
    mostPrefix: 'ketuk angka paling ',
    mostSuffix: '!',
  },
  positionPick: {
    evenOnlyPrefix: 'Hitung hanya angka genap. ',
    rowSuffix: ' baris: ',
    suffix: ' — ketuk itu!',
  },
  rpsCompound: {
    handLabel: {
      rock: 'Batu',
      paper: 'Kertas',
      scissors: 'Gunting',
    },
    opponentSuffix: ': mainkan untuk ',
    suffix: ' melawannya!',
  },
  secondRankPick: {
    evenOnlyPrefix: 'Di antara angka genap, ',
    sideSuffix: ': ',
    secondPrefix: 'ketuk angka ke-2 paling ',
    suffix: '!',
  },
  sequenceRank: {
    evenOnlyPrefix: 'Di antara angka genap, ',
    sideSuffix: ': ',
    suffix: ' — ketuk 3 secara berurutan!',
  },
  shapeCountPick: {
    onlyCountSuffix: ' bentuk saja, ',
    sideSuffix: ': ',
    mostPrefix: 'pilih grup dengan jumlah paling ',
    mostSuffix: '!',
  },
  swipeDirection: {
    suffix: ': Geser!',
  },
}
