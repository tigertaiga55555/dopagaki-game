import { describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from './ErrorBoundary'

/**
 * [post-QA統合ラウンド P5] jsdom/testing-libraryがこのプロジェクトに無いため
 * （既存のvitest設定はNode環境・ロジック単体テスト中心、UIの視覚確認はPlaywright側で
 * 行う既存方針）、ここではReactのレンダーツリーをマウントせず、クラスコンポーネントの
 * ライフサイクルメソッド自体を直接呼び出して検証する——getDerivedStateFromError
 * （静的・純粋関数）とcomponentDidCatch（trackAppCrash呼び出し）の2点。実際の
 * フォールバックUIの見た目はPlaywrightで別途視覚確認済み（コミットメッセージ参照）。
 */

function installFakeWindowWithGtag(): { calls: unknown[][] } {
  const calls: unknown[][] = []
  ;(globalThis as unknown as { window: unknown }).window = {
    gtag: (...args: unknown[]) => {
      calls.push(args)
    },
  }
  return { calls }
}

describe('ErrorBoundary', () => {
  it('getDerivedStateFromError: 常にhasError:trueを返す', () => {
    expect(ErrorBoundary.getDerivedStateFromError()).toEqual({ hasError: true })
  })

  it('componentDidCatch: trackAppCrash(error.message)を呼ぶ', () => {
    const { calls } = installFakeWindowWithGtag()
    const boundary = new ErrorBoundary({ children: null })
    boundary.componentDidCatch(new Error('boom'), { componentStack: '' })
    expect(calls).toEqual([['event', 'app_crash', { message: 'boom' }]])
    vi.unstubAllGlobals()
  })

  it('componentDidCatch: trackAppCrashが例外を投げても呼び出し元へは伝播しない', () => {
    ;(globalThis as unknown as { window: unknown }).window = {
      get gtag(): never {
        throw new Error('analytics is down')
      },
    }
    const boundary = new ErrorBoundary({ children: null })
    expect(() => boundary.componentDidCatch(new Error('boom'), { componentStack: '' })).not.toThrow()
  })
})
