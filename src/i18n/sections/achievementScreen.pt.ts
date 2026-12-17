import type { AchievementScreenDict } from './achievementScreen'

export const achievementScreenPt: AchievementScreenDict = {
  battleModeLabel: {
    worldBattle: 'Batalha mundial',
    friendBattle: 'Batalha de amigos',
  },
  slotShortLabel: {
    main: 'Principal',
    sub1: 'Secundário 1',
    sub2: 'Secundário 2',
  },
  equippedInSlot: (slotLabel) => `Equipado (${slotLabel})`,
  equipButton: 'Equipar',
}
