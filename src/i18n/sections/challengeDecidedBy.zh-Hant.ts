import type { ChallengeDecidedByDict } from './challengeDecidedBy'

export const challengeDecidedByZhHant: ChallengeDecidedByDict = {
  labels: {
    finalDopaPercent: '最終DOPA%',
    baseDopaPercent: '基礎獲得DOPA%',
    accuracy: '正確率',
    maxCombo: '最大連擊',
    medianCorrectReactionMs: '反應速度',
    exactTie: '完全同值',
    legacyScoreOnly: '記錄(DOPA%)',
    streak: '連續答對數',
  },
  exactTieDrawNote: '因完全同值而DRAW',
  tiedCountDrawNote: (label) => `因${label}相同而DRAW`,
  winBy: (label) => `憑${label}WIN`,
  loseBy: (label) => `因${label}LOSE`,
  battleExactTieNote: '因全部數值相同而DRAW',
  battleTiedNote: (label) => `${label}相同`,
  baseDopaPercentNote: '※基礎獲得DOPA%不含獎勵加成部分',
  reactionMedianRowLabel: '反應速度中位數',
}
