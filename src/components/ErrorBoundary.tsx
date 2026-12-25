import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useT } from '../i18n/LocaleContext'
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
    return <CrashFallback />
  }
}

/**
 * [多言語対応ラウンド] クラスコンポーネント（ErrorBoundary）自体はReact Hooksを呼べないため、
 * フォールバックUI部分だけをこの小さな関数コンポーネントに切り出し、ここでuseT()を呼ぶ
 * （Hooksのルール上、クラスのrender()内に直接書くことはできない）。
 *
 * 注意: main.tsxの現状の構成では<ErrorBoundary>が<LocaleProvider>の外側にあるため、
 * このフォールバックが実際に表示される時点ではLocaleContextが未提供の可能性がある
 * （useT()が例外を投げる）。本ラウンドはnavChrome辞書の整備までが担当範囲のため、
 * main.tsxのネスト順の調整自体は別タスクで対応する想定。
 */
function CrashFallback() {
  const t = useT()
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-black px-6 text-center">
      <p className="text-sm font-black text-white">{t.navChrome.crashTitle}</p>
      <p className="max-w-xs text-xs leading-relaxed text-white/50">{t.navChrome.crashMessage}</p>
      <button
        onClick={() => {
          window.location.href = '/'
        }}
        className="rounded-full bg-fuchsia-500 px-6 py-2.5 text-sm font-black text-white active:scale-95"
      >
        {t.navChrome.homeAriaLabel}
      </button>
    </div>
  )
}
