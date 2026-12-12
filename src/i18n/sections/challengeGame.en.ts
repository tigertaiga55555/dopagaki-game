import type { ChallengeGameDict } from './challengeGame'

export const challengeGameEn: ChallengeGameDict = {
  play: {
    topLabel: 'Limit Break Challenge',
    checkpointSecured: (percent) => `CHECKPOINT ${percent}% secured`,
    checkpoint300Hint: 'Underline flip, up to 2 spots—',
    checkpoint400Hint: 'From here, 1 MISS ends the run. 100% to go—',
    finalQuestionHint: 'One question left',
  },
  intro: {
    nextButton: 'Next',
    startButton: 'Take On 500%',
    page1: {
      beyondTagline: 'Beyond 200%',
      coreRuleLine1: 'Words that are underlined',
      coreRuleLine2: 'mean the opposite',
      exampleLabel: 'Example question',
      exampleBefore: 'Press the ',
      exampleHighlighted: 'biggest',
      exampleAfter: ' number',
      exampleAnswer: `Actually, the correct answer is the "smallest number"`,
      noUnderlineRule: 'Words without an underline are read exactly as written.',
      judgeEachTime: 'Every single time, spotting the underline is the heart of this challenge.',
    },
    page2: {
      heading: 'Rules by Tier',
      tier1: {
        range: '200–299%',
        title: '1 underline flip',
        detail: 'Exactly one spot in the question flips (some have no flip at all)',
      },
      tier2: {
        range: '300–399%',
        title: 'Up to 2 underline flips',
        detail: "CHECKPOINT 300% — you'll never drop below 300% again",
      },
      tier3: {
        range: '400–499%',
        title: 'Multiple conditions + underline flip',
        detail: "CHECKPOINT 400% — you'll never drop below 400% again",
      },
      tier4: {
        range: '500%',
        title: 'ABSOLUTE CLEAR',
        detail: 'Perfect clear. The highest point in the game.',
      },
    },
    page3: {
      heading: 'MISS Rules',
      missPenalty: (percent) => `MISS −${percent}%`,
      tier3Rule: '1 MISS ends it — drop to 400%',
      footer: (gainPercent) => `Each correct answer adds +${gainPercent}%. Once a checkpoint is locked in, you'll never drop below it.`,
    },
  },
}
