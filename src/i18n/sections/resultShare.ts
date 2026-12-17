/**
 * [i18n再監査ラウンド] ResultScreen.tsx / EndlessResultScreen.tsxで共通の「挑戦状を送る／
 * Xでシェア／結果を共有」ツールバーの文言(前回ラウンドで取りこぼしていた箇所)。
 */
export interface ResultShareDict {
  challengeCreatingLabel: string
  challengeInfoAriaLabel: string
  challengeCreateFailedToast: string
  xShareButton: string
  shareRewardRemainingLabel: (count: number) => string
  shareRewardClaimedLabel: string
  webShareButton: string
  webShareUnsupportedCopiedToast: string
  webShareFailedToast: string
}
