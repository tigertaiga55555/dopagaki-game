import type { RankingDict } from './ranking'

export const rankingEn: RankingDict = {
  heading: 'RANKING',
  topBadge: (limit) => `TOP ${limit}`,
  myRankSectionTitle: (categoryLabel) => `Your Rank · ${categoryLabel}`,
  localBestFallback: (value, unit) => `Local best: ${value}${unit}`,
  empty: 'No records yet',
  noTitleSet: 'No title set',
  nicknameNotSet: 'No nickname set',
  viewOtherRecords: 'View other records',
  categoryLabels: {
    maxDopaPercent: 'Best DOPA%',
    endlessBeginner: 'Endless Beginner',
    endlessIntermediate: 'Endless Intermediate',
    endlessAdvanced: 'Endless Advanced',
    worldBattleWins: 'World Battle Total Wins',
    worldBattleMaxStreak: 'World Battle Best Streak',
  },
  categoryUnits: {
    maxDopaPercent: '%',
    endlessBeginner: 'STREAK',
    endlessIntermediate: 'STREAK',
    endlessAdvanced: 'STREAK',
    worldBattleWins: 'wins',
    worldBattleMaxStreak: 'streak',
  },
  rankLabelWords: {
    unplayed: 'Not played',
    outOfRank: 'Unranked',
    ranked: (rank) => `#${rank}`,
  },
}
