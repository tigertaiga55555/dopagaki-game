import type { RankingDict } from './ranking'

export const rankingKo: RankingDict = {
  heading: 'RANKING',
  topBadge: (limit) => `TOP ${limit}`,
  myRankSectionTitle: (categoryLabel) => `내 순위 · ${categoryLabel}`,
  localBestFallback: (value, unit) => `기기 내 자기 최고 기록: ${value}${unit}`,
  empty: '아직 아무도 기록하지 않았습니다',
  noTitleSet: '칭호 미설정',
  nicknameNotSet: '닉네임 미설정',
  viewOtherRecords: '다른 기록 보기',
  categoryLabels: {
    maxDopaPercent: '최고 DOPA%',
    endlessBeginner: 'Endless 초급',
    endlessIntermediate: 'Endless 중급',
    endlessAdvanced: 'Endless 고급',
    worldBattleWins: '월드 배틀 누적 승리 수',
    worldBattleMaxStreak: '월드 배틀 최대 연승',
  },
  categoryUnits: {
    maxDopaPercent: '%',
    endlessBeginner: 'STREAK',
    endlessIntermediate: 'STREAK',
    endlessAdvanced: 'STREAK',
    worldBattleWins: '승',
    worldBattleMaxStreak: '연승',
  },
  rankLabelWords: {
    unplayed: '미플레이',
    outOfRank: '순위 밖',
    ranked: (rank) => `${rank}위`,
  },
}
