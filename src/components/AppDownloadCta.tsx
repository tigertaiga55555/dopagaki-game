import { Capacitor } from '@capacitor/core'
import { getAppStoreUrl } from '../share/resultShareLanding'
import { trackAppDownloadClick } from '../utils/analytics'
import { useT } from '../i18n/LocaleContext'
import { sfx } from '../utils/sound'
import type { ScreenName } from '../types'

/**
 * [公開後アップデートラウンド] CEO指示: Web版からiOSアプリへのダウンロードを促す
 * 常設「アプリで遊ぶ」ボタン。プレイ中の画面だけ非表示にする（結果画面・ホーム・
 * メニュー系画面では表示したままにする、というCEOの要件を素直に満たすため、
 * ここでは「非表示にする画面」だけを明示的な許可リストとして持ち、それ以外は
 * 既定で表示する——新しい画面が増えても、明示的にここへ追加しない限り自動的に
 * 表示される安全側の設計）。
 */
const HIDDEN_ON_SCREENS: ReadonlySet<ScreenName> = new Set<ScreenName>([
  'playing',
  'endlessPlaying',
  'challengePlaying',
  'battleMatch',
  'privateRoomMatch',
  'privateEndlessMatch',
])

/** このプロジェクトのvitestはDOM無し環境のため、表示/非表示の判定ロジックだけを純粋関数として切り出してテストする。 */
export function isAppDownloadCtaHiddenOnScreen(screen: ScreenName): boolean {
  return HIDDEN_ON_SCREENS.has(screen)
}

interface Props {
  screen: ScreenName
}

export function AppDownloadCta({ screen }: Props) {
  const t = useT()
  // iOSネイティブアプリ内では一切表示しない（Capacitor.isNativePlatform()は
  // config/apiOrigin.tsのisNativePlatform()と同じ判定——Web/PWAではfalse）。
  if (Capacitor.isNativePlatform()) return null
  if (isAppDownloadCtaHiddenOnScreen(screen)) return null

  // VITE_APP_STORE_URL未設定の間（本番公開前のPreview/開発中）は、実在しないURLへの
  // 誘導を出さない既存の安全側フォールバック方針（share/resultShareLanding.ts）に揃える。
  const appStoreUrl = getAppStoreUrl()
  if (!appStoreUrl) return null

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[70]"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 14px)' }}
    >
      <div className="pointer-events-none mx-auto flex w-full max-w-[430px] justify-end px-4" style={{ paddingRight: 'max(1rem, env(safe-area-inset-right))' }}>
        <a
          href={appStoreUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            sfx.uiTap()
            trackAppDownloadClick(screen)
          }}
          className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-xs font-black text-[#2a1200] shadow-[0_4px_14px_rgba(0,0,0,0.45)] active:scale-95"
        >
          <span aria-hidden="true">📱</span>
          <span>{t.shareLanding.downloadCtaButtonLabel}</span>
        </a>
      </div>
    </div>
  )
}
