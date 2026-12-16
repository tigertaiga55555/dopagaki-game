import type { ChallengeDecidedByDict } from './challengeDecidedBy'

export const challengeDecidedByJa: ChallengeDecidedByDict = {
  labels: {
    finalDopaPercent: '最終DOPA%',
    baseDopaPercent: '通常獲得DOPA%',
    accuracy: '正答率',
    maxCombo: '最大COMBO',
    medianCorrectReactionMs: '反応速度',
    exactTie: '完全同値',
    legacyScoreOnly: '記録(DOPA%)',
    streak: '連続正解数',
  },
  exactTieDrawNote: '完全同値のためDRAW',
  tiedCountDrawNote: (label) => `${label}が同数のためDRAW`,
  winBy: (label) => `${label}でWIN`,
  loseBy: (label) => `${label}でLOSE`,
  battleExactTieNote: '全項目同値のためDRAW',
  battleTiedNote: (label) => `${label}は同値`,
  baseDopaPercentNote: '※通常獲得DOPA%は、ボーナス加算分を除いた値です',
  reactionMedianRowLabel: '反応速度中央値',
}
