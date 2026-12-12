import type { ChallengeGameDict } from './challengeGame'

export const challengeGameKo: ChallengeGameDict = {
  play: {
    topLabel: '한계 돌파 챌린지',
    checkpointSecured: (percent) => `CHECKPOINT ${percent}% 확보 완료`,
    checkpoint300Hint: '밑줄 반전, 최대 2곳——',
    checkpoint400Hint: '지금부터 MISS 1번이면 종료. 100% 남음——',
    finalQuestionHint: '1문제 남음',
  },
  intro: {
    nextButton: '다음',
    startButton: '500% 도전하기',
    page1: {
      beyondTagline: '200%를 넘어서',
      coreRuleLine1: '밑줄이 그어진 단어는',
      coreRuleLine2: '반대 의미로 읽어라',
      exampleLabel: '문제 예시',
      exampleBefore: '가장 ',
      exampleHighlighted: '큰',
      exampleAfter: ' 숫자를 눌러라',
      exampleAnswer: `사실 정답은 '가장 작은 숫자'다`,
      noUnderlineRule: '밑줄이 없는 단어는 문장 그대로 읽는다.',
      judgeEachTime: '매번 밑줄이 있는지 가려내는 것이 이 챌린지의 핵심이다.',
    },
    page2: {
      heading: '단계별 규칙',
      tier1: {
        range: '200~299%',
        title: '밑줄 반전 1곳',
        detail: '문제문 중 한 곳만 반전된다(반전 없는 경우도 섞여 있음)',
      },
      tier2: {
        range: '300~399%',
        title: '밑줄 반전 최대 2곳',
        detail: 'CHECKPOINT 300% — 이후 300% 밑으로 절대 안 내려감',
      },
      tier3: {
        range: '400~499%',
        title: '복수 조건 + 밑줄 반전',
        detail: 'CHECKPOINT 400% — 이후 400% 밑으로 절대 안 내려감',
      },
      tier4: {
        range: '500%',
        title: 'ABSOLUTE CLEAR',
        detail: '완전 클리어. 게임 최고 도달점.',
      },
    },
    page3: {
      heading: 'MISS 규칙',
      missPenalty: (percent) => `MISS −${percent}%`,
      tier3Rule: 'MISS 1번이면 종료·400%로',
      footer: (gainPercent) => `정답을 맞힐 때마다 +${gainPercent}%. 한 번 확보한 체크포인트 밑으로는 절대 안 내려간다.`,
    },
  },
}
