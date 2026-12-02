import { Component, type ErrorInfo, type ReactNode } from 'react'
import { trackAppCrash } from '../utils/analytics'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

/**
 * [post-QA統合ラウンド P5] 監査で発見: アプリ全体にReactのError Boundaryが1つも
 * 無かった——画面中のどこか1箇所でも予期しないレンダーエラー（不正な形式の
 * Challenge/共有URLペイロード、サーバーから想定外の形のデータが返る等）が起きると、
 * アプリ全体がアンマウントされ、復帰手段が一切無い真っ黒な画面のまま固まって見える
 * （index.htmlの3秒フォールバックは起動時の話で、起動後のクラッシュには無関係）。
 *
 * 1つ上の階層（main.tsx、App全体を包む）だけに置く——個々の画面で握りつぶすと
 * 「その画面だけ動かないが気づかれない」事態になりかねないため、ユーザーに必ず
 * 気づかせ、かつホームからやり直せる最後の砦として最上位に1つだけ置く設計。
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    try {
      trackAppCrash(error.message)
    } catch {
      // 致命的ではない。
    }
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.error('[ErrorBoundary]', error, info.componentStack)
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-black px-6 text-center">
        <p className="text-sm font-black text-white">問題が発生しました</p>
        <p className="max-w-xs text-xs leading-relaxed text-white/50">
          アプリの表示中に予期しないエラーが発生しました。お手数ですが、最初からやり直してください。
        </p>
        <button
          onClick={() => {
            window.location.href = '/'
          }}
          className="rounded-full bg-fuchsia-500 px-6 py-2.5 text-sm font-black text-white active:scale-95"
        >
          ホームへ戻る
        </button>
      </div>
    )
  }
}
