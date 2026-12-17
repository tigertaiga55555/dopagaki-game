/**
 * [多言語対応ラウンド] config/passTitles.tsのPASS限定Title（現在1個: pass_launch_campaign）。
 * 通常のAchievement/Title(85個)とは完全に別のコレクション(68/68完了率にカウントしない)
 * なので別ファイルに分離する。将来2個目以降が増えた場合はこのUnion型にidを追加するだけで、
 * `tsc --noEmit`が全locale側の欠落を自動検出する。
 */
export type PassTitleId = 'pass_launch_campaign'

export interface PassTitleTextEntry {
  name: string
  description: string
}

export type PassTitleTextDict = Record<PassTitleId, PassTitleTextEntry>
