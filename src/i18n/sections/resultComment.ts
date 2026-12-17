/**
 * [多言語化追加対応ラウンド] DOPA RUSH/FINAL DOPA TRIAL/限界突破チャレンジ(200〜500%)の
 * 結果コメント。engine/resultEngineV4.tsは「どの文言パターンが該当するか」というkeyだけを
 * 判定して返し(閾値ロジック自体は一切変更しない)、実際の表示文字列はこの辞書から
 * locale別に引く——内部判定ロジックと表示文言を分離する構造。
 */
export interface ResultCommentDict {
  /** 通常プレイ、99%(あと1%)。 */
  nearMissOne: string
  /** 通常プレイ、95〜98%(あと少しで100%)。 */
  nearMissClose: string
  /** 通常プレイ、100%超(OVERDRIVE中)。 */
  over100: string
  /** 通常プレイ、ちょうど100%。 */
  exactly100: string
  /** 通常プレイ、90%以上。 */
  great: string
  /** 通常プレイ、75%以上。 */
  good: string
  /** 通常プレイ、50%以上。 */
  okay: string
  /** 通常プレイ、50%未満(デフォルト)。 */
  default: string
  /** FINAL DOPA TRIAL、200%到達(ノーミス完全攻略)。 */
  finalTrialCleared200: string
  /** FINAL DOPA TRIAL、trialsCleared=0(Q1で即MISS)。 */
  finalTrialZeroCleared: string
  /** FINAL DOPA TRIAL、途中の16問中N問到達。 */
  finalTrialProgress: (trialsCleared: number) => string
  /** 限界突破チャレンジ、500%完全クリア。 */
  challenge500Cleared: string
  /** 限界突破チャレンジ、400%の壁を越えて力尽きた。 */
  challenge500Floor400: string
  /** 限界突破チャレンジ、300%の壁を越えて力尽きた。 */
  challenge500Floor300: string
  /** 限界突破チャレンジ、200%台で力尽きた。 */
  challenge500Floor200: string
}
