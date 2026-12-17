import type { RankingDict } from './ranking'

export const rankingJa: RankingDict = {
  heading: 'RANKING',
  topBadge: (limit) => `TOP ${limit}`,
  myRankSectionTitle: (categoryLabel) => `あなたの順位・${categoryLabel}`,
  localBestFallback: (value, unit) => `端末内の自己ベスト: ${value}${unit}`,
  empty: 'まだ誰も記録していません',
  noTitleSet: '称号未設定',
  nicknameNotSet: '（名前未設定）',
  viewOtherRecords: 'その他の記録を見る',
  categoryLabels: {
    maxDopaPercent: '最高DOPA%',
    endlessBeginner: 'Endless 初級',
    endlessIntermediate: 'Endless 中級',
    endlessAdvanced: 'Endless 上級',
    worldBattleWins: '世界対戦 累計勝利数',
    worldBattleMaxStreak: '世界対戦 最大連勝',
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
    unplayed: '未プレイ',
    outOfRank: 'ランク外',
    ranked: (rank) => `${rank}位`,
  },
}
