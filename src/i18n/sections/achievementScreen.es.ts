import type { AchievementScreenDict } from './achievementScreen'

export const achievementScreenEs: AchievementScreenDict = {
  battleModeLabel: {
    worldBattle: 'Batalla mundial',
    friendBattle: 'Batalla de amigos',
  },
  slotShortLabel: {
    main: 'Principal',
    sub1: 'Secundario 1',
    sub2: 'Secundario 2',
  },
  equippedInSlot: (slotLabel) => `Equipado (${slotLabel})`,
  equipButton: 'Equipar',
}
