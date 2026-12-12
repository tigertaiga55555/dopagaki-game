import type { AchievementScreenDict } from './achievementScreen'

export const achievementScreenEn: AchievementScreenDict = {
  battleModeLabel: {
    worldBattle: 'World Battle',
    friendBattle: 'Friend Battle',
  },
  slotShortLabel: {
    main: 'Main',
    sub1: 'Sub 1',
    sub2: 'Sub 2',
  },
  equippedInSlot: (slotLabel) => `Equipped (${slotLabel})`,
  equipButton: 'Equip',
}
