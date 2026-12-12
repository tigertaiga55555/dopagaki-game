import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { InversionPrompt, type PromptSegment } from '../../components/InversionPrompt'
import { axisWordForSlot, oppositeSlot, pickAxisSlot, type AxisSlot, type InversionAxis } from '../../engine/inversion/words'
import { pick } from '../../engine/random'
import { useLocale } from '../../i18n/LocaleContext'
import { useInputGateReady } from '../useInputGateReady'
import { pickInversionCount } from './inversionPicker'
import type { Challenge500QuestionComponentProps, Challenge500QuestionModule } from './types'

const SWIPE_THRESHOLD_PX = 50
const AXES: InversionAxis[] = ['leftRight', 'upDown']

type Direction = 'left' | 'right' | 'up' | 'down'
const ARROW_SYMBOL: Record<Direction, string> = { left: '←', right: '→', up: '↑', down: '↓' }

/**
 * axis・スロットから、言語に依存しない方向(Direction)を求める。
 * leftRight軸: a=left, b=right／upDown軸: a=up, b=down
 * （src/engine/inversion/words.tsのINVERSION_PAIRS_*の並び順と一致、翻訳語には依存しない
 * 本ファイル固有の構造的対応表）。
 */
function directionForSlot(axis: InversionAxis, slot: AxisSlot): Direction {
  if (axis === 'leftRight') return slot === 'a' ? 'left' : 'right'
  return slot === 'a' ? 'up' : 'down'
}

/**
 * Ver.6 Phase 1（再設計版）: 下線反転ギミックのテンプレート3（スワイプ方向）。1回の
 * ジェスチャーで完結する性質上、反転候補は常に1箇所のみ（maxSlots=1）であり、
 * tier1（200〜299%）専用のバリエーションとして実装している（NumberPick/ShapeCountPick
 * の2テンプレートがtier1〜3をフルに担当し、tier2/3向けの複合スワイプは別テンプレート
 * （CompoundSwipeQuestion）として用意する）。
 *
 * 反転するかどうか（0/1）はpickInversionCountで毎回抽選し、反転しない場合は下線を付けず
 * 文字どおりの方向にスワイプするのが正解になる（反転なし問題を必ず混在させる）。
 *
 * [多言語対応ラウンド] leftRight/upDown軸の実際の単語はWorld Battle等での対戦同期のため、
 * generate()内ではlocaleに依存しない「スロット(a/b)」だけで決定する。実際の表示語・文言は
 * Component側でuseLocale()のlocaleを使って解決する。
 */
function generate() {
  const axis = pick(AXES)
  const shownSlot = pickAxisSlot()
  const inverted = pickInversionCount(1, 1) === 1
  return { axis, shownSlot, inverted }
}

function Component({ spec, onResult }: Challenge500QuestionComponentProps) {
  const { axis, shownSlot, inverted } = spec.data as { axis: InversionAxis; shownSlot: AxisSlot; inverted: boolean }
  const { t, locale } = useLocale()
  const effectiveSlot = inverted ? oppositeSlot(shownSlot) : shownSlot
  const effectiveDirection = directionForSlot(axis, effectiveSlot)
  const shownWord = axisWordForSlot(axis, shownSlot, locale)
  const segments: PromptSegment[] = [{ text: shownWord, inverted }, { text: t.questionTextC500.swipeDirection.suffix, inverted: false }]
  const doneRef = useRef(false)
  const dragStartRef = useRef<{ x: number; y: number } | null>(null)
  const ready = useInputGateReady()

  function finish(correct: boolean) {
    if (doneRef.current) return
    doneRef.current = true
    onResult({ correct })
  }

  function handlePointerDown(e: ReactPointerEvent) {
    if (!ready) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragStartRef.current = { x: e.clientX, y: e.clientY }
  }
  function handlePointerUp(e: ReactPointerEvent) {
    if (!ready || !dragStartRef.current || doneRef.current) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    dragStartRef.current = null
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX && Math.abs(dy) < SWIPE_THRESHOLD_PX) return
    const actual: Direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'
    finish(actual === effectiveDirection)
  }

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragStartRef.current = null
      }}
      className="flex h-full w-full touch-none select-none flex-col items-center justify-center gap-6 px-6 text-center"
    >
      <InversionPrompt segments={segments} />
      <p className="text-7xl font-black text-white/70">{ARROW_SYMBOL[directionForSlot(axis, shownSlot)]}</p>
    </div>
  )
}

export const SwipeDirectionChallenge500Module: Challenge500QuestionModule = {
  id: 'challenge500SwipeDirection',
  generate,
  Component,
}
