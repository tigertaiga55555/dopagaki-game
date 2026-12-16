import type { ResultShareDict } from './resultShare'

export const resultShareJa: ResultShareDict = {
  challengeCreatingLabel: '挑戦状を作成中…',
  challengeInfoAriaLabel: '挑戦状とは？',
  challengeCreateFailedToast: '挑戦状の作成に失敗しました。もう一度お試しください。',
  xShareButton: '𝕏 結果をシェア',
  shareRewardRemainingLabel: (count) => `シェアで+1 Heart（本日あと${count}回）`,
  shareRewardClaimedLabel: '本日のHeart報酬は受取済み',
  webShareButton: '結果を共有',
  webShareUnsupportedCopiedToast: '共有に非対応の環境のため、テキストとURLをコピーしました',
  webShareFailedToast: '共有に失敗しました。もう一度お試しください。',
}
