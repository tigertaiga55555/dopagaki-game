import type { CrimeRecordDict } from './crimeRecord'

export const crimeRecordKo: CrimeRecordDict = {
  comboLostToNoPress: (combo) => `${combo}콤보를 페이크에 빼앗겼다`,
  noPressFails: (total, fails) => `"누르지 마"를 ${total}번 중 ${fails}번 눌렀습니다`,
  maxTapsInOneSecond: (taps) => `1초에 ${taps}번 탭`,
  fastestReaction: (sec) => `최속 반응 ${sec}초`,
  maxCombo: (combo) => `최대 COMBO ${combo}`,
  earlyPress: (count) => `GO/SKIP를 기다리지 못하고 ${count}번 먼저 눌렀습니다`,
  overPress: (count) => `지정 횟수를 ${count}번 초과해서 눌렀습니다`,
  stopAt100: (stopped) => `100에서 멈춰라 → ${stopped}에서 정지했습니다`,
  notificationClearRed: (count, sec) => `빨간 알림 ${count}개를 ${sec}초 만에 전부 지움`,
  sequenceTap: (sec) => `1→4를 ${sec}초 만에 처리`,
  findTarget: (icon, sec) => `${icon} 발견: ${sec}초`,
  releaseZoneOver: (ms) => `초록 존을 ${ms}ms 초과`,
  shortVideoSkip: (sec) => `쇼트 영상 3개를 ${sec}초 만에 스킵`,
  colorWordFooled: (count) => `글자 색에 ${count}번 속았습니다`,
  notifRush: (count, sec) => `알림 ${count}개를 ${sec}초 만에 전부 지움`,
  rapidStopRedTaps: (count) => `STOP 중에 ${count}번 눌렀습니다`,
}
