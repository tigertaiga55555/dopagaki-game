import { afterEach, describe, expect, it, vi } from 'vitest'

// このプロジェクトのvitestはDOM無し環境のため、getApiOrigin()のWeb分岐(window.location.origin)は
// 参照できない。既存のapplePaymentAdapter.test.ts等はネイティブ(iOS)判定側の分岐だけを通る
// テストのためこの問題に当たらないが、rankingClientはWeb/iOS両方から使われるため明示的に固定する。
vi.mock('../config/apiOrigin', () => ({ getApiOrigin: () => 'https://example.test' }))

import { fetchMyRanking, fetchRankingTop, startRankingRun, submitRankingRun } from './rankingClient'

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
