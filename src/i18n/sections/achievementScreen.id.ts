import type { AchievementScreenDict } from './achievementScreen'

export const achievementScreenId: AchievementScreenDict = {
  battleModeLabel: {
    worldBattle: 'Pertarungan Dunia',
    friendBattle: 'Pertarungan Teman',
  },
  slotShortLabel: {
    main: 'Utama',
    sub1: 'Sub 1',
    sub2: 'Sub 2',
  },
  equippedInSlot: (slotLabel) => `Terpasang (${slotLabel})`,
  equipButton: 'Pasang',
}
