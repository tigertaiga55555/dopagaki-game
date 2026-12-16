/** [i18n再監査ラウンド] AchievementUnlockBanner.tsxのバナーチュートリアル文言(称号名自体はt.achievementText等から取得済み)。 */
export interface AchievementUnlockBannerDict {
  multipleUnlockedLabel: (count: number) => string
  checkOnAchievementScreenNote: string
  secretTitleUnlockedLabel: string
  titleUnlockedLabel: string
}
