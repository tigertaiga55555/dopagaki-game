import type { ChallengeDecidedByDict } from './challengeDecidedBy'

export const challengeDecidedById: ChallengeDecidedByDict = {
  labels: {
    finalDopaPercent: 'DOPA% akhir',
    baseDopaPercent: 'DOPA% dasar',
    accuracy: 'Akurasi',
    maxCombo: 'Combo maksimum',
    medianCorrectReactionMs: 'Kecepatan reaksi',
    exactTie: 'Seri persis',
    legacyScoreOnly: 'Rekor (DOPA%)',
    streak: 'Beruntun',
  },
  exactTieDrawNote: 'DRAW karena seri persis',
  tiedCountDrawNote: (label) => `DRAW — ${label} seri`,
  winBy: (label) => `WIN berdasarkan ${label}`,
  loseBy: (label) => `LOSE berdasarkan ${label}`,
  battleExactTieNote: 'DRAW — semua statistik seri',
  battleTiedNote: (label) => `${label} seri`,
  baseDopaPercentNote: '* DOPA% dasar tidak termasuk bonus tambahan',
  reactionMedianRowLabel: 'Median kecepatan reaksi',
}
