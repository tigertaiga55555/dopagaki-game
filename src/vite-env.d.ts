/// <reference types="vite/client" />

/**
 * Preview環境でのみ有効な確認用画面（OverdrivePreviewScreen等）の到達可否を、
 * ビルド時に静的に決めるフラグ。vite.config.tsのdefineで注入する。
 * Production向けビルド（Vercel: VERCEL_ENV==='production' / Cloudflare Workers Builds:
 * WORKERS_CI_BRANCH==='main'）では必ずfalseになり、コード上も到達不能
 * （本番挙動に一切影響しない）。
 */
declare const __DOPAGAKI_PREVIEW_ENABLED__: boolean

/**
 * 次フェーズ（iOS化ラウンド、作業B-2）: iOSネイティブビルド時にAPI/WebSocket接続先を
 * 差し替えるためのビルド時環境変数（config/apiOrigin.ts参照）。Web向けビルドでは未使用
 * （window.location.originを使うため）。
 */
/**
 * [Phase9続き] Google/Apple Sign-In実装ラウンド: CEOが本物のクライアントID/Service ID等を
 * 確定させるまでは未設定のままで良い（auth/signInConfig.ts参照。未設定時はサインイン
 * ボタン自体を表示しない「not_configured」ロールアウト方針で、ビルド・テストは常に通る）。
 */
/**
 * [Phase11] 実AdMob SDK導入ラウンド: CEOが本番の広告ユニットIDを確定させるまでは
 * 未設定のままで良い（config/adMobConfig.ts参照。未設定時はGoogle公式のテスト広告
 * ユニットIDへ安全にフォールバックする）。
 */
interface ImportMetaEnv {
  readonly VITE_NATIVE_API_ORIGIN?: string
  readonly VITE_GOOGLE_WEB_CLIENT_ID?: string
  readonly VITE_GOOGLE_IOS_CLIENT_ID?: string
  readonly VITE_APPLE_WEB_SERVICE_ID?: string
  readonly VITE_APPLE_WEB_REDIRECT_URI?: string
  readonly VITE_ADMOB_BANNER_AD_UNIT_ID?: string
  readonly VITE_ADMOB_INTERSTITIAL_AD_UNIT_ID?: string
  readonly VITE_ADMOB_REWARDED_AD_UNIT_ID?: string
}
