import { PASS_TITLE_DEFS_BY_ID, type PassTitleDef } from './passTitles'
import { TITLE_DEFS_BY_ID } from './titles'
import type { TitleDef } from '../types'

/**
 * [ランキング称号詳細ラウンド] PASS限定称号(レアリティ概念なし)か通常の実績称号
 * (COMMON〜MYTHIC/SECRET)かを判別した上でその定義本体を返す。RankingPlayerProfileModal.tsx
 * がレアリティ表示・詳細モーダルの出し分けに使う。どちらにも無い(未設定・不明なID)場合はnull。
 */
export type ResolvedTitle = { kind: 'pass'; def: PassTitleDef } | { kind: 'achievement'; def: TitleDef }

export function resolveTitleDef(equippedTitleId: string | null): ResolvedTitle | null {
  if (!equippedTitleId) return null
  const passDef = PASS_TITLE_DEFS_BY_ID[equippedTitleId]
  if (passDef) return { kind: 'pass', def: passDef }
  const achievementDef = TITLE_DEFS_BY_ID[equippedTitleId]
  if (achievementDef) return { kind: 'achievement', def: achievementDef }
  return null
}

/**
 * [ランキング×プロフィール連携ラウンド2] RankingScreen.tsxにあったローカル関数を共有化した
 * （RankingPlayerProfileModal.tsxからも同じ解決ロジックが必要になったため）。PASS称号を
 * 優先して探し、見つからなければ通常称号、どちらにも無ければ（未設定・不明なID）null。
 */
export function titleLabelFor(equippedTitleId: string | null): string | null {
  return resolveTitleDef(equippedTitleId)?.def.name ?? null
}
