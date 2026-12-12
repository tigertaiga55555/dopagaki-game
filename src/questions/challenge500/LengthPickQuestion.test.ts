import { describe, expect, it } from 'vitest'
import { oppositeSlot, type AxisSlot } from '../../engine/inversion/words'
import { LengthPickChallenge500Module } from './LengthPickQuestion'

interface Item {
  id: number
  widthPx: number
  side: 'left' | 'right'
}

type Data = {
  items: Item[]
  targetId: number
  thickIds: number[]
  lengthShownSlot: AxisSlot
  lengthInverted: boolean
  sideShownSlot: AxisSlot | null
  sideInverted: boolean
}

const RUNS = 600

/** data(スロット＋反転フラグ)から独立に「実際に使うべき意味」を再計算する。 */
function deriveEffective(data: Data) {
  const lengthEffectiveSlot = data.lengthInverted ? oppositeSlot(data.lengthShownSlot) : data.lengthShownSlot
  const wantLongest = lengthEffectiveSlot === 'a' // 'a' = longShort軸の「長い」側

  let effectiveSide: 'left' | 'right' | null = null
  if (data.sideShownSlot) {
    const sideEffectiveSlot = data.sideInverted ? oppositeSlot(data.sideShownSlot) : data.sideShownSlot
    effectiveSide = sideEffectiveSlot === 'a' ? 'left' : 'right' // 'a' = leftRight軸の「左」側
  }
  return { wantLongest, effectiveSide }
}

describe('LengthPickQuestion (longShort-axis bar-length inversion template)', () => {
  it('tier1: 5 distinct-width bars (min gap enforced); 0/1 inversion mix; target matches re-derived extremum', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = LengthPickChallenge500Module.generate(1) as Data
      expect(data.items).toHaveLength(5)
      expect(data.sideShownSlot).toBeNull()
      const invertedCount = data.lengthInverted ? 1 : 0
      seenCounts.add(invertedCount)

      const widths = data.items.map((it) => it.widthPx)
      expect(new Set(widths).size).toBe(widths.length)

      const { wantLongest } = deriveEffective(data)
      const expected = wantLongest ? Math.max(...widths) : Math.min(...widths)
      const target = data.items.find((it) => it.id === data.targetId)!
      expect(target.widthPx).toBe(expected)
    }
    expect(seenCounts.has(0)).toBe(true)
    expect(seenCounts.has(1)).toBe(true)
  })

  it('tier2: 3+3 bars per side; 0/1/2 inversion mix; target matches the effective side', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = LengthPickChallenge500Module.generate(2) as Data
      expect(data.items).toHaveLength(6)
      const invertedCount = (data.lengthInverted ? 1 : 0) + (data.sideInverted ? 1 : 0)
      seenCounts.add(invertedCount)

      const { wantLongest, effectiveSide } = deriveEffective(data)
      expect(effectiveSide).not.toBeNull()
      const pool = data.items.filter((it) => it.side === effectiveSide)
      expect(pool).toHaveLength(3)
      const widths = pool.map((it) => it.widthPx)
      expect(new Set(widths).size).toBe(3)
      const expected = wantLongest ? Math.max(...widths) : Math.min(...widths)

      const target = data.items.find((it) => it.id === data.targetId)!
      expect(target.side).toBe(effectiveSide)
      expect(target.widthPx).toBe(expected)
    }
    expect(seenCounts.has(0)).toBe(true)
    expect(seenCounts.has(1)).toBe(true)
    expect(seenCounts.has(2)).toBe(true)
  })

  it('tier3: exactly 2 "thick" bars per side (non-inverted filter), always non-empty after filtering', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = LengthPickChallenge500Module.generate(3) as Data
      expect(data.items).toHaveLength(6)
      const invertedCount = (data.lengthInverted ? 1 : 0) + (data.sideInverted ? 1 : 0)
      seenCounts.add(invertedCount)
      expect(data.thickIds.length).toBe(4) // 2 per side、非反転の通常条件が必ず含まれる

      const { wantLongest, effectiveSide } = deriveEffective(data)
      expect(effectiveSide).not.toBeNull()
      const thickSet = new Set(data.thickIds)
      const pool = data.items.filter((it) => it.side === effectiveSide && thickSet.has(it.id))
      expect(pool).toHaveLength(2)
      const widths = pool.map((it) => it.widthPx)
      const expected = wantLongest ? Math.max(...widths) : Math.min(...widths)

      const target = data.items.find((it) => it.id === data.targetId)!
      expect(thickSet.has(target.id)).toBe(true)
      expect(target.widthPx).toBe(expected)
    }
    expect(seenCounts.has(0)).toBe(true)
    expect(seenCounts.has(1)).toBe(true)
    expect(seenCounts.has(2)).toBe(true)
  })

  it('every generated spec has a target that exists in its own items array', () => {
    for (const tier of [1, 2, 3] as const) {
      for (let i = 0; i < 50; i++) {
        const data = LengthPickChallenge500Module.generate(tier) as Data
        expect(data.items.some((it) => it.id === data.targetId)).toBe(true)
      }
    }
  })
})
