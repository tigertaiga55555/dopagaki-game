import type { ChallengeDecidedByDict } from './challengeDecidedBy'

export const challengeDecidedByKo: ChallengeDecidedByDict = {
  labels: {
    finalDopaPercent: '최종 DOPA%',
    baseDopaPercent: '기본 획득 DOPA%',
    accuracy: '정답률',
    maxCombo: '최대 콤보',
    medianCorrectReactionMs: '반응 속도',
    exactTie: '완전 동률',
    legacyScoreOnly: '기록(DOPA%)',
    streak: '연속 정답 수',
  },
  exactTieDrawNote: '완전 동률로 DRAW',
  tiedCountDrawNote: (label) => `${label} 동률로 DRAW`,
  winBy: (label) => `${label}(으)로 WIN`,
  loseBy: (label) => `${label}(으)로 LOSE`,
  battleExactTieNote: '전항목 동률로 DRAW',
  battleTiedNote: (label) => `${label} 동일`,
  baseDopaPercentNote: '※기본 획득 DOPA%는 보너스 가산분을 제외한 값입니다',
  reactionMedianRowLabel: '반응 속도 중앙값',
}
