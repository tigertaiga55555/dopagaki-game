import type { ChallengeDecidedByDict } from './challengeDecidedBy'

export const challengeDecidedByZhHans: ChallengeDecidedByDict = {
  labels: {
    finalDopaPercent: '最终DOPA%',
    baseDopaPercent: '基础获得DOPA%',
    accuracy: '正确率',
    maxCombo: '最大连击',
    medianCorrectReactionMs: '反应速度',
    exactTie: '完全同值',
    legacyScoreOnly: '记录(DOPA%)',
    streak: '连续答对数',
  },
  exactTieDrawNote: '因完全同值而DRAW',
  tiedCountDrawNote: (label) => `因${label}相同而DRAW`,
  winBy: (label) => `凭${label}WIN`,
  loseBy: (label) => `因${label}LOSE`,
  battleExactTieNote: '因全部数值相同而DRAW',
  battleTiedNote: (label) => `${label}相同`,
  baseDopaPercentNote: '※基础获得DOPA%不含奖励加成部分',
  reactionMedianRowLabel: '反应速度中位数',
}
