import type { ChallengeGameDict } from './challengeGame'

export const challengeGameZhHant: ChallengeGameDict = {
  play: {
    topLabel: '極限突破挑戰',
    checkpointSecured: (percent) => `CHECKPOINT ${percent}% 已確保`,
    checkpoint300Hint: '底線反轉，最多2處——',
    checkpoint400Hint: '從這裡起，1次MISS即結束。還剩100%——',
    finalQuestionHint: '還剩1題',
  },
  intro: {
    nextButton: '下一步',
    startButton: '挑戰500%',
    page1: {
      beyondTagline: '超越200%',
      coreRuleLine1: '帶底線的詞語',
      coreRuleLine2: '要反著讀',
      exampleLabel: '題目範例',
      exampleBefore: '按最',
      exampleHighlighted: '大',
      exampleAfter: '的數字',
      exampleAnswer: '其實正確答案是「最小的數字」',
      noUnderlineRule: '沒有底線的詞語，依字面意思讀。',
      judgeEachTime: '每一次判斷有沒有底線，就是這個挑戰的核心。',
    },
    page2: {
      heading: '分級規則',
      tier1: {
        range: '200~299%',
        title: '底線反轉 1處',
        detail: '題目中只有1處會反轉（也會混有不反轉的情況）',
      },
      tier2: {
        range: '300~399%',
        title: '底線反轉 最多2處',
        detail: 'CHECKPOINT 300% — 此後絕不會再低於300%',
      },
      tier3: {
        range: '400~499%',
        title: '多重條件+底線反轉',
        detail: 'CHECKPOINT 400% — 此後絕不會再低於400%',
      },
      tier4: {
        range: '500%',
        title: 'ABSOLUTE CLEAR',
        detail: '完全通關。遊戲最高點。',
      },
    },
    page3: {
      heading: 'MISS 規則',
      missPenalty: (percent) => `MISS −${percent}%`,
      tier3Rule: '1次MISS即結束，降回400%',
      footer: (gainPercent) => `每答對一題 +${gainPercent}%。一旦確保的CHECKPOINT，絕不會再跌破。`,
    },
  },
}
