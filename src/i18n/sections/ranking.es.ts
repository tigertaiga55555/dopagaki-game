import type { RankingDict } from './ranking'

export const rankingEs: RankingDict = {
  heading: 'RANKING',
  topBadge: (limit) => `TOP ${limit}`,
  myRankSectionTitle: (categoryLabel) => `Tu clasificación · ${categoryLabel}`,
  localBestFallback: (value, unit) => `Mejor marca local: ${value}${unit}`,
  empty: 'Aún no hay registros',
  noTitleSet: 'Sin título',
  nicknameNotSet: 'Sin apodo',
  viewOtherRecords: 'Ver otros registros',
  categoryLabels: {
    maxDopaPercent: 'Mejor DOPA%',
    endlessBeginner: 'Endless Principiante',
    endlessIntermediate: 'Endless Intermedio',
    endlessAdvanced: 'Endless Avanzado',
    worldBattleWins: 'Combate Mundial: victorias totales',
    worldBattleMaxStreak: 'Combate Mundial: mejor racha',
  },
  categoryUnits: {
    maxDopaPercent: '%',
    endlessBeginner: 'STREAK',
    endlessIntermediate: 'STREAK',
    endlessAdvanced: 'STREAK',
    worldBattleWins: 'victorias',
    worldBattleMaxStreak: 'racha',
  },
  rankLabelWords: {
    unplayed: 'Sin jugar',
    outOfRank: 'Fuera de ranking',
    ranked: (rank) => `Puesto ${rank}`,
  },
}
