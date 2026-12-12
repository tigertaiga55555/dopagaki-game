import { describe, expect, it } from 'vitest'
import { oppositeSlot, type AxisSlot } from '../../engine/inversion/words'
import { InsideOutsideCountPickChallenge500Module } from './InsideOutsideCountPickQuestion'
import type { ShapeId } from '../../components/ShapeIcon'

interface Group {
  id: number
  zone: 'inside' | 'outside'
  icons: ShapeId[]
  targetCount?: number
}

type Data = {
  groups: Group[]
  targetId: number
  targetShape?: ShapeId
  countShownSlot: AxisSlot
  countInverted: boolean
  zoneShownSlot: AxisSlot | null
  zoneInverted: boolean
}

const RUNS = 600

/** data(スロット＋反転フラグ)から独立に「実際に使うべき意味」を再計算する。 */
function deriveEffective(data: Data) {
  const countEffectiveSlot = data.countInverted ? oppositeSlot(data.countShownSlot) : data.countShownSlot
  const wantMost = countEffectiveSlot === 'a' // 'a' = manyFew軸の「多い」側

  let effectiveZone: 'inside' | 'outside' | null = null
  if (data.zoneShownSlot) {
    const zoneEffectiveSlot = data.zoneInverted ? oppositeSlot(data.zoneShownSlot) : data.zoneShownSlot
    effectiveZone = zoneEffectiveSlot === 'a' ? 'inside' : 'outside' // 'a' = insideOutside軸の「内側」側
  }
  return { wantMost, effectiveZone }
}

describe('InsideOutsideCountPickQuestion (insideOutside-axis inversion template)', () => {
  it('tier1: 4 distinct-count groups, all inside zone; 0/1 inversion mix; target matches re-derived extremum', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = InsideOutsideCountPickChallenge500Module.generate(1) as Data
      expect(data.groups).toHaveLength(4)
      expect(data.groups.every((g) => g.zone === 'inside')).toBe(true)
      expect(data.zoneShownSlot).toBeNull()
      const invertedCount = data.countInverted ? 1 : 0
      seenCounts.add(invertedCount)

      const counts = data.groups.map((g) => g.icons.length)
      expect(new Set(counts).size).toBe(counts.length)

      const { wantMost } = deriveEffective(data)
      const expected = wantMost ? Math.max(...counts) : Math.min(...counts)
      const target = data.groups.find((g) => g.id === data.targetId)!
      expect(target.icons.length).toBe(expected)
    }
    expect(seenCounts.has(0)).toBe(true)
    expect(seenCounts.has(1)).toBe(true)
  })

  it('tier2: 6 groups (3 inside, 3 outside); 0/1/2 inversion mix; target matches the effective zone', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = InsideOutsideCountPickChallenge500Module.generate(2) as Data
      expect(data.groups).toHaveLength(6)
      const invertedCount = (data.countInverted ? 1 : 0) + (data.zoneInverted ? 1 : 0)
      seenCounts.add(invertedCount)

      const { wantMost, effectiveZone } = deriveEffective(data)
      expect(effectiveZone).not.toBeNull()
      const pool = data.groups.filter((g) => g.zone === effectiveZone)
      expect(pool).toHaveLength(3)
      const counts = pool.map((g) => g.icons.length)
      expect(new Set(counts).size).toBe(3)
      const expected = wantMost ? Math.max(...counts) : Math.min(...counts)

      const target = data.groups.find((g) => g.id === data.targetId)!
      expect(target.zone).toBe(effectiveZone)
      expect(target.icons.length).toBe(expected)
    }
    expect(seenCounts.has(0)).toBe(true)
    expect(seenCounts.has(1)).toBe(true)
    expect(seenCounts.has(2)).toBe(true)
  })

  it('tier3: always has the non-inverted target-shape counting condition', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = InsideOutsideCountPickChallenge500Module.generate(3) as Data
      expect(data.groups).toHaveLength(6)
      const invertedCount = (data.countInverted ? 1 : 0) + (data.zoneInverted ? 1 : 0)
      seenCounts.add(invertedCount)
      expect(data.targetShape).toBeDefined() // 非反転の通常条件（対象図形の指定）が必ず含まれる

      const { wantMost, effectiveZone } = deriveEffective(data)
      expect(effectiveZone).not.toBeNull()
      const pool = data.groups.filter((g) => g.zone === effectiveZone)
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
        const data = InsideOutsideCountPickChallenge500Module.generate(tier) as Data
        expect(data.groups.some((g) => g.id === data.targetId)).toBe(true)
      }
    }
  })
})
