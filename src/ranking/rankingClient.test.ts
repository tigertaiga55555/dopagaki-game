import { afterEach, describe, expect, it, vi } from 'vitest'

// このプロジェクトのvitestはDOM無し環境のため、getApiOrigin()のWeb分岐(window.location.origin)は
// 参照できない。既存のapplePaymentAdapter.test.ts等はネイティブ(iOS)判定側の分岐だけを通る
// テストのためこの問題に当たらないが、rankingClientはWeb/iOS両方から使われるため明示的に固定する。
vi.mock('../config/apiOrigin', () => ({ getApiOrigin: () => 'https://example.test' }))

import { fetchMyRanking, fetchRankingProfile, fetchRankingTop, migrateLegacyRankingBest, startRankingRun, submitRankingRun } from './rankingClient'

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchRankingTop', () => {
  it('成功時はentriesを返す', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, { ok: true, entries: [{ rank: 1, identityKey: 'device:p1', value: 100, nickname: 'a', avatarJson: '{}', equippedTitleId: null, achievedAt: 1 }] })))
    const result = await fetchRankingTop('maxDopaPercent')
    expect(result).toEqual({ ok: true, entries: [{ rank: 1, identityKey: 'device:p1', value: 100, nickname: 'a', avatarJson: '{}', equippedTitleId: null, achievedAt: 1 }] })
  })

  it('通信失敗・HTTPエラー時はok:falseを返す(画面がエラー表示を出せる)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(500, { ok: false })))
    expect(await fetchRankingTop('maxDopaPercent')).toEqual({ ok: false })
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('network') }))
    expect(await fetchRankingTop('maxDopaPercent')).toEqual({ ok: false })
  })
})

describe('fetchMyRanking', () => {
  it('未プレイ(value/rankがnull)もそのまま返す', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, { ok: true, value: null, rank: null })))
    expect(await fetchMyRanking('maxDopaPercent')).toEqual({ ok: true, data: { value: null, rank: null } })
  })
})

describe('fetchRankingProfile', () => {
  it('成功時はプロフィール(称号/PASS所有/全カテゴリ)を返す', async () => {
    const value = {
      nickname: 'テストプレイヤー',
      avatarJson: '{"kind":"preset","iconId":"neon1"}',
      equippedTitleId: 'title-x',
      hasDopaPass: true,
      categories: {
        maxDopaPercent: { value: 250, rank: 1 },
        endlessBeginner: { value: null, rank: null },
        endlessIntermediate: { value: null, rank: null },
        endlessAdvanced: { value: null, rank: null },
        worldBattleWins: { value: 7, rank: 2 },
        worldBattleMaxStreak: { value: 3, rank: 5 },
      },
    }
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, { ok: true, value })))
    expect(await fetchRankingProfile('device:p1')).toEqual(value)
  })

  it('[捏造防止] 通信失敗・HTTPエラー・ok:false・valueが欠けている場合はnullを返す(呼び出し元は既知のスナップショットへフォールバックする)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(500, {})))
    expect(await fetchRankingProfile('device:p1')).toBeNull()

    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, { ok: false })))
    expect(await fetchRankingProfile('device:p1')).toBeNull()

    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, { ok: true })))
    expect(await fetchRankingProfile('device:p1')).toBeNull()

    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    expect(await fetchRankingProfile('device:p1')).toBeNull()
  })
})

describe('startRankingRun / submitRankingRun', () => {
  it('startRankingRunは成功時にtokenを返し、失敗時はnullを返す(画面をブロックしない)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, { ok: true, token: 'tok-1', expiresAtMs: 999 })))
    expect(await startRankingRun('maxDopaPercent')).toBe('tok-1')

    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    expect(await startRankingRun('maxDopaPercent')).toBeNull()
  })

  it('submitRankingRunは例外を投げない(失敗しても画面に影響させない)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    await expect(submitRankingRun('maxDopaPercent', 'tok-1', 100)).resolves.toBeUndefined()
  })
})

describe('migrateLegacyRankingBest', () => {
  it('成功時はhandled:trueとapplied(サーバーの判定結果)を返す', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(200, { ok: true, applied: true, value: 116 })))
    expect(await migrateLegacyRankingBest('maxDopaPercent', 116)).toEqual({ handled: true, applied: true })
  })

  it('[再試行対象外] already_migrated等の業務上の拒否(HTTP 400)もhandled:trueとして扱う(再試行しても結果は変わらないため)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(400, { ok: false, error: 'already_migrated' })))
    expect(await migrateLegacyRankingBest('maxDopaPercent', 116)).toEqual({ handled: true, applied: false })
  })

  it('[再試行対象] 通信失敗・400以外のHTTPエラーはhandled:falseを返す(呼び出し元が次回起動時に再試行する)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(500, {})))
    expect(await migrateLegacyRankingBest('maxDopaPercent', 116)).toEqual({ handled: false })

    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    expect(await migrateLegacyRankingBest('maxDopaPercent', 116)).toEqual({ handled: false })
  })
})
