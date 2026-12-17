import type { CrimeRecordDict } from './crimeRecord'

export const crimeRecordZhHant: CrimeRecordDict = {
  comboLostToNoPress: (combo) => `${combo}COMBO敗給了假動作`,
  noPressFails: (total, fails) => `「禁止按」共${total}次中按了${fails}次`,
  maxTapsInOneSecond: (taps) => `1秒內點擊${taps}次`,
  fastestReaction: (sec) => `最快反應 ${sec}秒`,
  maxCombo: (combo) => `最大COMBO ${combo}`,
  earlyPress: (count) => `沒能等到GO/SKIP就\n搶按了${count}次`,
  overPress: (count) => `超過指定次數按了${count}次`,
  stopAt100: (stopped) => `100處停止→實際在${stopped}處停止`,
  notificationClearRed: (count, sec) => `${sec}秒內清空${count}個紅色通知`,
  sequenceTap: (sec) => `${sec}秒內處理完1→4`,
  findTarget: (icon, sec) => `${sec}秒內發現${icon}`,
  releaseZoneOver: (ms) => `綠色區域超出了${ms}ms`,
  shortVideoSkip: (sec) => `${sec}秒內跳過3部短影片`,
  colorWordFooled: (count) => `被文字顏色騙了${count}次`,
  notifRush: (count, sec) => `${sec}秒內清空${count}個通知`,
  rapidStopRedTaps: (count) => `STOP期間按了${count}次`,
}
