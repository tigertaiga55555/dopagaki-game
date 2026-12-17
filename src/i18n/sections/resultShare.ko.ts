import type { ResultShareDict } from './resultShare'

export const resultShareKo: ResultShareDict = {
  challengeCreatingLabel: '도전장 작성 중…',
  challengeInfoAriaLabel: '도전장이란?',
  challengeCreateFailedToast: '도전장 작성에 실패했습니다. 다시 시도해 주세요.',
  xShareButton: '𝕏 결과 공유',
  shareRewardRemainingLabel: (count) => `공유하고 +1 Heart (오늘 ${count}회 남음)`,
  shareRewardClaimedLabel: '오늘의 Heart 보상을 이미 받았습니다',
  webShareButton: '결과 공유',
  webShareUnsupportedCopiedToast: '공유를 지원하지 않는 환경이라 텍스트와 링크를 복사했습니다',
  webShareFailedToast: '공유에 실패했습니다. 다시 시도해 주세요.',
}
