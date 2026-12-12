import type { AchievementScreenDict } from './achievementScreen'

export const achievementScreenJa: AchievementScreenDict = {
  battleModeLabel: {
    worldBattle: '世界対戦',
    friendBattle: 'フレンド対戦',
  },
  slotShortLabel: {
    main: 'メイン',
    sub1: 'サブ1',
    sub2: 'サブ2',
  },
  equippedInSlot: (slotLabel) => `装備中（${slotLabel}）`,
  equipButton: '装備する',
}
