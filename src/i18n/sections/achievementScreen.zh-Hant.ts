import type { AchievementScreenDict } from './achievementScreen'

export const achievementScreenZhHant: AchievementScreenDict = {
  battleModeLabel: {
    worldBattle: '世界對戰',
    friendBattle: '好友對戰',
  },
  slotShortLabel: {
    main: '主要',
    sub1: '副1',
    sub2: '副2',
  },
  equippedInSlot: (slotLabel) => `裝備中(${slotLabel})`,
  equipButton: '裝備',
}
