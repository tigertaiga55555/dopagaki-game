import type { ResultShareDict } from './resultShare'

export const resultShareZhHans: ResultShareDict = {
  challengeCreatingLabel: '正在创建挑战书…',
  challengeInfoAriaLabel: '什么是挑战书？',
  challengeCreateFailedToast: '创建挑战书失败，请重试。',
  xShareButton: '𝕏 分享结果',
  shareRewardRemainingLabel: (count) => `分享获得+1 Heart（今日还剩${count}次）`,
  shareRewardClaimedLabel: '今日的Heart奖励已领取',
  webShareButton: '分享结果',
  webShareUnsupportedCopiedToast: '当前环境不支持分享，已复制文本和链接',
  webShareFailedToast: '分享失败，请重试。',
}
