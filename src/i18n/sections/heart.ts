/**
 * [多言語対応ラウンド] HeartDetailModal・HeartEmptyModal（HEART=ライフ/試行回数の残高UI）が
 * 使う文言。`regenCapLabel`・`regenRateLabel`・`watchAdButton`は数値を含むため、文字列テンプレートの
 * 断片連結ではなく各言語が完全な1文を関数として組み立てる(dictionary.ts冒頭のコメント参照)。
 *
 * `heartGranted`・`watchAdButton`・`passUpsellButton`はHeartDetailModal/HeartEmptyModalの両方で
 * 文言が同一だったため、1つのキーに統合している。「次の回復まで」ラベルは両モーダルでレイアウトが
 * 微妙に異なる(コロン有無・改行位置)ため、`nextRegenLabel`（HeartDetailModal）と
 * `emptyNextRegenLabel`（HeartEmptyModal）に分離した。
 */
export interface HeartDict {
  /** HeartDetailModalの右上×ボタンのaria-label。 */
  closeAriaLabel: string
  /** DOPA PASS所有者向けの無制限表示。「HEART」「DOPA PASS」はブランド名として全言語共通。 */
  unlimitedLabel: string
  /** 「自然回復の上限：{cap}」行。 */
  regenCapLabel: (cap: number) => string
  /** 「回復レート：{minutes}分で1回復」行。 */
  regenRateLabel: (minutes: number) => string
  /** HeartDetailModalの「次の回復まで：」ラベル（右に残り時間、または`nextRegenMax`が続く）。 */
  nextRegenLabel: string
  /** 次の回復までの残り時間が無い（満タン）場合の表示。 */
  nextRegenMax: string
  /** 広告視聴等で+1 Heartを獲得した際のメッセージ。 */
  heartGranted: string
  /** 「動画を見て+1 Heart」ボタン（本日あと視聴可能な回数つき）。 */
  watchAdButton: (remainingToday: number) => string
  /** DOPA PASS誘導ボタン（広告無し・無制限）。「DOPA PASS」はブランド名として全言語共通。 */
  passUpsellButton: string
  /** HeartEmptyModalの見出し。 */
  emptyTitle: string
  /** HeartEmptyModalの「次の回復まで」ラベル（改行の下に残り時間が続く）。 */
  emptyNextRegenLabel: string
  /** HeartEmptyModalの下部「閉じる」ボタンのフルテキスト。 */
  closeButton: string
}
