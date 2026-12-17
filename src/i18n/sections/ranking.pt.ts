import type { RankingDict } from './ranking'

export const rankingPt: RankingDict = {
  heading: 'RANKING',
  topBadge: (limit) => `TOP ${limit}`,
  myRankSectionTitle: (categoryLabel) => `Sua classificação · ${categoryLabel}`,
  localBestFallback: (value, unit) => `Melhor marca local: ${value}${unit}`,
  empty: 'Ainda não há registros',
  noTitleSet: 'Sem título',
  nicknameNotSet: 'Sem apelido',
  viewOtherRecords: 'Ver outros registros',
  categoryLabels: {
    maxDopaPercent: 'Melhor DOPA%',
    endlessBeginner: 'Endless Iniciante',
    endlessIntermediate: 'Endless Intermediário',
    endlessAdvanced: 'Endless Avançado',
    worldBattleWins: 'Batalha Mundial: vitórias totais',
    worldBattleMaxStreak: 'Batalha Mundial: melhor sequência',
  },
  categoryUnits: {
    maxDopaPercent: '%',
    endlessBeginner: 'STREAK',
    endlessIntermediate: 'STREAK',
    endlessAdvanced: 'STREAK',
    worldBattleWins: 'vitórias',
    worldBattleMaxStreak: 'sequência',
  },
  rankLabelWords: {
    unplayed: 'Não jogado',
    outOfRank: 'Fora do ranking',
    ranked: (rank) => `Posição ${rank}`,
  },
}
