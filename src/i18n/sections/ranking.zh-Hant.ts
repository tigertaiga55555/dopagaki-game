import type { RankingDict } from './ranking'

export const rankingZhHant: RankingDict = {
  heading: 'RANKING',
  topBadge: (limit) => `TOP ${limit}`,
  myRankSectionTitle: (categoryLabel) => `你的排名 · ${categoryLabel}`,
  localBestFallback: (value, unit) => `裝置內個人最佳：${value}${unit}`,
  empty: '還沒有人留下記錄',
  noTitleSet: '未設定稱號',
  nicknameNotSet: '未設定暱稱',
  viewOtherRecords: '查看其他記錄',
  categoryLabels: {
    maxDopaPercent: '最高DOPA%',
    endlessBeginner: 'Endless 初級',
    endlessIntermediate: 'Endless 中級',
    endlessAdvanced: 'Endless 高級',
    worldBattleWins: '世界對戰 累計勝場',
    worldBattleMaxStreak: '世界對戰 最大連勝',
  },
  categoryUnits: {
    maxDopaPercent: '%',
    endlessBeginner: 'STREAK',
    endlessIntermediate: 'STREAK',
    endlessAdvanced: 'STREAK',
    worldBattleWins: '勝',
    worldBattleMaxStreak: '連勝',
  },
  rankLabelWords: {
    unplayed: '未遊玩',
    outOfRank: '榜外',
    ranked: (rank) => `第${rank}名`,
  },
}
