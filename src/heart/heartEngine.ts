/**
 * iOS化・認証基盤ラウンド（設計書§9）: Heartの自然回復計算を、クライアント専用の
 * utils/heartRepository.ts（localStorage前提）から切り出した、DOM/localStorageに
 * 一切依存しない純粋関数。Cloudflare Worker側（server-authoritative heart残高）と
 * クライアント側（即時UI表示用のローカルキャッシュ）が全く同じ計算式を共有することで、
 * 「サーバーとクライアントで回復タイミングの計算がズレる」という不整合を構造的に防ぐ。
 */
export const HEART_CAP = 5
export const HEART_REGEN_MS = 20 * 60 * 1000
export const HEART_INITIAL_COUNT = 5

export interface HeartState {
  count: number
  lastUpdateAt: number
}

/**
 * 自然回復の清算。所持数がHEART_CAP以上なら何もしない（一時停止中）。HEART_CAP未満の
 * 間だけ、経過時間からHEART_REGEN_MSごとに1回復させ、消費しきれなかった余り時間は
 * `lastUpdateAt`を`ticks * HEART_REGEN_MS`ぶんだけ進めることで保持する。
 */
export function settleHeartState(state: HeartState, now: number): HeartState {
  if (state.count >= HEART_CAP) return state
  const elapsed = now - state.lastUpdateAt
  if (elapsed <= 0) return state
  const ticks = Math.floor(elapsed / HEART_REGEN_MS)
  if (ticks <= 0) return state
  return { count: Math.min(HEART_CAP, state.count + ticks), lastUpdateAt: state.lastUpdateAt + ticks * HEART_REGEN_MS }
}
