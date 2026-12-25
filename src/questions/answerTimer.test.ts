import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { endlessTimeLimitMs, timerBarPercent } from '../components/EndlessTimerBar'
import { CHALLENGE500_CONFIG } from '../config/challenge500Config'
import { startAnswerTimer, subscribeAnswerTimer } from './answerTimer'
import type { EndlessQuestionSlot } from '../engine/useEndlessGame'

describe('startAnswerTimer', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('setTimeoutと同じタイミングで発火し、clearTimeoutで止められる', () => {
    const onTimeout = vi.fn()
    startAnswerTimer(onTimeout, 1000)
    vi.advanceTimersByTime(999)
    expect(onTimeout).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(onTimeout).toHaveBeenCalledTimes(1)

    clearTimeout(startAnswerTimer(onTimeout, 1000))
    vi.advanceTimersByTime(2000)
    expect(onTimeout).toHaveBeenCalledTimes(1)
  })

  it('購読中だけ、張り直しのたびに制限時間を通知する', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeAnswerTimer(listener)
    startAnswerTimer(() => {}, 2600)
    startAnswerTimer(() => {}, 900)
    unsubscribe()
    startAnswerTimer(() => {}, 500)
    expect(listener.mock.calls).toEqual([[2600], [900]])
  })
})

describe('制限時間ゲージの長さ', () => {
  it('問題の制限時間を満タンとし、100%を超えない', () => {
    expect(timerBarPercent(2600, 2600)).toBe(100)
    expect(timerBarPercent(1300, 2600)).toBe(50)
    expect(timerBarPercent(5000, 2600)).toBe(100)
  })

  it('出題元ごとの制限時間を使う', () => {
    expect(endlessTimeLimitMs({ kind: 'final', spec: { targetTimeMs: 3200 } } as EndlessQuestionSlot)).toBe(3200)
    expect(endlessTimeLimitMs({ kind: 'challenge500' } as EndlessQuestionSlot)).toBe(CHALLENGE500_CONFIG.questionTimeLimitMs)
  })
})

/**
 * 時間切れタイマーをsetTimeoutで直接張ると、ゲージが実際の残り時間とズレる。
 * 新しい問題を追加した時の付け忘れをここで検出する。
 */
describe('時間切れタイマーは必ずstartAnswerTimerで張る', () => {
  const finalDir = join(__dirname, 'final')
  it.each(readdirSync(finalDir).filter((f) => f.endsWith('Question.tsx')))('final/%s', (file) => {
    const source = readFileSync(join(finalDir, file), 'utf8')
    expect(source).toContain('startAnswerTimer(() => finish(false)')
    expect(source).not.toMatch(/setTimeout\(\s*\(\) => finish\(false/)
  })

  it('通常問題: 途中で張り直す分も通知する（最初の1回は表示と同時に始まるため不要）', () => {
    for (const file of readdirSync(__dirname).filter((f) => f.endsWith('Question.tsx'))) {
      const source = readFileSync(join(__dirname, file), 'utf8')
      const rearmed = source.match(/clearTimeout\(failTimerRef\.current\)[^}]*?failTimerRef\.current = (\w+)\(/g) ?? []
      for (const snippet of rearmed) expect(snippet, file).toContain('startAnswerTimer(')
    }
  })
})
