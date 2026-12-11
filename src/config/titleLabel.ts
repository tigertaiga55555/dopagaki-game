import { PASS_TITLE_DEFS_BY_ID } from './passTitles'
import { TITLE_DEFS_BY_ID } from './titles'

/**
 * [ランキング×プロフィール連携ラウンド2] RankingScreen.tsxにあったローカル関数を共有化した
 * （RankingPlayerProfileModal.tsxからも同じ解決ロジックが必要になったため）。PASS称号を
 * 優先して探し、見つからなければ通常称号、どちらにも無ければ（未設定・不明なID）null。
 */
export function titleLabelFor(equippedTitleId: string | null): string | null {
  if (!equippedTitleId) return null
  return PASS_TITLE_DEFS_BY_ID[equippedTitleId]?.name ?? TITLE_DEFS_BY_ID[equippedTitleId]?.name ?? null
}
