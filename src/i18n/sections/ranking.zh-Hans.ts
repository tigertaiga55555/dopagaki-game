import type { RankingDict } from './ranking'

export const rankingZhHans: RankingDict = {
  heading: 'RANKING',
  topBadge: (limit) => `TOP ${limit}`,
  myRankSectionTitle: (categoryLabel) => `你的排名 · ${categoryLabel}`,
  localBestFallback: (value, unit) => `设备内个人最佳：${value}${unit}`,
  empty: '还没有人留下记录',
  noTitleSet: '未设置称号',
  nicknameNotSet: '未设置昵称',
  viewOtherRecords: '查看其他记录',
  categoryLabels: {
    maxDopaPercent: '最高DOPA%',
    endlessBeginner: 'Endless 初级',
    endlessIntermediate: 'Endless 中级',
    endlessAdvanced: 'Endless 高级',
    worldBattleWins: '世界对战 累计胜场',
    worldBattleMaxStreak: '世界对战 最大连胜',
  },
  categoryUnits: {
    maxDopaPercent: '%',
    endlessBeginner: 'STREAK',
    endlessIntermediate: 'STREAK',
    endlessAdvanced: 'STREAK',
    worldBattleWins: '胜',
    worldBattleMaxStreak: '连胜',
  },
  rankLabelWords: {
    unplayed: '未游玩',
    outOfRank: '榜外',
    ranked: (rank) => `第${rank}名`,
  },
}
