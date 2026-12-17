import type { BattleHomeDict } from './battleHome'

export const battleHomeKo: BattleHomeDict = {
  worldBattleButton: '🌐 세계 대전',
  worldBattleDescription: '모르는 플레이어와 랜덤 매칭 ・',
  worldBattleRuleLabel: '대전 규칙: DOPA RUSH',
  currentlyParticipatingLabel: (n) => `현재 ${n}명 참가 중`,
  friendBattleButton: '🤝 친구와 대전',
  friendBattleDescription: '최대 8명이 모여 몇 번이든 대전',
}
