import type { RushResultDict } from './rushResult'

export const rushResultEn: RushResultDict = {
  newBestBanner: '🎉 New best!',
  currentLabel: 'This run',
  bestLabel: 'Best',
  limitBreakChallengeLabel: '⚡ LIMIT BREAK CHALLENGE ⚡',
  statLabels:   {
    dopaPercent: 'DOPA%',
    maxCombo: 'MAX COMBO',
    fastestReaction: 'Fastest reaction',
    accuracy: 'Accuracy',
    crimeRecord: 'Your rap sheet',
  },
  retryLabel: (percent) => {
    if (percent > 100) return 'Break the limit'
    if (percent === 100) return 'Push further'
    if (percent >= 99) return 'Revenge'
    if (percent >= 90) return 'One more time'
    return 'Reach 100%'
  },
  sendChallengeButton: '⚔️ Send a challenge',
  shareText: (percent, typeName) => `Reached a DOPA score of ${percent}%. ${typeName}. How far can you go?`,
  statusLine:   {
    absoluteClear: 'Reached 500%. Not human anymore.',
    aimFor500: 'Aim for 500%.',
    perfectClear: 'Fully cleared.',
    oneMoreQuestion: 'One more question. Can you reach 200%?',
    aimFor200: 'Can you reach 200%?',
    aimForFinal: 'Can you reach FINAL?',
    aimFor100: 'Can you reach 100%?',
  },
}
