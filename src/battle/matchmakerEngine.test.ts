import { describe, expect, it } from 'vitest'
import { createMatchmakerState, dequeue, endBattle, enqueue, findTimedOut, isQueued, pruneStaleInBattle, startBattle, tryMatch } from './matchmakerEngine'
import type { BattleOpponentProfile } from './types'

const PROFILE: BattleOpponentProfile = { nickname: 'テスト太郎', avatar: { kind: 'preset', iconId: 'star' }, equippedTitleId: null, countryCode: null }

describe('matchmakerEngine (Ver.6 Phase 6: 世界対戦マッチング)', () => {
  it('2人未満ではtryMatchがnullを返す', () => {
    let state = createMatchmakerState()
    state = enqueue(state, { playerId: 'a', profile: PROFILE, joinedAt: 0 })
    expect(tryMatch(state)).toBeNull()
  })

  it('2人以上いれば先頭2人がマッチし、両者とも待機列から取り除かれる', () => {
    let state = createMatchmakerState()
    state = enqueue(state, { playerId: 'a', profile: PROFILE, joinedAt: 0 })
    state = enqueue(state, { playerId: 'b', profile: PROFILE, joinedAt: 1 })
    state = enqueue(state, { playerId: 'c', profile: PROFILE, joinedAt: 2 })

    const result = tryMatch(state)
    expect(result).not.toBeNull()
    expect(result!.pair.a.playerId).toBe('a')
    expect(result!.pair.b.playerId).toBe('b')
    expect(result!.state.queue.map((e) => e.playerId)).toEqual(['c'])
  })

  it('同一playerIdを重複して登録しない（再度enqueueすると既存分が置き換わる）', () => {
    let state = createMatchmakerState()
    state = enqueue(state, { playerId: 'a', profile: PROFILE, joinedAt: 0 })
    state = enqueue(state, { playerId: 'a', profile: PROFILE, joinedAt: 100 })
    expect(state.queue.length).toBe(1)
    expect(state.queue[0].joinedAt).toBe(100)
  })

  it('同じplayerが同時に複数試合へ割り当てられない: tryMatchで取り除かれた2人は次のtryMatchの対象に含まれない', () => {
    let state = createMatchmakerState()
    state = enqueue(state, { playerId: 'a', profile: PROFILE, joinedAt: 0 })
    state = enqueue(state, { playerId: 'b', profile: PROFILE, joinedAt: 1 })
    const first = tryMatch(state)!
    expect(isQueued(first.state, 'a')).toBe(false)
    expect(isQueued(first.state, 'b')).toBe(false)
    expect(tryMatch(first.state)).toBeNull()
  })

  it('dequeue: キャンセル/切断時に待機列から外せる', () => {
    let state = createMatchmakerState()
    state = enqueue(state, { playerId: 'a', profile: PROFILE, joinedAt: 0 })
    state = dequeue(state, 'a')
    expect(isQueued(state, 'a')).toBe(false)
  })

  it('findTimedOut: 15秒(timeoutMs)以上待っているentryだけを返す', () => {
    let state = createMatchmakerState()
    state = enqueue(state, { playerId: 'old', profile: PROFILE, joinedAt: 0 })
    state = enqueue(state, { playerId: 'new', profile: PROFILE, joinedAt: 10000 })
    const timedOut = findTimedOut(state, 15000, 15000)
    expect(timedOut.map((e) => e.playerId)).toEqual(['old'])
  })
})

describe('matchmakerEngine（世界対戦リアルタイム参加人数ラウンド: 対戦中集合）', () => {
  it('startBattle: 指定したplayerIdを対戦中として記録する', () => {
    let state = createMatchmakerState()
    state = startBattle(state, ['a', 'b'], 1000)
    expect(Object.keys(state.inBattle).sort()).toEqual(['a', 'b'])
    expect(state.inBattle.a).toBe(1000)
  })

  it('endBattle: 指定したplayerIdを対戦中集合から取り除く（他のplayerIdには影響しない）', () => {
    let state = createMatchmakerState()
    state = startBattle(state, ['a', 'b'], 1000)
    state = endBattle(state, ['a'])
    expect(Object.keys(state.inBattle)).toEqual(['b'])
  })

  it('pruneStaleInBattle: maxAgeMs以内の記録は残り、それより古い記録は取り除かれる', () => {
    let state = createMatchmakerState()
    state = startBattle(state, ['fresh'], 9000)
    state = startBattle(state, ['stale'], 0)
    const result = pruneStaleInBattle(state, 10000, 5000)
    expect(result.playerIds).toEqual(['fresh'])
    expect(result.state.inBattle).toEqual({ fresh: 9000 })
  })

  it('pruneStaleInBattle: 何も古くなければstateはそのまま(キー数が変わらない)', () => {
    let state = createMatchmakerState()
    state = startBattle(state, ['a'], 9000)
    const result = pruneStaleInBattle(state, 10000, 5000)
    expect(Object.keys(result.state.inBattle)).toEqual(Object.keys(state.inBattle))
  })

  it('enqueue/dequeue/tryMatchはinBattleを消さずに保持する(無関係な待機列操作で対戦中の記録を失わない)', () => {
    let state = createMatchmakerState()
    state = startBattle(state, ['already-in-battle'], 500)
    state = enqueue(state, { playerId: 'a', profile: PROFILE, joinedAt: 0 })
    expect(state.inBattle).toEqual({ 'already-in-battle': 500 })
    state = enqueue(state, { playerId: 'b', profile: PROFILE, joinedAt: 1 })
    state = dequeue(state, 'a')
    expect(state.inBattle).toEqual({ 'already-in-battle': 500 })
    state = enqueue(state, { playerId: 'a', profile: PROFILE, joinedAt: 2 })
    const matched = tryMatch(state)!
    expect(matched.state.inBattle).toEqual({ 'already-in-battle': 500 })
  })
})
