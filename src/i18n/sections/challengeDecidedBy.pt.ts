import type { ChallengeDecidedByDict } from './challengeDecidedBy'

export const challengeDecidedByPt: ChallengeDecidedByDict = {
  labels: {
    finalDopaPercent: 'DOPA% final',
    baseDopaPercent: 'DOPA% base',
    accuracy: 'Precisão',
    maxCombo: 'Combo máximo',
    medianCorrectReactionMs: 'Velocidade de reação',
    exactTie: 'Empate exato',
    legacyScoreOnly: 'Recorde (DOPA%)',
    streak: 'Sequência',
  },
  exactTieDrawNote: 'DRAW por empate exato',
  tiedCountDrawNote: (label) => `DRAW — ${label} empatado`,
  winBy: (label) => `WIN por ${label}`,
  loseBy: (label) => `LOSE por ${label}`,
  battleExactTieNote: 'DRAW — todas as estatísticas empatadas',
  battleTiedNote: (label) => `${label} empatado`,
  baseDopaPercentNote: '* O DOPA% base exclui os ganhos de bônus',
  reactionMedianRowLabel: 'Mediana do tempo de reação',
}
