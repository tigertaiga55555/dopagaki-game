import type { CrimeRecordDict } from './crimeRecord'

export const crimeRecordZhHans: CrimeRecordDict = {
  comboLostToNoPress: (combo) => `${combo}COMBO败给了假动作`,
  noPressFails: (total, fails) => `「禁止按」共${total}次中按了${fails}次`,
  maxTapsInOneSecond: (taps) => `1秒内点击${taps}次`,
  fastestReaction: (sec) => `最快反应 ${sec}秒`,
  maxCombo: (combo) => `最大COMBO ${combo}`,
  earlyPress: (count) => `没能等到GO/SKIP就\n抢按了${count}次`,
  overPress: (count) => `超过指定次数按了${count}次`,
  stopAt100: (stopped) => `100处停止→实际在${stopped}处停止`,
  notificationClearRed: (count, sec) => `${sec}秒内清空${count}个红色通知`,
  sequenceTap: (sec) => `${sec}秒内处理完1→4`,
  findTarget: (icon, sec) => `${sec}秒内发现${icon}`,
  releaseZoneOver: (ms) => `绿色区域超出了${ms}ms`,
  shortVideoSkip: (sec) => `${sec}秒内跳过3条短视频`,
  colorWordFooled: (count) => `被文字颜色骗了${count}次`,
  notifRush: (count, sec) => `${sec}秒内清空${count}个通知`,
  rapidStopRedTaps: (count) => `STOP期间按了${count}次`,
}
