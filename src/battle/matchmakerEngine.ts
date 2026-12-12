import type { BattleOpponentProfile } from './types'

/**
 * Ver.6 Phase 6（1対1リアルタイム対戦）: Matchmaker Durable Objectの待機列を管理する
 * 純粋関数群。DurableObjectState・WebSocket等のランタイムAPIに一切依存しないため、
 * vitestで実際のCloudflareランタイムなしに直接テストできる（既存のchallenge500Engine.ts
 * 等と同じ「pure engine + 薄いDOラッパー」方針）。
 *
 * レーティングは使わず単純な先着順（ユーザー指示）。CPU・偽プレイヤーは一切混ぜない。
 */
export interface QueueEntry {
  playerId: string
  profile: BattleOpponentProfile
  joinedAt: number
}

/**
 * [世界対戦リアルタイム参加人数ラウンド] 対戦中（マッチ成立済み〜試合終了前）のplayerIdの
 * 集合。playerId -> マッチ成立時刻(ms)。試合終了時（worker/durableObjects/battleRoom.ts
 * finish()、mode==='world'のみ）にBattleRoomから通知が届いて取り除かれるのが正規の経路だが、
 * クライアントが試合開始直後に一切接続せずそのままDOが評価されなくなる等、通知が永遠に
 * 届かない可能性もゼロではない（アプリ強制終了・OSによるプロセス停止等）。そのため
 * countFreshInBattleは時刻でフィルタし、古いまま残った記録を表示上だけ除外する
 * （この関数自体はstateを書き換えない——実際のstorageからの削除はDO側がprune時に行う）。
 */
export interface MatchmakerState {
  queue: QueueEntry[]
  inBattle: Record<string, number>
}

export function createMatchmakerState(): MatchmakerState {
  return { queue: [], inBattle: {} }
}

/** マッチ成立した2人を対戦中として記録する（createMatch直後に呼ぶ）。 */
export function startBattle(state: MatchmakerState, playerIds: string[], nowMs: number): MatchmakerState {
  const inBattle = { ...state.inBattle }
  for (const id of playerIds) inBattle[id] = nowMs
  return { ...state, inBattle }
}

/** 試合終了時に対戦中集合から取り除く（BattleRoom.finish()からの通知）。 */
export function endBattle(state: MatchmakerState, playerIds: string[]): MatchmakerState {
  const inBattle = { ...state.inBattle }
  for (const id of playerIds) delete inBattle[id]
  return { ...state, inBattle }
}

/**
 * maxAgeMsより古い記録（終了通知が永遠に届かなかった残骸）を取り除いた新しいstateと、
 * 残った（=新鮮な）対戦中人数を同時に返す。呼び出し側はこの新しいstateを保存することで、
 * storageが肥大化し続けることを防げる。
 */
export function pruneStaleInBattle(state: MatchmakerState, nowMs: number, maxAgeMs: number): { state: MatchmakerState; playerIds: string[] } {
  const fresh: Record<string, number> = {}
  for (const [id, startedAt] of Object.entries(state.inBattle)) {
    if (nowMs - startedAt < maxAgeMs) fresh[id] = startedAt
  }
  return { state: { ...state, inBattle: fresh }, playerIds: Object.keys(fresh) }
}

/** 同一playerIdが既に待機中なら、新しいentry（joinedAt更新）で置き換える（重複登録を防ぐ）。 */
export function enqueue(state: MatchmakerState, entry: QueueEntry): MatchmakerState {
  const filtered = state.queue.filter((e) => e.playerId !== entry.playerId)
  return { ...state, queue: [...filtered, entry] }
}

export function dequeue(state: MatchmakerState, playerId: string): MatchmakerState {
  return { ...state, queue: state.queue.filter((e) => e.playerId !== playerId) }
}

export function isQueued(state: MatchmakerState, playerId: string): boolean {
  return state.queue.some((e) => e.playerId === playerId)
}

export interface MatchPair {
  a: QueueEntry
  b: QueueEntry
}

export interface TryMatchResult {
  pair: MatchPair
  state: MatchmakerState
}

/**
 * 先頭2人を組ませ、両者を待機列から同時に取り除く（1回の同期関数呼び出しで完結するため、
 * 同じplayerが同時に複数試合へ割り当てられる余地が無い）。2人未満ならnull。
 */
export function tryMatch(state: MatchmakerState): TryMatchResult | null {
  if (state.queue.length < 2) return null
  const [a, b, ...rest] = state.queue
  return { pair: { a, b }, state: { ...state, queue: rest } }
}

/** 15秒以上待っているentryを抽出する（timeout通知の対象）。 */
export function findTimedOut(state: MatchmakerState, nowMs: number, timeoutMs: number): QueueEntry[] {
  return state.queue.filter((e) => nowMs - e.joinedAt >= timeoutMs)
}
