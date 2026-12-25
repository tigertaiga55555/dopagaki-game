import { useEffect, useRef } from 'react'
import { useT } from '../../i18n/LocaleContext'
import { useQuestionStartRef } from '../useQuestionStartRef'
import { TIMING_SAFETY } from '../../config/timingConfig'
import { createResolveOnce } from '../../engine/resolveOnce'
import { randInt, shuffle } from '../../engine/random'
import { QuestionShell } from '../QuestionShell'
import { startAnswerTimer } from '../answerTimer'
import type { FinalQuestionComponentProps, FinalQuestionModule, FinalQuestionResult } from '../../types'

/**
 * FINAL DOPA TRIAL Q1〜Q4（反転・一段難化プール）：「2番目に大きい数字を押せ！」。
 * 通常の「一番大きい数字を押せ！」に「1段階」を加えるだけの、初見でも理解できる反転問題。
 */
function generate() {
  const numbers = new Set<number>()
  while (numbers.size < 5) numbers.add(randInt(1, 99))
  const sorted = [...numbers].sort((a, b) => b - a)
  return { numbers: shuffle([...numbers]), target: sorted[1] }
}

function computeTargetTimeMs() {
  return TIMING_SAFETY.final.reversalMs
}

function Component({ spec, onResult }: FinalQuestionComponentProps) {
  const { numbers, target } = spec.data as { numbers: number[]; target: number }
  const t = useT()
  const startRef = useQuestionStartRef()
  const guardRef = useRef<ReturnType<typeof createResolveOnce<FinalQuestionResult>> | null>(null)
  if (!guardRef.current) guardRef.current = createResolveOnce(onResult)

  useEffect(() => {
    const timer = startAnswerTimer(() => finish(false), spec.targetTimeMs)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function finish(correct: boolean) {
    guardRef.current!.resolve({ correct, reactionMs: performance.now() - startRef.current })
  }

  return (
    <QuestionShell instruction={t.questionTextFinalB.secondLargest.instruction}>
      <div className="grid grid-cols-3 gap-3">
        {numbers.map((n, i) => (
          <button
            key={i}
            onPointerDown={() => finish(n === target)}
            className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-2xl font-black text-white active:scale-90"
          >
            {n}
          </button>
        ))}
      </div>
    </QuestionShell>
  )
}

export const FinalSecondLargestModule: FinalQuestionModule = {
  id: 'finalSecondLargest',
  tags: ['number', 'reverse'],
  tier: 'reversal',
  generate,
  computeTargetTimeMs,
  Component,
}
