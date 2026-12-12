import type { NavChromeDict } from './navChrome'

export const navChromeJa: NavChromeDict = {
  homeLabel: 'ホーム',
  homeAriaLabel: 'ホームへ戻る',
  backAriaLabel: (label) => `${label}へ戻る`,
  crashTitle: '問題が発生しました',
  crashMessage: 'アプリの表示中に予期しないエラーが発生しました。お手数ですが、最初からやり直してください。',
}
