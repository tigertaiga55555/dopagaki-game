import { Capacitor } from '@capacitor/core'

/**
 * 次フェーズ（iOS化ラウンド、作業B-2）: API/WebSocket接続先・共有URL生成が「今どのオリジンで
 * 動いているか」を知るための唯一の場所。既存の各所（presenceClient.ts/battleClient.ts/
 * privateRoomClient.ts/challenge/url.ts/share/resultShareUrl.ts）が個別にwindow.location.origin
 * を参照していたのをここへ集約する。
 *
 * Web（Preview/Production問わず）: window.location.originをそのまま使う——今まで通りの挙動を
 * 1ミリも変えない（デプロイ先がPreviewならPreview URL、Productionに載せた日にはProduction URLに
 * なる、という既存の自己参照的な正しさをそのまま保つ）。
 *
 * iOSネイティブ（Capacitor WebView）: window.location.originは`capacitor://localhost`等の
 * カスタムスキームになり、実サーバーの意味を持たない。ビルド時に注入した固定オリジンを使う。
 * VITE_NATIVE_API_ORIGINは未指定ならPreview Workerを指す（今回のVer.6 PreviewはこれでOK。
 * 本番へ載せる判断が出た時点で、ビルドコマンドにVITE_NATIVE_API_ORIGIN=<本番URL>を渡すだけで
 * 差し替えられ、このファイル・呼び出し元のコードは一切変更不要）。
 */
const DEFAULT_NATIVE_API_ORIGIN = 'https://ver6-dopagaki-game.tiger-taiga-55555.workers.dev'

export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform()
}

/** https(s)://形式のAPIオリジン（共有URL生成・fetch呼び出しに使う）。 */
export function getApiOrigin(): string {
  if (isNativePlatform()) {
    return import.meta.env.VITE_NATIVE_API_ORIGIN || DEFAULT_NATIVE_API_ORIGIN
  }
  return window.location.origin
}

/** ws(s)://形式のWebSocketオリジン。 */
export function getWsOrigin(): string {
  return getApiOrigin().replace(/^http/, 'ws')
}
