import type { RankingDict } from './ranking'

export const rankingId: RankingDict = {
  heading: 'RANKING',
  topBadge: (limit) => `TOP ${limit}`,
  myRankSectionTitle: (categoryLabel) => `Peringkatmu · ${categoryLabel}`,
  localBestFallback: (value, unit) => `Rekor terbaik di perangkat: ${value}${unit}`,
  empty: 'Belum ada yang mencatat rekor',
  noTitleSet: 'Gelar belum diatur',
  nicknameNotSet: 'Nama panggilan belum diatur',
  viewOtherRecords: 'Lihat catatan lainnya',
  categoryLabels: {
    maxDopaPercent: 'DOPA% Terbaik',
    endlessBeginner: 'Endless Pemula',
    endlessIntermediate: 'Endless Menengah',
    endlessAdvanced: 'Endless Mahir',
    worldBattleWins: 'Pertarungan Dunia: total menang',
    worldBattleMaxStreak: 'Pertarungan Dunia: rentetan terbaik',
  },
  categoryUnits: {
    maxDopaPercent: '%',
    endlessBeginner: 'STREAK',
    endlessIntermediate: 'STREAK',
    endlessAdvanced: 'STREAK',
    worldBattleWins: 'menang',
    worldBattleMaxStreak: 'beruntun',
  },
  rankLabelWords: {
    unplayed: 'Belum dimainkan',
    outOfRank: 'Di luar peringkat',
    ranked: (rank) => `Peringkat ${rank}`,
  },
}
