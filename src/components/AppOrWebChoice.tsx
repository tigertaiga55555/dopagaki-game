import { useT } from '../i18n/LocaleContext'
import { sfx } from '../utils/sound'

interface Props {
  appStoreUrl: string
  onContinueOnWeb: () => void
  /** [シェアリンクのアプリ誘導導線 完成ラウンド] GA4計測用。既存のsfx.uiTap()呼び出しとは独立。 */
  onAppClick?: () => void
}

/**
 * [第2回post-QA統合ラウンド P1-9] CEO決定（Plan B）: 共有リンク（結果シェア/s/:id・
 * 挑戦状/challenge/:id）をiPhoneで開いた際、Universal Linksがその場で発火しなかった
 * （＝このコンポーネントが実際に描画されている）場合に見せる、正直な2択。
 *
 * 「アプリで開く」はApp Store自身のURLを開くだけ——既にインストール済みの場合はApp Store
 * アプリ自身が「開く」ボタンを出す（iOSの標準挙動であり、こちらで独自にインストール
 * 判定をする必要が無い）。カスタムスキームで起動を試みて失敗を検知する方式は、Safari・
 * Xインアプリブラウザ等で挙動が不安定なため採用しない。
 *
 * 「このままWebで見る」はonContinueOnWebを呼ぶだけ——呼び出し元（ResultShareLandingScreen
 * 等）が既存のWeb表示へそのまま進む。result/challengeのどちらの文脈で呼ばれても
 * このコンポーネント自体は完全に同じ（呼び出し元が「Webで見る」の先で何を表示するかを
 * 決めるだけ）。
 */
export function AppOrWebChoice({ appStoreUrl, onContinueOnWeb, onAppClick }: Props) {
  const t = useT()
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="text-xs font-black tracking-[0.3em] text-fuchsia-300/90">{t.shareLanding.brandName}</p>
      <p className="text-sm font-bold text-white/70">
        {t.shareLanding.appOrWebChoice.questionLine1}
        <br />
        {t.shareLanding.appOrWebChoice.questionLine2}
      </p>
      <div className="flex w-full max-w-xs flex-col gap-3">
        <a
          href={appStoreUrl}
          onClick={() => {
            sfx.uiTap()
            onAppClick?.()
          }}
          className="w-full rounded-2xl bg-gradient-to-b from-fuchsia-500 to-purple-600 py-4 text-base font-black tracking-widest text-white active:scale-95"
        >
          {t.shareLanding.appOrWebChoice.openAppButton}
        </a>
        <button
          onClick={() => {
            sfx.uiTap()
            onContinueOnWeb()
          }}
          className="w-full rounded-2xl border border-white/15 bg-white/5 py-3 text-sm font-bold text-white/80 active:scale-95"
        >
          {t.shareLanding.appOrWebChoice.continueOnWebButton}
        </button>
      </div>
    </div>
  )
}
