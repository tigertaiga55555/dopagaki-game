import type { RushResultDict } from './rushResult'

export const rushResultKo: RushResultDict = {
  newBestBanner: '🎉 자기 최고 기록 경신!',
  currentLabel: '이번',
  bestLabel: '자기 최고',
  limitBreakChallengeLabel: '⚡ 한계 돌파 챌린지 ⚡',
  statLabels:   {
    dopaPercent: 'DOPA도',
    maxCombo: '최대 COMBO',
    fastestReaction: '최속 반응',
    accuracy: '정답률',
    crimeRecord: '당신의 범행 기록',
  },
  retryLabel: (percent) => {
    if (percent > 100) return '한계 돌파하기'
    if (percent === 100) return '그 너머로'
    if (percent >= 99) return '리벤지'
    if (percent >= 90) return '한 번 더'
    return '100%까지 가기'
  },
  sendChallengeButton: '⚔️ 도전장 보내기',
  shareText: (percent, typeName) => `DOPA도 ${percent}%까지 도달. ${typeName}. 당신은 몇 %까지 갈 수 있나요?`,
  statusLine:   {
    absoluteClear: '500% 도달. 이미 인간이 아니다.',
    aimFor500: '500%를 노려라.',
    perfectClear: '완전 공략.',
    oneMoreQuestion: '한 문제만 더. 200% 갈 수 있을까?',
    aimFor200: '200%까지 갈 수 있을까?',
    aimForFinal: 'FINAL까지 도달할 수 있을까?',
    aimFor100: '100% 갈 수 있을까?',
  },
}
