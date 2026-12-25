import type { CrimeRecordDict } from './crimeRecord'

export const crimeRecordJa: CrimeRecordDict = {
  comboLostToNoPress: (combo) => `${combo}COMBOでフェイクに敗北`,
  noPressFails: (total, fails) => `「押すな」を${total}回中${fails}回押しました`,
  maxTapsInOneSecond: (taps) => `1秒で${taps}回タップ`,
  fastestReaction: (sec) => `最速反応 ${sec}秒`,
  maxCombo: (combo) => `最大COMBO ${combo}`,
  earlyPress: (count) => `GOやSKIPを待てずに${count}回\nフライングしました`,
  overPress: (count) => `指定回数を${count}回オーバーして押しました`,
  stopAt100: (stopped) => `100で止めろ→${stopped}で停止しました`,
  notificationClearRed: (count, sec) => `赤い通知${count}個を${sec}秒で全消し`,
  sequenceTap: (sec) => `1→4を${sec}秒で処理`,
  findTarget: (icon, sec) => `${icon}を${sec}秒で発見`,
  releaseZoneOver: (ms) => `緑ゾーンを${ms}msオーバー`,
  shortVideoSkip: (sec) => `ショート動画3本を${sec}秒でスキップ`,
  colorWordFooled: (count) => `文字の色に${count}回騙されました`,
  notifRush: (count, sec) => `通知${count}個を${sec}秒で全消し`,
  rapidStopRedTaps: (count) => `STOP中に${count}回押しました`,
}
