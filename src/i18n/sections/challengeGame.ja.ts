import type { ChallengeGameDict } from './challengeGame'

export const challengeGameJa: ChallengeGameDict = {
  play: {
    topLabel: '限界突破チャレンジ',
    checkpointSecured: (percent) => `CHECKPOINT ${percent}% 確保済み`,
    checkpoint300Hint: '下線反転、最大2箇所——',
    checkpoint400Hint: 'ここから1 MISSで終了。あと100%——',
    finalQuestionHint: 'あと1問',
  },
  intro: {
    nextButton: '次へ',
    startButton: '500%に挑戦する',
    page1: {
      beyondTagline: '200%の先へ',
      coreRuleLine1: '下線が引かれた言葉は',
      coreRuleLine2: '反対の意味で読め',
      exampleLabel: '問題文の例',
      exampleBefore: '一番 ',
      exampleHighlighted: '大きい',
      exampleAfter: ' 数字を押せ',
      exampleAnswer: '実際は「一番小さい数字」を押すのが正解',
      noUnderlineRule: '下線がない言葉は、そのまま文章どおりに読む。',
      judgeEachTime: '毎回、下線があるかどうかを見極めるのがこのチャレンジの核心。',
    },
    page2: {
      heading: '段階別ルール',
      tier1: {
        range: '200〜299%',
        title: '下線反転 1箇所',
        detail: '問題文のどこか1箇所だけが反転する（反転なしも混在）',
      },
      tier2: {
        range: '300〜399%',
        title: '下線反転 最大2箇所',
        detail: 'CHECKPOINT 300% — 以後300%を二度と下回らない',
      },
      tier3: {
        range: '400〜499%',
        title: '複数条件＋下線反転',
        detail: 'CHECKPOINT 400% — 以後400%を二度と下回らない',
      },
      tier4: {
        range: '500%',
        title: 'ABSOLUTE CLEAR',
        detail: '完全クリア。ゲーム最高到達点',
      },
    },
    page3: {
      heading: 'MISSのルール',
      missPenalty: (percent) => `MISS −${percent}%`,
      tier3Rule: '1 MISSで終了・400%へ',
      footer: (gainPercent) => `正解するたびに+${gainPercent}%。一度確保したチェックポイントを下回ることは絶対にない。`,
    },
  },
}
