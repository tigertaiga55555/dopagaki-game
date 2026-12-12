import type { AchievementScreenDict } from './achievementScreen'

export const achievementScreenZhHans: AchievementScreenDict = {
  battleModeLabel: {
    worldBattle: '世界对战',
    friendBattle: '好友对战',
  },
  slotShortLabel: {
    main: '主要',
    sub1: '副1',
    sub2: '副2',
  },
  equippedInSlot: (slotLabel) => `装备中(${slotLabel})`,
  equipButton: '装备',
}
