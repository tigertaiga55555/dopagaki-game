import { describe, expect, it } from 'vitest'
import { oppositeSlot, type AxisSlot } from '../../engine/inversion/words'
import { SequenceRankChallenge500Module } from './SequenceRankQuestion'

interface Item {
  id: number
  value: number
  side: 'left' | 'right'
}

type Data = {
  items: Item[]
  order: number[]
  hasEvenOnlyCondition: boolean
  sizeShownSlot: AxisSlot
  sizeInverted: boolean
  sideShownSlot: AxisSlot | null
  sideInverted: boolean
}

const RUNS = 600

/** data(スロット＋反転フラグ)から独立に「実際に使うべき意味」を再計算する。 */
function deriveEffective(data: Data) {
  const sizeEffectiveSlot = data.sizeInverted ? oppositeSlot(data.sizeShownSlot) : data.sizeShownSlot
  const wantDescending = sizeEffectiveSlot === 'a' // 'a' = bigSmall軸の「大きい」側

  let effectiveSide: 'left' | 'right' | null = null
  if (data.sideShownSlot) {
    const sideEffectiveSlot = data.sideInverted ? oppositeSlot(data.sideShownSlot) : data.sideShownSlot
    effectiveSide = sideEffectiveSlot === 'a' ? 'left' : 'right' // 'a' = leftRight軸の「左」側
  }
  return { wantDescending, effectiveSide }
}

function expectedOrder(values: Item[], wantDescending: boolean): number[] {
  return [...values].sort((a, b) => (wantDescending ? b.value - a.value : a.value - b.value)).slice(0, 3).map((it) => it.id)
}

describe('SequenceRankQuestion (FINAL-derived ordered top-3 tap, inversion template)', () => {
  it('tier1: 6 distinct values; 0/1 inversion mix; order matches the re-derived top/bottom-3', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = SequenceRankChallenge500Module.generate(1) as Data
      expect(data.items).toHaveLength(6)
      expect(data.sideShownSlot).toBeNull()
      const invertedCount = data.sizeInverted ? 1 : 0
      seenCounts.add(invertedCount)

      const values = data.items.map((it) => it.value)
      expect(new Set(values).size).toBe(6)

      const { wantDescending } = deriveEffective(data)
      expect(data.order).toEqual(expectedOrder(data.items, wantDescending))
      expect(data.order).toHaveLength(3)
      expect(new Set(data.order).size).toBe(3)
    }
    expect(seenCounts.has(0)).toBe(true)
    expect(seenCounts.has(1)).toBe(true)
  })

  it('tier2: 6+6 per side; 0/1/2 inversion mix; order computed within the effective side only', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = SequenceRankChallenge500Module.generate(2) as Data
      expect(data.items).toHaveLength(12)
      const invertedCount = (data.sizeInverted ? 1 : 0) + (data.sideInverted ? 1 : 0)
      seenCounts.add(invertedCount)

      const { wantDescending, effectiveSide } = deriveEffective(data)
      expect(effectiveSide).not.toBeNull()
      const pool = data.items.filter((it) => it.side === effectiveSide)
      expect(pool).toHaveLength(6)
      expect(data.order).toEqual(expectedOrder(pool, wantDescending))
      for (const id of data.order) {
        expect(data.items.find((it) => it.id === id)!.side).toBe(effectiveSide)
      }
    }
    expect(seenCounts.has(0)).toBe(true)
    expect(seenCounts.has(1)).toBe(true)
    expect(seenCounts.has(2)).toBe(true)
  })

  it('tier3: always has the non-inverted parity condition; order computed within effective side + evens only', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = SequenceRankChallenge500Module.generate(3) as Data
      expect(data.items).toHaveLength(12)
      const invertedCount = (data.sizeInverted ? 1 : 0) + (data.sideInverted ? 1 : 0)
      seenCounts.add(invertedCount)
      expect(data.hasEvenOnlyCondition).toBe(true)

      const { wantDescending, effectiveSide } = deriveEffective(data)
      expect(effectiveSide).not.toBeNull()
      const pool = data.items.filter((it) => it.side === effectiveSide && it.value % 2 === 0)
      expect(pool.length).toBeGreaterThanOrEqual(3)
      expect(data.order).toEqual(expectedOrder(pool, wantDescending))
      for (const id of data.order) {
        const item = data.items.find((it) => it.id === id)!
        expect(item.value % 2).toBe(0)
      }
    }
    expect(seenCounts.has(0)).toBe(true)
    expect(seenCounts.has(1)).toBe(true)
    expect(seenCounts.has(2)).toBe(true)
  })

  it('every generated spec has an order of 3 ids that all exist in its own items array', () => {
    for (const tier of [1, 2, 3] as const) {
      for (let i = 0; i < 50; i++) {
        const data = SequenceRankChallenge500Module.generate(tier) as Data
        expect(data.order).toHaveLength(3)
        for (const id of data.order) {
          expect(data.items.some((it) => it.id === id)).toBe(true)
        }
      }
    }
  })
})
