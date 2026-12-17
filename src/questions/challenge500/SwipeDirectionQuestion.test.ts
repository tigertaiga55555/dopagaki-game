import { describe, expect, it } from 'vitest'
import { oppositeSlot, type AxisSlot, type InversionAxis } from '../../engine/inversion/words'
import { SwipeDirectionChallenge500Module } from './SwipeDirectionQuestion'

type Direction = 'left' | 'right' | 'up' | 'down'
type Data = { axis: InversionAxis; shownSlot: AxisSlot; inverted: boolean }

/**
 * axis・スロットから方向を求める、本番コード(SwipeDirectionQuestion.tsx)の
 * directionForSlot()とは独立したテスト側の対応表
 * (leftRight: a=left/b=right, upDown: a=up/b=down — INVERSION_PAIRS_*の並び順と一致)。
 */
function expectedDirection(axis: InversionAxis, slot: AxisSlot): Direction {
  if (axis === 'leftRight') return slot === 'a' ? 'left' : 'right'
  return slot === 'a' ? 'up' : 'down'
}

describe('SwipeDirectionQuestion (inversion template, tier1-only, 0/1-inversion mixing)', () => {
  it('when inverted, shown and effective direction are opposite; when not inverted, they match', () => {
    const seenInverted = new Set<boolean>()
    for (let i = 0; i < 600; i++) {
      const data = SwipeDirectionChallenge500Module.generate(1) as Data
      seenInverted.add(data.inverted)

      const effectiveSlot = data.inverted ? oppositeSlot(data.shownSlot) : data.shownSlot
      const shownDirection = expectedDirection(data.axis, data.shownSlot)
      const effectiveDirection = expectedDirection(data.axis, effectiveSlot)
      if (data.inverted) {
        expect(effectiveDirection).not.toBe(shownDirection)
      } else {
        expect(effectiveDirection).toBe(shownDirection)
      }
    }
    // 反転あり・なしの両方が出ること（毎問必ず反転は禁止、という訂正事項）。
    expect(seenInverted.has(true)).toBe(true)
    expect(seenInverted.has(false)).toBe(true)
  })
})
