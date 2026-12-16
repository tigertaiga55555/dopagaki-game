import type { ChallengeDecidedBy } from '../../challenge/types'

/** [i18n再監査ラウンド] challenge/formatPerformance.tsの決着理由文言(Challenge/Battle共通)。 */
export interface ChallengeDecidedByDict {
  labels: Record<ChallengeDecidedBy, string>
  exactTieDrawNote: string
  tiedCountDrawNote: (label: string) => string
  winBy: (label: string) => string
  loseBy: (label: string) => string
  battleExactTieNote: string
  battleTiedNote: (label: string) => string
  baseDopaPercentNote: string
  reactionMedianRowLabel: string
}
