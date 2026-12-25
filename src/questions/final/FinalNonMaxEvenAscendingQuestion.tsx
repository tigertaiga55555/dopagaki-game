import { useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n/LocaleContext'
import { useQuestionStartRef } from '../useQuestionStartRef'
import { TIMING_SAFETY } from '../../config/timingConfig'
import { createResolveOnce } from '../../engine/resolveOnce'
import { randInt, shuffle } from '../../engine/random'
import { QuestionShell } from '../QuestionShell'
import { SelectionOrderBadge, sequenceOrderOf } from '../SelectionOrderBadge'
import { startAnswerTimer } from '../answerTimer'
import type { FinalQuestionComponentProps, FinalQuestionModule, FinalQuestionResult } from '../../types'

function pickDistinctEven(count: number): number[] {
  const pool: number[] = []
  for (let n = 2; n <= 28; n += 2) pool.push(n)
  return shuffle(pool).slice(0, count)
}
function pickDistinctOdd(count: number): number[] {
  const pool: number[] = []
  for (let n = 1; n <= 29; n += 2) pool.push(n)
  return shuffle(pool).slice(0, count)
}

/**
 * FINAL DOPA TRIAL Q13〜Q15（高難度ミックスプール）：「最大以外の偶数を小さい順に
 * 全て押せ！」。「偶数を選ぶ」＋「最大値を除外する」＋「残りを昇順で処理する」の3条件複合。
 * 一番大きい偶数を押した瞬間、即MISS。
 */
function generate() {
  const evens = pickDistinctEven(4)
  const odds = pickDistinctOdd(randInt(1, 2))
  const numbers = shuffle([...evens, ...odds])
  const sortedEvens = [...evens].sort((a, b) => a - b)
  const maxEven = sortedEvens[sortedEvens.length - 1]
  const order = sortedEvens.slice(0, -1)
  return { numbers, order, maxEven }
}

function computeTargetTimeMs() {
  return TIMING_SAFETY.final.mixedMs
}

function Component({ spec, onResult }: FinalQuestionComponentProps) {
  const { numbers, order, maxEven } = spec.data as { numbers: number[]; order: number[]; maxEven: number }
  const t = useT()
  const [clearedCount, setClearedCount] = useState(0)
  const startRef = useQuestionStartRef()
  const guardRef = useRef<ReturnType<typeof createResolveOnce<FinalQuestionResult>> | null>(null)
  if (!guardRef.current) guardRef.current = createResolveOnce(onResult)
  const failTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    failTimerRef.current = startAnswerTimer(() => finish(false), spec.targetTimeMs)
    return () => {
      if (failTimerRef.current) clearTimeout(failTimerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function finish(correct: boolean) {
    if (failTimerRef.current) clearTimeout(failTimerRef.current)
    guardRef.current!.resolve({ correct, reactionMs: performance.now() - startRef.current })
  }

  function handleTap(n: number) {
    if (guardRef.current!.isResolved) return
    if (n === maxEven) {
      finish(false)
      return
    }
    const expected = order[clearedCount]
    if (n !== expected) {
      finish(false)
      return
    }
    const next = clearedCount + 1
    setClearedCount(next)
    if (next >= order.length) {
      finish(true)
      return
    }
    if (failTimerRef.current) clearTimeout(failTimerRef.current)
    failTimerRef.current = startAnswerTimer(() => finish(false), spec.targetTimeMs)
  }

  return (
    <QuestionShell instruction={t.questionTextFinalB.nonMaxEvenAscending.instruction}>
      <div className="grid grid-cols-3 gap-3">
        {numbers.map((n, i) => {
          const orderLabel = sequenceOrderOf(n, order, clearedCount)
          return (
            <button
              key={i}
              onPointerDown={() => handleTap(n)}
              className={`relative flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-black text-white active:scale-90 ${
                orderLabel !== null ? 'bg-amber-400/25' : 'bg-white/10'
              }`}
            >
              {n}
              {orderLabel !== null && <SelectionOrderBadge order={orderLabel} />}
            </button>
          )
        })}
      </div>
    </QuestionShell>
  )
}

export const FinalNonMaxEvenAscendingModule: FinalQuestionModule = {
  id: 'finalNonMaxEvenAscending',
  tags: ['number', 'sequence', 'inhibition'],
  tier: 'mixed',
  generate,
  computeTargetTimeMs,
  Component,
}
