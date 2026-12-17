import type { ResultCommentDict } from './resultComment'

export const resultCommentEn: ResultCommentDict = {
  nearMissOne: 'Just 1% short.',
  nearMissClose: 'So close to 100%.',
  over100: "Feels like I saw something I shouldn't have.",
  exactly100: 'Did you really hit 100%...?',
  great: 'Pretty resistant to stimulation.',
  good: 'A solid DOPA score.',
  okay: 'A decent start.',
  default: "Probably not even trying yet.",
  finalTrialCleared200: 'Not a single miss — fully cleared the game.',
  finalTrialZeroCleared: 'Opened the door to FINAL DOPA TRIAL, and collapsed right there.',
  finalTrialProgress: (trialsCleared) => `FINAL DOPA TRIAL — reached ${trialsCleared} / 16, and collapsed there.`,
  challenge500Cleared: "Cleared everything beyond 200%. There's no going back.",
  challenge500Floor400: 'Broke through the 400% wall, and hit your limit there.',
  challenge500Floor300: 'Broke through the 300% wall, and hit your limit there.',
  challenge500Floor200: 'Challenged beyond 200%, and hit your limit there.',
}
