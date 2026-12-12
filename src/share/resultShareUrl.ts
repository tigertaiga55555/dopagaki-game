import { getApiOrigin } from '../config/apiOrigin'

/**
 * 次フェーズ（ゲーム機能クローズラウンド、item 61-66）: 結果シェアURLの形式を1箇所に
 * 集約する。challenge/url.ts・battle/privateRoomUrl.tsと完全に同じ方針
 * （Web上ではwindow.location.originを使う——Preview環境でだけ正しく動くURLを共有する
 * 制約を自然に満たす。iOSネイティブではconfig/apiOrigin.tsが固定オリジンへ切り替える）
 * だが、パスは別（/s/:id）にする。
 *
 * ユーザー指示どおり、Challenge URL（「この記録を超えろ」という対戦の誘い）とは
 * 意味が異なる——結果シェアURLは「この結果を見て／ゲームを知って」という認知獲得用の
 * 別導線のため、/challenge/:idとは完全に別ルートにする。
 */
const RESULT_SHARE_PATH_PREFIX = '/s/'

export function buildResultShareUrl(resultId: string): string {
  return `${getApiOrigin()}${RESULT_SHARE_PATH_PREFIX}${resultId}`
}

/**
 * [シェアリンクのアプリ誘導導線 完成ラウンド] pathnameを直接受け取る純粋版。
 * window.location（Web上での初回読み込み時のみ意味を持つ）だけでなく、iOSネイティブで
 * Universal Links経由のappUrlOpenイベント（@capacitor/app、App.tsx参照）から渡される
 * 任意のURL文字列をパースした結果にも同じ判定ロジックを使い回すために分離した。
 */
export function extractResultShareIdFromPath(pathname: string): string | null {
  if (!pathname.startsWith(RESULT_SHARE_PATH_PREFIX)) return null
  const id = pathname.slice(RESULT_SHARE_PATH_PREFIX.length).replace(/\/+$/, '')
  return id.length > 0 ? decodeURIComponent(id) : null
}

/** 現在のURL（pathname）が結果シェアの着地ページなら、そのresultId（=payloadそのもの）を返す。 */
export function extractResultShareIdFromLocation(): string | null {
  return extractResultShareIdFromPath(window.location.pathname)
}
