import { describe, expect, it } from 'vitest'
import { oppositeSlot, type AxisSlot } from '../../engine/inversion/words'
import { SecondRankPickChallenge500Module } from './SecondRankPickQuestion'

interface Item {
  id: number
  value: number
  side: 'left' | 'right'
}

type Data = {
  items: Item[]
  targetId: number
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
  const wantSecondLargest = sizeEffectiveSlot === 'a' // 'a' = bigSmall軸の「大きい」側

  let effectiveSide: 'left' | 'right' | null = null
  if (data.sideShownSlot) {
    const sideEffectiveSlot = data.sideInverted ? oppositeSlot(data.sideShownSlot) : data.sideShownSlot
    effectiveSide = sideEffectiveSlot === 'a' ? 'left' : 'right' // 'a' = leftRight軸の「左」側
  }
  return { wantSecondLargest, effectiveSide }
}

function secondRankOf(values: number[], wantSecondLargest: boolean): number {
  const sorted = [...values].sort((a, b) => (wantSecondLargest ? b - a : a - b))
  return sorted[1]
}

describe('SecondRankPickQuestion (2nd-rank inversion template, FINAL-derived)', () => {
  it('tier1: 5 distinct values; 0/1 inversion mix; target is always the re-derived 2nd rank', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = SecondRankPickChallenge500Module.generate(1) as Data
      expect(data.items).toHaveLength(5)
      expect(data.sideShownSlot).toBeNull()
      const invertedCount = data.sizeInverted ? 1 : 0
      seenCounts.add(invertedCount)

      const values = data.items.map((it) => it.value)
      expect(new Set(values).size).toBe(5)

      const { wantSecondLargest } = deriveEffective(data)
      const expected = secondRankOf(values, wantSecondLargest)
      const target = data.items.find((it) => it.id === data.targetId)!
      expect(target.value).toBe(expected)
    }
    expect(seenCounts.has(0)).toBe(true)
    expect(seenCounts.has(1)).toBe(true)
  })

  it('tier2: 4+4 per side; 0/1/2 inversion mix; target matches the effective side', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = SecondRankPickChallenge500Module.generate(2) as Data
      expect(data.items).toHaveLength(8)
      const invertedCount = (data.sizeInverted ? 1 : 0) + (data.sideInverted ? 1 : 0)
      seenCounts.add(invertedCount)

      const { wantSecondLargest, effectiveSide } = deriveEffective(data)
      expect(effectiveSide).not.toBeNull()
      const pool = data.items.filter((it) => it.side === effectiveSide)
      expect(pool).toHaveLength(4)
      const values = pool.map((it) => it.value)
      expect(new Set(values).size).toBe(4)
      const expected = secondRankOf(values, wantSecondLargest)

      const target = data.items.find((it) => it.id === data.targetId)!
      expect(target.side).toBe(effectiveSide)
      expect(target.value).toBe(expected)
    }
    expect(seenCounts.has(0)).toBe(true)
    expect(seenCounts.has(1)).toBe(true)
    expect(seenCounts.has(2)).toBe(true)
  })

  it('tier3: each side guarantees 4 evens + 2 odds; 2nd rank among evens always well-defined', () => {
    const seenCounts = new Set<number>()
    for (let i = 0; i < RUNS; i++) {
      const data = SecondRankPickChallenge500Module.generate(3) as Data
      expect(data.items).toHaveLength(12)
      const invertedCount = (data.sizeInverted ? 1 : 0) + (data.sideInverted ? 1 : 0)
      seenCounts.add(invertedCount)
      expect(data.hasEvenOnlyCondition).toBe(true)

      const { wantSecondLargest, effectiveSide } = deriveEffective(data)
      expect(effectiveSide).not.toBeNull()
      const pool = data.items.filter((it) => it.side === effectiveSide && it.value % 2 === 0)
      expect(pool).toHaveLength(4)
      const values = pool.map((it) => it.value)
      const expected = secondRankOf(values, wantSecondLargest)

      const target = data.items.find((it) => it.id === data.targetId)!
      expect(target.value % 2).toBe(0)
      expect(target.value).toBe(expected)
    }
    expect(seenCounts.has(0)).toBe(true)
    expect(seenCounts.has(1)).toBe(true)
    expect(seenCounts.has(2)).toBe(true)
  })

  it('every generated spec has a target that exists in its own items array', () => {
    for (const tier of [1, 2, 3] as const) {
      for (let i = 0; i < 50; i++) {
        const data = SecondRankPickChallenge500Module.generate(tier) as Data
        expect(data.items.some((it) => it.id === data.targetId)).toBe(true)
      }
    }
  })
})
