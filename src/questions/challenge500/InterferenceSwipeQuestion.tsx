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
const ALL_DIRECTIONS: Direction[] = ['left', 'right', 'up', 'down']
const ARROW_SYMBOL: Record<Direction, string> = { left: '←', right: '→', up: '↑', down: '↓' }

/**
 * axis・スロットから、言語に依存しない方向(Direction)を求める。
 * leftRight軸: a=left, b=right／upDown軸: a=up, b=down
 * （src/engine/inversion/words.tsのINVERSION_PAIRS_*の並び順と一致、words.test.ts等では未使用の
 * 本ファイル固有の構造的対応表——翻訳語には一切依存しない）。
 */
function directionForSlot(axis: InversionAxis, slot: AxisSlot): Direction {
  if (axis === 'leftRight') return slot === 'a' ? 'left' : 'right'
  return slot === 'a' ? 'up' : 'down'
}

/**
 * Ver.6 Phase 1（追加分）: FINAL DOPA TRIALの`FinalIgnoreArrowSwipeQuestion`
 * （「矢印は無視！文字の方向へスワイプ！」というストループ課題）を500%向けに転用。
 * 元の問題は文字の指示を常にそのまま読む（反転なし）が、こちらは文字そのものに
 * 下線反転ギミックを組み合わせる点が新規性——矢印という視覚的な妨害要素を無視しつつ、
 * 文字の指示が反転しているかどうかも同時に見極める必要があり、既存の
 * SwipeDirectionQuestion（妨害要素なし）より明確に難しい干渉課題になる。
 *
 * 矢印の向きは文字とは完全に独立な乱数で生成し、正誤判定には一切使わない
 * （常に無視すべきダミー）。スワイプという1回のジェスチャーで完結する性質上、
 * 反転候補は常に1箇所のみ（maxSlots=1）で、SwipeDirectionQuestionと同じくtier1
 * （200〜299%）専用のバリエーションとして実装する。
 *
 * [多言語対応ラウンド] 文字の指示(leftRight/upDown軸)の実際の単語はWorld Battle等での
 * 対戦同期のため、generate()内ではlocaleに依存しない「スロット(a/b)」だけで決定する。
 * 矢印の妨害ダミーも、単語ではなく言語非依存のDirection(上記)として保持する。
 */
function generate() {
  const arrowDirection = pick(ALL_DIRECTIONS)
  const axis = pick(AXES)
  const shownSlot = pickAxisSlot()
  const inverted = pickInversionCount(1, 1) === 1
  return { arrowDirection, axis, shownSlot, inverted }
}

function Component({ spec, onResult }: Challenge500QuestionComponentProps) {
  const { arrowDirection, axis, shownSlot, inverted } = spec.data as {
    arrowDirection: Direction
    axis: InversionAxis
    shownSlot: AxisSlot
    inverted: boolean
  }
  const { t, locale } = useLocale()
  const effectiveSlot = inverted ? oppositeSlot(shownSlot) : shownSlot
  const effectiveDirection = directionForSlot(axis, effectiveSlot)
  const shownWord = axisWordForSlot(axis, shownSlot, locale)
  const segments: PromptSegment[] = [
    { text: shownWord, inverted },
    { text: t.questionTextC500.interferenceSwipe.suffix, inverted: false },
  ]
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
      className="flex h-full w-full touch-none select-none flex-col items-center justify-center gap-5 px-6 text-center"
    >
      <p className="text-sm font-black tracking-widest text-white/40">{t.questionTextC500.interferenceSwipe.ignoreArrow}</p>
      <InversionPrompt segments={segments} />
      <p className="text-8xl font-black text-white/70 drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]">{ARROW_SYMBOL[arrowDirection]}</p>
    </div>
  )
}

export const InterferenceSwipeChallenge500Module: Challenge500QuestionModule = {
  id: 'challenge500InterferenceSwipe',
  generate,
  Component,
}
