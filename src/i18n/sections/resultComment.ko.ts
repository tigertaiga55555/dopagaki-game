import type { ResultCommentDict } from './resultComment'

export const resultCommentKo: ResultCommentDict = {
  nearMissOne: '딱 1%가 모자랐습니다.',
  nearMissClose: '100%까지 조금 남았습니다.',
  over100: '보면 안 될 것을 본 것 같다.',
  exactly100: '정말로 100%를 달성한 거야……?',
  great: '자극에 꽤 강하다.',
  good: '제법인 DOPA도.',
  okay: '그럭저럭 괜찮은 출발.',
  default: '아직 진심을 다하지 않은 게 분명하다.',
  finalTrialCleared200: '한 번의 미스도 없이, 완전히 게임을 공략했다.',
  finalTrialZeroCleared: 'FINAL DOPA TRIAL의 문을 열었지만, 그 너머에서 힘이 다했다.',
  finalTrialProgress: (trialsCleared) => `FINAL DOPA TRIAL ${trialsCleared} / 16까지 도달했지만, 그곳에서 힘이 다했다.`,
  challenge500Cleared: '200% 너머에 있는 모든 것을 공략했다. 이제 돌아갈 수 없다.',
  challenge500Floor400: '400%의 벽을 넘어, 그곳에서 한계를 맞이했다.',
  challenge500Floor300: '300%의 벽을 넘어, 그곳에서 한계를 맞이했다.',
  challenge500Floor200: '200% 너머에 도전했고, 그곳에서 한계를 맞이했다.',
}
