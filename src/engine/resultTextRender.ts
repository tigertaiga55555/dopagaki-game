import type { CrimeRecordDict } from '../i18n/sections/crimeRecord'
import type { ResultCommentDict } from '../i18n/sections/resultComment'
import type { CrimeRecordEntry, ResultCommentDescriptor } from '../types'

/**
 * [多言語化追加対応ラウンド] engine/resultEngineV4.tsが返す構造化データ(ResultCommentDescriptor/
 * CrimeRecordEntry)を、選択中のlocaleに対応する辞書(ResultCommentDict/CrimeRecordDict)で
 * 実際の表示文字列へ変換する。判定ロジック(engine側)と表示文言(ここ+i18n/sections)を
 * 分離するための唯一の変換ポイント——ResultCard.tsx以外から呼ぶ場合もここを経由する。
 */
export function renderResultComment(comment: ResultCommentDescriptor, t: ResultCommentDict): string {
  switch (comment.kind) {
    case 'finalTrialProgress':
      return t.finalTrialProgress(comment.trialsCleared)
    default:
      return t[comment.kind]
  }
}

/** sec引数は秒数を小数点2桁に整形済みの文字列として渡す(単位は各locale辞書側が付与する)。 */
function formatSeconds(ms: number): string {
  return (ms / 1000).toFixed(2)
}

export function renderCrimeRecord(entry: CrimeRecordEntry, t: CrimeRecordDict): string {
  switch (entry.kind) {
    case 'comboLostToNoPress':
      return t.comboLostToNoPress(entry.combo)
    case 'noPressFails':
      return t.noPressFails(entry.total, entry.fails)
    case 'maxTapsInOneSecond':
      return t.maxTapsInOneSecond(entry.taps)
    case 'fastestReaction':
      return t.fastestReaction(formatSeconds(entry.ms))
    case 'maxCombo':
      return t.maxCombo(entry.combo)
    case 'earlyPress':
      return t.earlyPress(entry.count)
    case 'overPress':
      return t.overPress(entry.count)
    case 'stopAt100':
      return t.stopAt100(entry.stopped)
    case 'notificationClearRed':
      return t.notificationClearRed(entry.count, formatSeconds(entry.ms))
    case 'sequenceTap':
      return t.sequenceTap(formatSeconds(entry.ms))
    case 'findTarget':
      return t.findTarget(entry.icon, formatSeconds(entry.ms))
    case 'releaseZoneOver':
      return t.releaseZoneOver(entry.ms)
    case 'shortVideoSkip':
      return t.shortVideoSkip(formatSeconds(entry.ms))
    case 'colorWordFooled':
      return t.colorWordFooled(entry.count)
    case 'notifRush':
      return t.notifRush(entry.count, formatSeconds(entry.ms))
    case 'rapidStopRedTaps':
      return t.rapidStopRedTaps(entry.count)
  }
}
