import { useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n/LocaleContext'
import { TIMING_SAFETY } from '../../config/timingConfig'
import { createResolveOnce } from '../../engine/resolveOnce'
import { generateRpsHandSequence } from '../../engine/rpsSequence'
import { useRpsSequenceReveal } from '../useRpsSequenceReveal'
import { QuestionShell } from '../QuestionShell'
import { startAnswerTimer } from '../answerTimer'
import type { FinalQuestionComponentProps, FinalQuestionModule, FinalQuestionResult } from '../../types'

const HANDS = [
  { id: 'rock', glyph: '👊', beats: 'scissors' },
  { id: 'scissors', glyph: '✌️', beats: 'paper' },
  { id: 'paper', glyph: '✋', beats: 'rock' },
] as const
type HandId = (typeof HANDS)[number]['id']

const SEQUENCE_LENGTH = 4

function winningHandAgainst(opponent: HandId): HandId {
  return HANDS.find((h) => h.beats === opponent)!.id
}

/**
 * ULTIMATE QUESTION候補4（じゃんけん最終形）：「逆順に全部勝て！」を4手に拡張。
 * 既存Q13〜15のFinalRpsReverseSequenceQuestion（3手版）より記憶負荷・処理回数ともに
 * 明確に増やした最終形。「逆順に全部勝て！」の指示は相手の手の並びを見せる前から
 * QuestionShellのinstructionとして常時表示されているため、後出しには絶対にならない。
 *
 * Ver.6 Phase 9（実機QA反映）: 手配列の生成はengine/rpsSequence.tsのgenerateRpsHandSequence
 * に共通化した（隣り合う手が同じにならないことを保証、1個飛ばしの一致は許容）。4手でも同じ
 * ルールをそのまま適用する。
 */
function generate() {
  const sequence = generateRpsHandSequence(SEQUENCE_LENGTH)
  const answerSequence = [...sequence].reverse().map(winningHandAgainst)
  return { sequence, answerSequence }
}

function computeTargetTimeMs() {
  return TIMING_SAFETY.final.ultimate4AnswerMs
}

function Component({ spec, onResult }: FinalQuestionComponentProps) {
  const { sequence, answerSequence } = spec.data as { sequence: HandId[]; answerSequence: HandId[] }
  const t = useT()
  const [answeredCount, setAnsweredCount] = useState(0)
  const startRef = useRef<number | null>(null)
  const guardRef = useRef<ReturnType<typeof createResolveOnce<FinalQuestionResult>> | null>(null)
  if (!guardRef.current) guardRef.current = createResolveOnce(onResult)
  const failTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Ver.6 Phase 9（実機QA反映）: 表示→消去→blank→次の表示…の状態遷移は共通フックに委譲する。
  // 回答フェーズのfailTimerは、4手全ての提示＋最後のblankが終わった（onRevealDone）後にしか
  // 開始しない。CHALLENGEリプレイで保存済みの古いsequenceを再生しても、データは書き換えない。
  const { visibleIndex, revealDone } = useRpsSequenceReveal({
    length: sequence.length,
    onRevealDone: () => {
      startRef.current = performance.now()
      failTimerRef.current = startAnswerTimer(() => finish(false), spec.targetTimeMs)
    },
  })

  useEffect(() => {
    return () => {
      if (failTimerRef.current) clearTimeout(failTimerRef.current)
    }
  }, [])

  function finish(correct: boolean) {
    if (failTimerRef.current) clearTimeout(failTimerRef.current)
    guardRef.current!.resolve({ correct, reactionMs: startRef.current !== null ? performance.now() - startRef.current : 0 })
  }

  function handleTap(hand: HandId) {
    if (!revealDone || guardRef.current!.isResolved) return
    const expected = answerSequence[answeredCount]
    if (hand !== expected) {
      finish(false)
      return
    }
    const next = answeredCount + 1
    setAnsweredCount(next)
    if (next >= answerSequence.length) {
      finish(true)
      return
    }
    if (failTimerRef.current) clearTimeout(failTimerRef.current)
    failTimerRef.current = startAnswerTimer(() => finish(false), spec.targetTimeMs)
  }

  return (
    <QuestionShell
      sub={revealDone ? t.questionTextFinalB.ultimateRpsQuadReverse.subAnswer : t.questionTextFinalB.ultimateRpsQuadReverse.subMemorize}
      instruction={t.questionTextFinalB.ultimateRpsQuadReverse.instruction}
    >
      {!revealDone && (
        <p className="text-6xl" style={{ minHeight: '1em' }}>
          {visibleIndex !== null ? HANDS.find((h) => h.id === sequence[visibleIndex])!.glyph : ' '}
        </p>
      )}
      {revealDone && (
        <div className="flex flex-col items-center gap-2">
          <p className="text-sm font-bold text-amber-200/80">
            {answeredCount} / {answerSequence.length}
          </p>
          <div className="flex gap-3">
            {HANDS.map((h) => (
              <button
                key={h.id}
                onPointerDown={() => handleTap(h.id)}
                className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-3xl active:scale-90"
              >
                {h.glyph}
              </button>
            ))}
          </div>
        </div>
      )}
    </QuestionShell>
  )
}

export const FinalUltimateRpsQuadReverseModule: FinalQuestionModule = {
  id: 'finalUltimateRpsQuadReverse',
  tags: ['memory', 'rps', 'sequence', 'reverse'],
  tier: 'mixed',
  generate,
  computeTargetTimeMs,
  Component,
}
