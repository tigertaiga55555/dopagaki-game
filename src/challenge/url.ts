import { getApiOrigin } from '../config/apiOrigin'

/**
 * Ver.6 Phase 5.2（Challenge機能完成）: Challenge URLの形式を1箇所に集約する。
 *
 * 本番（dopagakigame.com）ではまだChallenge機能のWorker APIが存在しないため、
 * 既存のシェア機能（utils/share.ts）のようにV4_SHARE_URL（本番URL固定）は使わず、
 * Web上ではwindow.location.origin（= 現在実際に動いているCloudflare Preview URL）を使う。
 * これにより、Preview環境でだけ正しく動くURLを共有する、という今回の制約を自然に満たす。
 *
 * 次フェーズ（iOS化ラウンド）: iOSネイティブ（Capacitor WebView）ではoriginが
 * capacitor://localhost等の無意味な値になるため、config/apiOrigin.tsが固定の実オリジンへ
 * 切り替える（Web側の挙動はここでは一切変えない）。
 */
const CHALLENGE_PATH_PREFIX = '/challenge/'

export function buildChallengeUrl(challengeId: string): string {
  return `${getApiOrigin()}${CHALLENGE_PATH_PREFIX}${challengeId}`
}

/**
 * [シェアリンクのアプリ誘導導線 完成ラウンド] pathnameを直接受け取る純粋版。
 * window.location（Web上での初回読み込み時のみ意味を持つ）だけでなく、iOSネイティブで
 * Universal Links経由のappUrlOpenイベント（@capacitor/app、App.tsx参照）から渡される
 * 任意のURL文字列をパースした結果にも同じ判定ロジックを使い回すために分離した。
 */
export function extractChallengeIdFromPath(pathname: string): string | null {
  if (!pathname.startsWith(CHALLENGE_PATH_PREFIX)) return null
  const id = pathname.slice(CHALLENGE_PATH_PREFIX.length).replace(/\/+$/, '')
  return id.length > 0 ? decodeURIComponent(id) : null
}

/** 現在のURL（pathname）がChallenge受信ページなら、そのchallengeIdを返す。それ以外はnull。 */
export function extractChallengeIdFromLocation(): string | null {
  return extractChallengeIdFromPath(window.location.pathname)
}
