import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buildLegacyMigrationCandidates } from './legacyRankingMigration'
import type { PlayerStats } from '../types'

function installFakeLocalStorage(): void {
  const store = new Map<string, string>()
  globalThis.localStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value))
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => store.clear(),
    key: (index: number) => [...store.keys()][index] ?? null,
    get length() {
      return store.size
    },
  }
}

function stats(overrides: Partial<PlayerStats> = {}): PlayerStats {
  return { maxDopaPercent: 0, endlessBeginnerBest: 0, endlessIntermediateBest: 0, endlessAdvancedBest: 0, achievementCount: 0, ...overrides }
}

describe('buildLegacyMigrationCandidates', () => {
  it('ソロ系4カテゴリのうち、値が0より大きいものだけを移行対象にする', () => {
    const candidates = buildLegacyMigrationCandidates(stats({ maxDopaPercent: 116, endlessBeginnerBest: 78, endlessIntermediateBest: 0, endlessAdvancedBest: 0 }))
    expect(candidates).toEqual([
      { category: 'maxDopaPercent', value: 116 },
      { category: 'endlessBeginner', value: 78 },
    ])
  })

  it('全カテゴリ未プレイ(全て0)なら候補は空配列', () => {
    expect(buildLegacyMigrationCandidates(stats())).toEqual([])
  })

  it('世界対戦2カテゴリ(worldBattleWins/worldBattleMaxStreak)は候補に含まれない(既にplayer_battle_statsで反映済みのため対象外)', () => {
    const candidates = buildLegacyMigrationCandidates(stats({ maxDopaPercent: 10, worldBattleWins: 99, worldBattleMaxStreak: 99 }))
    expect(candidates).toEqual([{ category: 'maxDopaPercent', value: 10 }])
  })
})

const migrateLegacyRankingBestMock = vi.fn()
vi.mock('./rankingClient', () => ({ migrateLegacyRankingBest: (...args: unknown[]) => migrateLegacyRankingBestMock(...args) }))

const getPlayerStatsMock = vi.fn()
vi.mock('../utils/playerStatsRepository', () => ({ localPlayerStatsRepository: { getPlayerStats: () => getPlayerStatsMock() } }))

describe('migrateLegacyRankingBestsOnce', () => {
  beforeEach(() => {
    installFakeLocalStorage()
    migrateLegacyRankingBestMock.mockReset()
    getPlayerStatsMock.mockReset()
  })

  it('候補カテゴリ全てを送信し、全て成功(handled:true)なら試行済みフラグを立て、再度呼んでも送信しない', async () => {
    getPlayerStatsMock.mockReturnValue(stats({ maxDopaPercent: 116, endlessBeginnerBest: 78 }))
    migrateLegacyRankingBestMock.mockResolvedValue({ handled: true, applied: true })
    const { migrateLegacyRankingBestsOnce } = await import('./legacyRankingMigration')

    await migrateLegacyRankingBestsOnce()
    expect(migrateLegacyRankingBestMock).toHaveBeenCalledTimes(2)
    expect(migrateLegacyRankingBestMock).toHaveBeenCalledWith('maxDopaPercent', 116)
    expect(migrateLegacyRankingBestMock).toHaveBeenCalledWith('endlessBeginner', 78)

    await migrateLegacyRankingBestsOnce()
    // 試行済みフラグにより2回目は一切呼ばれない。
    expect(migrateLegacyRankingBestMock).toHaveBeenCalledTimes(2)
  })

  it('候補が0件(全て未プレイ)でも試行済みフラグを立てる(次回起動時の無駄なgetPlayerStats呼び出しを避ける)', async () => {
    getPlayerStatsMock.mockReturnValue(stats())
    const { migrateLegacyRankingBestsOnce } = await import('./legacyRankingMigration')

    await migrateLegacyRankingBestsOnce()
    expect(migrateLegacyRankingBestMock).not.toHaveBeenCalled()

    await migrateLegacyRankingBestsOnce()
    expect(getPlayerStatsMock).toHaveBeenCalledTimes(1)
  })

  it('[再試行方針] 1つでも通信失敗(handled:false)があれば試行済みフラグを立てず、次回起動時に全カテゴリを再送する', async () => {
    getPlayerStatsMock.mockReturnValue(stats({ maxDopaPercent: 116, endlessBeginnerBest: 78 }))
    migrateLegacyRankingBestMock.mockResolvedValueOnce({ handled: true, applied: true }).mockResolvedValueOnce({ handled: false })
    const { migrateLegacyRankingBestsOnce } = await import('./legacyRankingMigration')

    await migrateLegacyRankingBestsOnce()
    expect(migrateLegacyRankingBestMock).toHaveBeenCalledTimes(2)

    migrateLegacyRankingBestMock.mockResolvedValue({ handled: true, applied: false })
    await migrateLegacyRankingBestsOnce()
    // フラグが立っていないため、2回目も全カテゴリ(2件)を再送する。
    expect(migrateLegacyRankingBestMock).toHaveBeenCalledTimes(4)
  })
})
