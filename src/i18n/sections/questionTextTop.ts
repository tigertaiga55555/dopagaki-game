import type { ShapeId } from '../../components/ShapeIcon'

/**
 * [多言語対応ラウンド] src/questions/*.tsx（final/・challenge500/配下を除く、
 * 出題パターンのトップレベル35ファイル）が使う出題文言。
 *
 * - DOPA RUSH / DOPA OVERDRIVE / FINAL DOPA TRIAL / LIMIT BREAK / ENDLESS /
 *   ONLINE BATTLE / DOPA PASS 等のブランド用語、および元から英語のみで構成される
 *   語（STOP/HOLD/SKIP/GOAL/HIT等、ゲームUIで一般的な短い英語表記）はここに含めない
 *   （翻訳不要・そのまま使用）。
 * - 図形グリフ（○△□×, components/ShapeIcon.tsxのSHAPE_LABELS）そのものは
 *   言語非依存のユニバーサル記号として扱い、翻訳しない。正解条件も常にShapeId等の
 *   言語非依存の識別子で決まり、表示文字列の比較では一切決まらないことを確認済み。
 * - 絵文字（🍎🚗等）も同様にグリフそのものは翻訳しない。
 * - 数値・絵文字・図形記号など動的な値を文中に埋め込む場合は、語順が言語ごとに
 *   異なるため関数として持つ（呼び出し側は値だけ渡し、完成した1文は各言語側で組み立てる）。
 */
export interface QuestionTextTopDict {
  /** ArrowSwipeQuestion: 中央の矢印と同じ方向へスワイプさせる指示。 */
  arrowSwipe: {
    instruction: string
  }
  /** BiggerShapeQuestion: 大きい方の丸を押させる指示。 */
  biggerShape: {
    instruction: string
  }
  /** BonusTimeQuestion: 連打フェーズの大きな掛け声。「DOPA BONUS TIME／DOPA BOOST」自体は
   *  元から英語のみのブランド風表記のため対象外（翻訳済み文言はこの1件のみ）。 */
  bonusTime: {
    tapNow: string
  }
  /** ClearNotificationsQuestion: 指定図形の通知だけを消させる指示。symbolはSHAPE_LABELSの
   *  グリフ（翻訳しない）。 */
  clearNotifications: {
    onlyClear: (symbol: string) => string
  }
  /** ColorQuestion: 指定図形を押させる指示。symbolはSHAPE_LABELSのグリフ（翻訳しない）。 */
  color: {
    pressSymbol: (symbol: string) => string
  }
  /** ColorWordQuestion: ストループ課題。常時表示の注意書きと指示文、および図形名を表す
   *  文字（「まる」等）。shapeWordは正解条件に一切使われない純粋な表示用テキスト
   *  （正解はShapeIdの一致でのみ決まる）。 */
  colorWord: {
    sub: string
    instruction: string
    shapeWord: (shape: ShapeId) => string
  }
  /** DifferentOneQuestion: 仲間と違う図形を押させる指示。 */
  differentOne: {
    instruction: string
  }
  /** DragGoalQuestion: 丸をゴールまでドラッグさせる指示。 */
  dragGoal: {
    instruction: string
  }
  /** EvenNumberQuestion: 偶数を押させる指示。 */
  evenNumber: {
    instruction: string
  }
  /** FewerSideQuestion: 点が少ない方を押させる指示。 */
  fewerSide: {
    instruction: string
  }
  /** FlashSpotQuestion: 一瞬光った丸を押させる指示。 */
  flashSpot: {
    instruction: string
  }
  /** FindTargetQuestion: 指定された絵文字を探させる指示。emojiは絵文字そのもの（翻訳しない）。 */
  findTarget: {
    findEmoji: (emoji: string) => string
  }
  /** FoodSortQuestion: 左右スワイプのガイド文言2つと、迷った際の念押し文言。 */
  foodSort: {
    foodHint: string
    otherHint: string
    nudge: string
  }
  /** GoWaitQuestion: 指定図形が出たら押させる指示。symbolはSHAPE_LABELSのグリフ（翻訳しない）。 */
  goWait: {
    pressWhenAppears: (symbol: string) => string
  }
  /** HoldPressQuestion: 常時表示の注意書きと長押し指示。 */
  holdPress: {
    sub: string
    instruction: string
  }
  /** MathQuestion: 常時表示の注意書きと、計算式そのもの（a・bは数値）。 */
  math: {
    sub: string
    equation: (a: number, b: number) => string
  }
  /** MoreSideQuestion: 点が多い方を押させる指示。 */
  moreSide: {
    instruction: string
  }
  /** NoPressQuestion: 「押すな」の指示。 */
  noPress: {
    instruction: string
  }
  /** NotifRushQuestion: 指定図形だけを消させる指示。symbolはSHAPE_LABELSのグリフ（翻訳しない）。 */
  notifRush: {
    onlySymbol: (symbol: string) => string
  }
  /** NumberExtremeQuestion（MaxNumberQuestionModule/MinNumberQuestionModule）: 一番大きい／
   *  一番小さい数字を押させる指示。 */
  numberExtreme: {
    pressMax: string
    pressMin: string
  }
  /** OddNumberQuestion: 奇数を押させる指示。 */
  oddNumber: {
    instruction: string
  }
  /** OddOneOutQuestion: 仲間外れを押させる指示。 */
  oddOneOut: {
    instruction: string
  }
  /** PopTargetQuestion: 出現した丸を押させる指示。 */
  popTarget: {
    instruction: string
  }
  /** RapidStopQuestion: 信号バッジの「連打」ラベルと、緑フェーズ中の大きな掛け声。
   *  「STOP」自体は元から英語のみのため対象外。 */
  rapidStop: {
    tapBadge: string
    bigTap: string
  }
  /** ReleaseZoneQuestion: ゾーン内で指を離させる指示。 */
  releaseZone: {
    instruction: string
  }
  /** RepeatTapQuestion: 常時表示の注意書き2種（カウント中／停止確認中）と、
   *  指示文2種（「止まれ！」固定文、規定回数タップを求める文：requiredは数値）。 */
  repeatTap: {
    countingSub: string
    confirmStopSub: string
    stopNow: string
    tapCount: (required: number) => string
  }
  /** ReverseArrowSwipeQuestion: 常時表示の注意書きと、矢印と逆方向へスワイプさせる指示。 */
  reverseArrowSwipe: {
    sub: string
    instruction: string
  }
  /** RpsQuestion: 常時表示の注意書きと、「勝て／負けろ／あいこにしろ」の指示ラベル。
   *  正解条件はHandId（'rock'|'scissors'|'paper'）とInstruction（'win'|'lose'|'tie'）という
   *  言語非依存の識別子だけで決まり、このラベル文字列は表示用途のみ。 */
  rps: {
    sub: string
    instructionLabel: {
      win: string
      lose: string
      tie: string
    }
  }
  /** SameOneQuestion: 2つある同じ絵を押させる指示。 */
  sameOne: {
    instruction: string
  }
  /** SelectionProgress（共有部品）: 複数選択問題の「選択 done / total」進捗表示。 */
  selectionProgress: {
    progress: (done: number, total: number) => string
  }
  /** SequenceTapQuestion: 1→2→3→4の順にタップさせる指示。 */
  sequenceTap: {
    instruction: string
  }
  /** ShortVideoSwipeQuestion: 固定の指示文、残りスワイプ数の表示（remainingは数値）、
   *  完了時の表示。 */
  shortVideoSwipe: {
    instruction: string
    remainingCount: (remaining: number) => string
    done: string
  }
  /** SkipWaitQuestion: SKIPが出たら押させる指示と、SKIPまでの残りカウントダウン表示
   *  （countはすでに整形済みの短い数字文字列）。 */
  skipWait: {
    instruction: string
    countdown: (count: string) => string
  }
  /** SpotChangeQuestion: 変化前／変化後で切り替わる指示文2種。 */
  spotChange: {
    beforeChange: string
    afterChange: string
  }
  /** StopAt100Question: 「low〜highでSTOP！」の成功範囲表示（low・highは数値）。 */
  stopAt100: {
    stopRange: (low: number, high: number) => string
  }
  /** SwipeQuestion: 4方向それぞれのスワイプ指示ラベル。正解条件はdirection.id
   *  ('up'|'down'|'left'|'right')という言語非依存の識別子で決まり、このラベルは
   *  表示用途のみ。 */
  swipe: {
    direction: (id: 'up' | 'down' | 'left' | 'right') => string
  }
}
