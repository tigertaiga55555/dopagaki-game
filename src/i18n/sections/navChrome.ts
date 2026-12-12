/**
 * [多言語対応ラウンド] 共有ナビゲーション帯（NavBar/BackButton）とアプリ全体のクラッシュ
 * フォールバック（ErrorBoundary）向けの文言。「戻る」「キャンセル」等、dictionary.tsの
 * commonと意味が重複するものはここに置かず、呼び出し側でt.common.*を直接使う
 * （NavBarの「戻る」ボタン本体・BackButtonのデフォルトlabel等）。ここに残すのは、
 * common既存キーでは表現できない、本エリア固有の文言だけ。
 */
export interface NavChromeDict {
  /** NavBarのホームボタンの可視テキスト（「ホーム」）。 */
  homeLabel: string
  /**
   * NavBarのホームボタンのaria-label（「ホームへ戻る」）。ErrorBoundaryのクラッシュ画面の
   * 「ホームへ戻る」ボタンの可視テキストにも同じ文言を再利用する（意味が完全に同一のため）。
   */
  homeAriaLabel: string
  /**
   * BackButtonのaria-labelテンプレート（「{label}へ戻る」）。labelは呼び出し側から渡される
   * 既に翻訳済みの単語（例: 「戻る」「キャンセル」）——語順が言語ごとに異なるため関数にする。
   */
  backAriaLabel: (label: string) => string
  /** ErrorBoundaryのクラッシュ画面の見出し（「問題が発生しました」）。 */
  crashTitle: string
  /** ErrorBoundaryのクラッシュ画面の本文。 */
  crashMessage: string
}
