import type { ChallengeDecidedByDict } from './challengeDecidedBy'

export const challengeDecidedByEn: ChallengeDecidedByDict = {
  labels: {
    finalDopaPercent: 'Final DOPA%',
    baseDopaPercent: 'Base DOPA%',
    accuracy: 'Accuracy',
    maxCombo: 'Max Combo',
    medianCorrectReactionMs: 'Reaction speed',
    exactTie: 'Exact tie',
    legacyScoreOnly: 'Record (DOPA%)',
    streak: 'Streak',
  },
  exactTieDrawNote: 'DRAW due to exact tie',
  tiedCountDrawNote: (label) => `DRAW — ${label} tied`,
  winBy: (label) => `WIN by ${label}`,
  loseBy: (label) => `LOSE by ${label}`,
  battleExactTieNote: 'DRAW — all stats tied',
  battleTiedNote: (label) => `${label} tied`,
  baseDopaPercentNote: '* Base DOPA% excludes bonus gains',
  reactionMedianRowLabel: 'Median reaction time',
}
