import type { AchievementScreenDict } from './achievementScreen'

export const achievementScreenKo: AchievementScreenDict = {
  battleModeLabel: {
    worldBattle: '월드 배틀',
    friendBattle: '친구 대결',
  },
  slotShortLabel: {
    main: '메인',
    sub1: '서브1',
    sub2: '서브2',
  },
  equippedInSlot: (slotLabel) => `장착 중(${slotLabel})`,
  equipButton: '장착하기',
}
