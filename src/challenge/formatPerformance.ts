import type { ChallengeDecidedByDict } from '../i18n/sections/challengeDecidedBy'
import type { ChallengeDecidedBy } from './types'

/**
 * Ver.6 Phase 5.3（Challenge勝敗判定強化）: ChallengePerformance表示用の純粋な整形関数。
 * 複数の画面（ChallengeSentScreen/ChallengeResultScreen/ChallengeHistoryScreen）で
 * 同じ表記ルールを使うための共通化（画面ごとに書式がズレないようにする）。
 */

/**
 * 0.71秒のような秒表記（小数2桁）。nullは「比較可能な正解サンプルが無い」ことを示す—。
 * [i18n再監査ラウンド] unit省略時は既存の日本語表記'秒'のまま(既存呼び出し元・テストの挙動を変えない)。
 */
export function formatReactionSeconds(ms: number | null, unit = '秒'): string {
  if (ms === null) return '—'
  return `${(ms / 1000).toFixed(2)}${unit}`
}

/** 54%のような整数%表記。 */
export function formatAccuracyPercent(accuracy: number): string {
  return `${Math.round(accuracy * 100)}%`
}

/**
 * Ver.6 Phase 5.4（実機QA最終修正）: D1のchallenge_attempts.resultは常に挑戦者視点で
 * 保存されている（DB上の値そのものは書き換えない——ユーザー指示の重要事項）。
 * ホスト（Challenge作成者）が自分の視点で見る場合だけ、表示直前にこの関数で反転する。
 *
 * 挑戦者WIN → ホストLOSE / 挑戦者LOSE → ホストWIN。
 */
export type ChallengeViewerPerspective = 'challenger' | 'host'

/**
 * Ver.6 Phase 8（通常Challengeの勝敗ルール更新）: 'draw'を追加。挑戦者WIN→ホストLOSE、
 * 挑戦者LOSE→ホストWINの反転は従来どおりだが、DRAWはどちらの視点でもDRAWのまま
 * （「ホスト防衛」という意味づけ自体を廃止したため、視点による特別扱いが不要になった）。
 */
export function resultForViewer(
  challengerResult: 'win' | 'lose' | 'draw',
  perspective: ChallengeViewerPerspective,
): 'win' | 'lose' | 'draw' {
  if (challengerResult === 'draw') return 'draw'
  if (perspective === 'challenger') return challengerResult
  return challengerResult === 'win' ? 'lose' : 'win'
}

/**
 * Ver.6 Phase 8: 「通常獲得DOPA%でWIN」「正答率でLOSE」等の理由文。decidedByが示す
 * 比較項目そのものは視点によって変わらない（事実は1つ）が、WIN/LOSEの表記はperspectiveに
 * 応じて反転する。DRAW（exactTie、またはENDLESS Challengeの同STREAK数=streak）は
 * どちらの視点でも同じ「DRAW」表記になる（以前の「ホスト防衛」表現は廃止した）。
 *
 * [i18n再監査ラウンド] 文言はDECIDED_BY_LABEL固定辞書ではなく、呼び出し元から渡される
 * t.challengeDecidedBy（LocaleCode別）から取得する。
 */
export function describeDecidedBy(
  decidedBy: ChallengeDecidedBy,
  challengerResult: 'win' | 'lose' | 'draw',
  perspective: ChallengeViewerPerspective,
  t: ChallengeDecidedByDict,
): string {
  const viewerResult = resultForViewer(challengerResult, perspective)
  if (viewerResult === 'draw') {
    return decidedBy === 'exactTie' ? t.exactTieDrawNote : t.tiedCountDrawNote(t.labels[decidedBy])
  }
  return viewerResult === 'win' ? t.winBy(t.labels[decidedBy]) : t.loseBy(t.labels[decidedBy])
}

/**
 * Challenge専用画面でだけ使う、「通常獲得DOPA%」の意味を示す薄い補足文。
 * 比較表の可読性を優先し、呼び出し側では必ず小さく・薄い色で表示する。
 */
export function getBaseDopaPercentNote(t: ChallengeDecidedByDict): string {
  return t.baseDopaPercentNote
}

/**
 * Ver.6 Phase 6（1対1リアルタイム対戦）: Battle（WIN/LOSE/DRAWの3択）向けの理由文。
 * decidedByの語彙（t.challengeDecidedBy.labels）はChallengeと完全に共有し、Battle専用に
 * 別の名称を作らない。exactTie（全項目完全同値）はChallengeの「ホスト防衛」ではなく
 * 中立な「DRAW」として扱う。
 */
export function describeBattleDecidedBy(decidedBy: ChallengeDecidedBy, outcome: 'win' | 'lose' | 'draw', t: ChallengeDecidedByDict): string {
  if (decidedBy === 'exactTie') return t.battleExactTieNote
  if (outcome === 'draw') return t.battleTiedNote(t.labels[decidedBy])
  return outcome === 'win' ? t.winBy(t.labels[decidedBy]) : t.loseBy(t.labels[decidedBy])
}
