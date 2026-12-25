import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import { LocaleProvider } from './i18n/LocaleContext.tsx'
import './index.css'
import App from './App.tsx'

/**
 * [post-QA統合ラウンド P5] ErrorBoundary自体の動作確認専用（Preview限定、他の
 * ?preview=xxxと同じ既存パターン）。?preview=crashが付いている間だけ、Appの隣で
 * わざとレンダーエラーを投げ、ErrorBoundaryが実際に捕捉してフォールバックUIを
 * 表示することをPlaywright等で視覚確認できるようにする。本番ビルドでは
 * __DOPAGAKI_PREVIEW_ENABLED__が常にfalseにインライン化されるため、この分岐自体に
 * 到達し得ない。
 */
function CrashTestTrigger() {
  if (__DOPAGAKI_PREVIEW_ENABLED__ && new URLSearchParams(window.location.search).get('preview') === 'crash') {
    throw new Error('ErrorBoundary確認用の意図的なテストエラー')
  }
  return null
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* [多言語対応ラウンド] LocaleProviderをErrorBoundaryの外側に置く。ErrorBoundaryの
        フォールバックUI(CrashFallback)はuseT()で翻訳済みのクラッシュ文言を表示するため、
        クラッシュがApp側のどこで起きてもLocaleProviderのツリーが保たれている必要がある。 */}
    <LocaleProvider>
      <ErrorBoundary>
        <CrashTestTrigger />
        <App />
      </ErrorBoundary>
    </LocaleProvider>
  </StrictMode>,
)

/**
 * [post-QA統合ラウンド P1-7] index.htmlの起動スプラッシュ(#launch-splash)を、Reactの
 * 初回描画が実際に画面に反映された直後に消す——固定時間のsetTimeoutで隠すのではなく、
 * 「本当に描画できた瞬間」を基準にすることで、起動が速い端末ほど速く消え、不要な
 * 待ち時間を一切足さない。requestAnimationFrameを2回ネストしているのは、1回目の
 * コールバック内では直前のレンダー結果がまだ画面に反映(コミット)されたとは限らない
 * ため——2回目のコールバックが呼ばれる時点では、ブラウザは確実に1回目のフレームを
 * 描画し終えている。index.html側に3秒のフォールバック（起動失敗等の異常系で
 * 真っ白のまま固まって見えることを防ぐだけの保険）があるため、ここでの処理自体は
 * 失敗してもアプリの動作に影響しない。
 */
requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    document.getElementById('launch-splash')?.classList.add('launch-splash-hidden')
  })
})
