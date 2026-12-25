import { useLayoutEffect, useRef } from 'react'
import { CHALLENGE500_CONFIG } from '../config/challenge500Config'
import { subscribeAnswerTimer } from '../questions/answerTimer'
import type { EndlessQuestionSlot } from '../engine/useEndlessGame'

/** その問題の制限時間（ゲージが満タンのときの長さ）。 */
export function endlessTimeLimitMs(slot: EndlessQuestionSlot): number {
  return slot.kind === 'challenge500' ? CHALLENGE500_CONFIG.questionTimeLimitMs : slot.spec.targetTimeMs
}

/** 残りremainingMsのときのゲージの長さ（0〜100）。 */
export function timerBarPercent(remainingMs: number, limitMs: number): number {
  return limitMs > 0 ? Math.min(100, (remainingMs / limitMs) * 100) : 0
}

/**
 * ENDLESS全難易度共通の制限時間ゲージ（表示専用。時間切れの判定は各問題が行う）。
 *
 * 問題が切り替わると満タンに戻る。初級の問題は表示と同時に計測が始まるためすぐに減り始め、
 * 中級・上級は問題側から計測開始の通知（questions/answerTimer.ts）が来た瞬間に減り始める
 * ——記憶する時間など、まだ計測が始まっていない間は満タンのまま待つ。複数回答える問題で
 * 計測し直されたときも、同じ通知で実際の残り時間に合わせ直す。
 */
export function EndlessTimerBar({ slot, barClass }: { slot: EndlessQuestionSlot; barClass: string }) {
  const barRef = useRef<HTMLDivElement>(null)

  // 問題コンポーネントのuseEffect（タイマー開始）より必ず先に購読するため、useLayoutEffectを使う。
  useLayoutEffect(() => {
    const el = barRef.current
    if (!el) return
    const limitMs = endlessTimeLimitMs(slot)
    const jumpTo = (percent: number) => {
      el.style.transitionDuration = '0ms'
      el.style.width = `${percent}%`
      void el.offsetWidth // ここで一度確定させないと、直後のtransitionが前の幅から始まってしまう
    }
    const run = (remainingMs: number) => {
      jumpTo(timerBarPercent(remainingMs, limitMs))
      el.style.transitionDuration = `${remainingMs}ms`
      el.style.width = '0%'
    }
    if (slot.kind === 'normal') run(limitMs)
    else jumpTo(100)
    return subscribeAnswerTimer(run)
  }, [slot])

  return (
    <div className="relative z-10 h-1 w-full overflow-hidden bg-white/10">
      <div
        ref={barRef}
        className={`h-full ${barClass}`}
        style={{ width: '100%', transitionProperty: 'width', transitionTimingFunction: 'linear' }}
      />
    </div>
  )
}
