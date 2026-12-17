/**
 * [多言語化追加対応ラウンド] 結果画面の「犯行記録」欄(engine/resultEngineV4.ts
 * buildCrimeRecords)。どの項目が該当し、どの2件を表示するか(重み付け選出ロジック)は
 * 一切変更せず、engine側は構造化されたCrimeRecordEntry(kind+数値パラメータ)だけを返す。
 * 実際の表示文字列化(renderCrimeRecord、engine/resultTextRender.ts)はこの辞書をlocaleで
 * 引いて行う——内部判定ロジックと表示文言を分離する構造。
 *
 * sec引数は秒数を小数点2桁へ整形済みの文字列(例: "0.42")で、単位(秒/s)は各localeの
 * テンプレート側で付与する(既存のformatReactionSeconds等と同じ慣習)。
 */
export interface CrimeRecordDict {
  comboLostToNoPress: (combo: number) => string
  noPressFails: (total: number, fails: number) => string
  maxTapsInOneSecond: (taps: number) => string
  fastestReaction: (sec: string) => string
  maxCombo: (combo: number) => string
  earlyPress: (count: number) => string
  overPress: (count: number) => string
  stopAt100: (stopped: number) => string
  notificationClearRed: (count: number, sec: string) => string
  sequenceTap: (sec: string) => string
  findTarget: (icon: string, sec: string) => string
  releaseZoneOver: (ms: number) => string
  shortVideoSkip: (sec: string) => string
  colorWordFooled: (count: number) => string
  notifRush: (count: number, sec: string) => string
  rapidStopRedTaps: (count: number) => string
}
