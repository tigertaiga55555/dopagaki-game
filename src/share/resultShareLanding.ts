import { isNativePlatform } from '../config/apiOrigin'
import { isIOS } from '../utils/platform'

export type ShareLandingDestination = { kind: 'web' } | { kind: 'ios-app-or-web-choice'; appStoreUrl: string }

/**
 * [第2回post-QA統合ラウンド P1-9] CEO決定（Plan B）: 共有リンク（/s/:id・/challenge/:id）を
 * 開いた瞬間に「どこへ連れて行くか」を決める、唯一の差し込み点。
 *
 * 重要な前提（正直に書く）: iOS（Universal Links、worker/appleAppSiteAssociation.ts）が
 * 実際にアプリへ直接ジャンプするのは、タップされた文脈がApple自身の信頼する経路
 * （Safari・Messages・Mail等）の場合だけ——Xの インアプリブラウザ等の多くのサードパーティ
 * ブラウザは、既知の仕様としてUniversal Linksの発火自体を抑制し、常にその場のWebView内で
 * 開いてしまう。つまりこの関数（＝Webページ自体のJS）が実際に実行されている時点で、
 * 「Universal Linksが発火しなかった」ことは確定しているが、その原因が「アプリ未インストール」
 * なのか「インストール済みだが文脈的にUniversal Linksが抑制された」なのかは、Web側の
 * JSから確実に見分ける方法が無い（iOS Safariの制約）。この2つを無理に判別しようとする
 * カスタムスキームの「起動を試みて失敗を検知する」方式は不安定なため採用しない——
 * 迷わず常に「アプリで開く(App Store)」「このままWebで見る」の2択を正直に提示する
 * （CEO指示の文言どおり）。「アプリで開く」はApp Store側のURLを開くだけ——既にインストール
 * 済みならApp Store自体が「開く」ボタンを出すので、ここで独自にインストール判定をする
 * 必要が無い。
 *
 * App Store URLは本番未公開の間は存在しない（CEOがApp Store審査・公開を終えるまでは
 * 実在するURLが無い）ため、VITE_APP_STORE_URLが未設定の間は常に{kind:'web'}を返し、
 * 既存のWeb表示（screens/ResultShareLandingScreen.tsx等）へそのままフォールスルーする
 * ——config/dopaPassConfig.tsのVITE_DOPA_PASS_RELEASE_AT_ISOと同じ「ビルド時env変数、
 * 未設定時は安全なデフォルト」方式。CEOが実際のApp Store URLを確定させたら、この1つの
 * env変数を設定するだけで、iOS訪問者には自動的に2択の選択画面が出るようになる
 * （呼び出し側のコード変更は不要）。
 */
function readEnv(key: string): string | undefined {
  const value = (import.meta.env as Record<string, string | undefined>)[key]
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined
}

export function getAppStoreUrl(): string | undefined {
  return readEnv('VITE_APP_STORE_URL')
}

export function resolveShareLandingDestination(): ShareLandingDestination {
  const appStoreUrl = getAppStoreUrl()
  /**
   * [第2回post-QA統合ラウンド #223 横断監査で発見] isNativePlatform()のガードが
   * 無いと、VITE_APP_STORE_URLを設定した後（本番公開後）、既にインストール済みの
   * ネイティブアプリ自身がUniversal Links経由で/s/:id・/challenge/:idへ遷移してきた
   * 場合にもこの2択（「アプリで開く」/「このままWebで見る」）を出してしまう——
   * 既にアプリの中にいる人に「アプリで開きますか？」と聞く、壊れたUXになる。
   * この画面はSafari/サードパーティブラウザ上のWeb訪問者専用であるべきなので、
   * ネイティブ実行中は常にkind:webへフォールスルーする。
   */
  if (appStoreUrl && isIOS() && !isNativePlatform()) return { kind: 'ios-app-or-web-choice', appStoreUrl }
  return { kind: 'web' }
}
