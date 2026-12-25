import { describe, expect, it } from 'vitest'
import { oppositeSlot, type AxisSlot } from '../../engine/inversion/words'
import { ExcludePickChallenge500Module } from './ExcludePickQuestion'
import type { ShapeId } from '../../components/ShapeIcon'

interface Item {
  id: number
  shape: ShapeId
  isOdd: boolean
}

type Data = { items: Item[]; correctIds: number[]; sameShownSlot: AxisSlot; sameInverted: boolean }

const RUNS = 600

/** data(スロット＋反転フラグ)から独立に「実際に使うべき意味」を再計算する。 */
function deriveWantSame(data: Data) {
  const effectiveSlot = data.sameInverted ? oppositeSlot(data.sameShownSlot) : data.sameShownSlot
  return effectiveSlot === 'a' // 'a' = sameDifferent軸の「同じ」側（INVERSION_PAIRS_*参照）
}

describe('ExcludePickQuestion (sameDifferent-axis multi-tap exclude template)', () => {
  it('tier1: 4 main + 1 odd (5 items); correctIds always matches either all-main or the-odd-one', () => {
    const seenInverted = new Set<boolean>()
    for (let i = 0; i < RUNS; i++) {
      const data = ExcludePickChallenge500Module.generate(1) as Data
      expect(data.items).toHaveLength(5)
      seenInverted.add(data.sameInverted)

      const wantSame = deriveWantSame(data)
      const mainIds = data.items.filter((it) => !it.isOdd).map((it) => it.id)
      const oddIds = data.items.filter((it) => it.isOdd).map((it) => it.id)
      expect(mainIds).toHaveLength(4)
      expect(oddIds).toHaveLength(1)

      const expected = wantSame ? mainIds : oddIds
      expect(new Set(data.correctIds)).toEqual(new Set(expected))
    }
    expect(seenInverted.has(true)).toBe(true)
    expect(seenInverted.has(false)).toBe(true)
  })

  it('tier2/tier3: 5 main + 1 odd (6 items); correctIds always matches either all-main or the-odd-one', () => {
    for (const tier of [2, 3] as const) {
      for (let i = 0; i < RUNS; i++) {
        const data = ExcludePickChallenge500Module.generate(tier) as Data
        expect(data.items).toHaveLength(6)

        const wantSame = deriveWantSame(data)
        const mainIds = data.items.filter((it) => !it.isOdd).map((it) => it.id)
        const oddIds = data.items.filter((it) => it.isOdd).map((it) => it.id)
        expect(mainIds).toHaveLength(5)
        expect(oddIds).toHaveLength(1)

        const expected = wantSame ? mainIds : oddIds
        expect(new Set(data.correctIds)).toEqual(new Set(expected))
      }
    }
  })

  it('correctIds never contains a mix of both main and odd shapes (always exactly one of the two sets)', () => {
    for (const tier of [1, 2, 3] as const) {
      for (let i = 0; i < 200; i++) {
        const data = ExcludePickChallenge500Module.generate(tier) as Data
        const correctShapes = new Set(data.items.filter((it) => data.correctIds.includes(it.id)).map((it) => it.isOdd))
        expect(correctShapes.size).toBe(1) // すべてisOdd=trueか、すべてisOdd=falseのどちらか一方だけ
      }
    }
  })
})
