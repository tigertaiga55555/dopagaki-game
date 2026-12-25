import { describe, expect, it } from 'vitest'
import { oppositeSlot, type AxisSlot, type InversionAxis } from '../../engine/inversion/words'
import { InterferenceSwipeChallenge500Module } from './InterferenceSwipeQuestion'

type Direction = 'left' | 'right' | 'up' | 'down'
type Data = { arrowDirection: Direction; axis: InversionAxis; shownSlot: AxisSlot; inverted: boolean }

/**
 * axis・スロットから方向を求める、本番コード(InterferenceSwipeQuestion.tsx)の
 * directionForSlot()とは独立したテスト側の対応表
 * (leftRight: a=left/b=right, upDown: a=up/b=down — INVERSION_PAIRS_*の並び順と一致)。
 */
function expectedDirection(axis: InversionAxis, slot: AxisSlot): Direction {
  if (axis === 'leftRight') return slot === 'a' ? 'left' : 'right'
  return slot === 'a' ? 'up' : 'down'
}

describe('InterferenceSwipeQuestion (FINAL-derived: ignore the decoy arrow, swipe the word)', () => {
  it('when the word is inverted, shown and effective direction are opposite; otherwise they match', () => {
    const seenInverted = new Set<boolean>()
    for (let i = 0; i < 600; i++) {
      const data = InterferenceSwipeChallenge500Module.generate(1) as Data
      seenInverted.add(data.inverted)

      const effectiveSlot = data.inverted ? oppositeSlot(data.shownSlot) : data.shownSlot
      const effectiveDirection = expectedDirection(data.axis, effectiveSlot)
      const shownDirection = expectedDirection(data.axis, data.shownSlot)
      if (data.inverted) {
        expect(effectiveDirection).not.toBe(shownDirection)
      } else {
        expect(effectiveDirection).toBe(shownDirection)
      }
    }
    expect(seenInverted.has(true)).toBe(true)
    expect(seenInverted.has(false)).toBe(true)
  })

  it('the decoy arrow is generated independently and is never required to match the correct answer', () => {
    let sawMismatch = false
    for (let i = 0; i < 600; i++) {
      const data = InterferenceSwipeChallenge500Module.generate(1) as Data
      const effectiveSlot = data.inverted ? oppositeSlot(data.shownSlot) : data.shownSlot
      const effectiveDirection = expectedDirection(data.axis, effectiveSlot)
      if (data.arrowDirection !== effectiveDirection) sawMismatch = true
    }
    // 矢印が常に正解と一致してしまっていたら「無視すべきダミー」として機能していないため、
    // 不一致のケースが実際に発生することを確認する（妨害要素としての実効性の担保）。
    expect(sawMismatch).toBe(true)
  })

  it('every generated spec has a well-formed axis/arrowDirection among the 4 directions', () => {
    for (let i = 0; i < 100; i++) {
      const data = InterferenceSwipeChallenge500Module.generate(1) as Data
      expect(['leftRight', 'upDown']).toContain(data.axis)
      expect(['left', 'right', 'up', 'down']).toContain(data.arrowDirection)
      expect(['a', 'b']).toContain(data.shownSlot)
    }
  })
})
