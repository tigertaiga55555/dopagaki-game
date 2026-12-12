import { describe, expect, it } from 'vitest'
import { oppositeSlot, type AxisSlot } from '../../engine/inversion/words'
import { ShapeCountPickChallenge500Module } from './ShapeCountPickQuestion'
import type { ShapeId } from '../../components/ShapeIcon'

interface Group {
  id: number
  side: 'left' | 'right'
  icons: ShapeId[]
  targetCount?: number
}

type Data = {
  groups: Group[]
  targetId: number
  targetShape?: ShapeId
  countShownSlot: AxisSlot
  countInverted: boolean
  sideShownSlot: AxisSlot | null
  sideInverted: boolean
}

const RUNS = 600

/** data(スロット＋反転フラグ)から独立に「実際に使うべき意味」を再計算する。 */
function deriveEffective(data: Data) {
  const countEffectiveSlot = data.countInverted ? oppositeSlot(data.countShownSlot) : data.countShownSlot
  const wantMost = countEffectiveSlot === 'a' // 'a' = manyFew軸の「多い」側

  let effectiveSide: 'left' | 'right' | null = null
  if (data.sideShownSlot) {
    const sideEffectiveSlot = data.sideInverted ? oppositeSlot(data.sideShownSlot) : data.sideShownSlot
    effectiveSide = sideEffectiveSlot === 'a' ? 'left' : 'right' // 'a' = leftRight軸の「左」側
  }
  return { wantMost, effectiveSide }
}

describe('ShapeCountPickQuestion (inversion template, with 0/1/2-inversion mixing, 6-choice layout)', () => {
  it('tier1: 6 distinct-count groups; 0 or 1 inverted segments (never 2); target matches re-derived extremum', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = ShapeCountPickChallenge500Module.generate(1) as Data
      expect(data.groups).toHaveLength(6)
      expect(data.sideShownSlot).toBeNull()
      const invertedCount = data.countInverted ? 1 : 0
      seenCounts.add(invertedCount)

      const counts = data.groups.map((g) => g.icons.length)
      expect(new Set(counts).size).toBe(counts.length) // 個数が重複しない

      const { wantMost } = deriveEffective(data)
      const expected = wantMost ? Math.max(...counts) : Math.min(...counts)
      const target = data.groups.find((g) => g.id === data.targetId)!
      expect(target.icons.length).toBe(expected)
    }
    expect(seenCounts.has(0)).toBe(true)
    expect(seenCounts.has(1)).toBe(true)
  })

  it('tier2: 6 groups (3 per side); 0/1/2 inverted segments all occur; answer matches the effective side', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = ShapeCountPickChallenge500Module.generate(2) as Data
      expect(data.groups).toHaveLength(6)
      const invertedCount = (data.countInverted ? 1 : 0) + (data.sideInverted ? 1 : 0)
      seenCounts.add(invertedCount)

      const { wantMost, effectiveSide } = deriveEffective(data)
      expect(effectiveSide).not.toBeNull()
      const pool = data.groups.filter((g) => g.side === effectiveSide)
      expect(pool).toHaveLength(3)
      const counts = pool.map((g) => g.icons.length)
      expect(new Set(counts).size).toBe(3) // 同率なし
      const expected = wantMost ? Math.max(...counts) : Math.min(...counts)

      const target = data.groups.find((g) => g.id === data.targetId)!
      expect(target.side).toBe(effectiveSide)
      expect(target.icons.length).toBe(expected)
    }
    expect(seenCounts.has(0)).toBe(true)
    expect(seenCounts.has(1)).toBe(true)
    expect(seenCounts.has(2)).toBe(true)
  })

  it('tier3: 6 groups; always has the non-inverted target-shape condition; counts only the designated shape', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = ShapeCountPickChallenge500Module.generate(3) as Data
      expect(data.groups).toHaveLength(6)
      const invertedCount = (data.countInverted ? 1 : 0) + (data.sideInverted ? 1 : 0)
      seenCounts.add(invertedCount)
      expect(data.targetShape).toBeDefined() // 非反転の通常条件（対象図形の指定）が必ず含まれる

      const { wantMost, effectiveSide } = deriveEffective(data)
      expect(effectiveSide).not.toBeNull()
      const pool = data.groups.filter((g) => g.side === effectiveSide)
      expect(pool).toHaveLength(3)
      const counts = pool.map((g) => g.targetCount!)
      expect(new Set(counts).size).toBe(3)
      const expected = wantMost ? Math.max(...counts) : Math.min(...counts)

      const target = data.groups.find((g) => g.id === data.targetId)!
      expect(target.targetCount).toBe(expected)
    }
    expect(seenCounts.has(0)).toBe(true)
    expect(seenCounts.has(1)).toBe(true)
    expect(seenCounts.has(2)).toBe(true)
  })

  it('every generated spec has a target that exists in its own groups array', () => {
    for (const tier of [1, 2, 3] as const) {
      for (let i = 0; i < 50; i++) {
        const data = ShapeCountPickChallenge500Module.generate(tier) as Data
        expect(data.groups.some((g) => g.id === data.targetId)).toBe(true)
      }
    }
  })
})
