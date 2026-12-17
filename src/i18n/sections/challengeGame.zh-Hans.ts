import type { ChallengeGameDict } from './challengeGame'

export const challengeGameZhHans: ChallengeGameDict = {
  play: {
    topLabel: '极限突破挑战',
    checkpointSecured: (percent) => `CHECKPOINT ${percent}% 已确保`,
    checkpoint300Hint: '下划线反转，最多2处——',
    checkpoint400Hint: '从这里起，1次MISS即结束。还剩100%——',
    finalQuestionHint: '还剩1题',
  },
  intro: {
    nextButton: '下一步',
    startButton: '挑战500%',
    page1: {
      beyondTagline: '超越200%',
      coreRuleLine1: '带下划线的词语',
      coreRuleLine2: '要反着读',
      exampleLabel: '题目示例',
      exampleBefore: '按最',
      exampleHighlighted: '大',
      exampleAfter: '的数字',
      exampleAnswer: '其实正确答案是「最小的数字」',
      noUnderlineRule: '没有下划线的词语，按字面意思读。',
      judgeEachTime: '每一次判断有没有下划线，就是这个挑战的核心。',
    },
    page2: {
      heading: '分级规则',
      tier1: {
        range: '200~299%',
        title: '下划线反转 1处',
        detail: '题目中只有1处会反转（也会混有不反转的情况）',
      },
      tier2: {
        range: '300~399%',
        title: '下划线反转 最多2处',
        detail: 'CHECKPOINT 300% — 此后绝不会再低于300%',
      },
      tier3: {
        range: '400~499%',
        title: '多重条件+下划线反转',
        detail: 'CHECKPOINT 400% — 此后绝不会再低于400%',
      },
      tier4: {
        range: '500%',
        title: 'ABSOLUTE CLEAR',
        detail: '完全通关。游戏最高点。',
      },
    },
    page3: {
      heading: 'MISS 规则',
      missPenalty: (percent) => `MISS −${percent}%`,
      tier3Rule: '1次MISS即结束，降回400%',
      footer: (gainPercent) => `每答对一题 +${gainPercent}%。一旦确保的CHECKPOINT，绝不会再跌破。`,
    },
  },
}
