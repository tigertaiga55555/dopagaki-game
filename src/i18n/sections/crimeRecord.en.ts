import type { CrimeRecordDict } from './crimeRecord'

export const crimeRecordEn: CrimeRecordDict = {
  comboLostToNoPress: (combo) => `Lost a ${combo}-combo to a fake`,
  noPressFails: (total, fails) => `Pressed "Don't Press" ${fails} out of ${total} times`,
  maxTapsInOneSecond: (taps) => `${taps} taps in 1 second`,
  fastestReaction: (sec) => `Fastest reaction: ${sec}s`,
  maxCombo: (combo) => `Max combo: ${combo}`,
  earlyPress: (count) => `Jumped the gun on GO/SKIP ${count} times`,
  overPress: (count) => `Overshot the target count by ${count}`,
  stopAt100: (stopped) => `Told to stop at 100 → stopped at ${stopped}`,
  notificationClearRed: (count, sec) => `Cleared ${count} red notifications in ${sec}s`,
  sequenceTap: (sec) => `Tapped 1→4 in ${sec}s`,
  findTarget: (icon, sec) => `Found ${icon} in ${sec}s`,
  releaseZoneOver: (ms) => `Overshot the green zone by ${ms}ms`,
  shortVideoSkip: (sec) => `Skipped 3 short videos in ${sec}s`,
  colorWordFooled: (count) => `Fooled by the text color ${count} times`,
  notifRush: (count, sec) => `Cleared ${count} notifications in ${sec}s`,
  rapidStopRedTaps: (count) => `Tapped ${count} times during STOP`,
}
