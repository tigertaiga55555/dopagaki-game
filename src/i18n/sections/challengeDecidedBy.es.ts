import type { ChallengeDecidedByDict } from './challengeDecidedBy'

export const challengeDecidedByEs: ChallengeDecidedByDict = {
  labels: {
    finalDopaPercent: 'DOPA% final',
    baseDopaPercent: 'DOPA% base',
    accuracy: 'Precisión',
    maxCombo: 'Combo máximo',
    medianCorrectReactionMs: 'Velocidad de reacción',
    exactTie: 'Empate exacto',
    legacyScoreOnly: 'Récord (DOPA%)',
    streak: 'Racha',
  },
  exactTieDrawNote: 'DRAW por empate exacto',
  tiedCountDrawNote: (label) => `DRAW — ${label} empatado`,
  winBy: (label) => `WIN por ${label}`,
  loseBy: (label) => `LOSE por ${label}`,
  battleExactTieNote: 'DRAW — todas las estadísticas empatadas',
  battleTiedNote: (label) => `${label} empatado`,
  baseDopaPercentNote: '* El DOPA% base no incluye las ganancias de bonificación',
  reactionMedianRowLabel: 'Mediana del tiempo de reacción',
}
