/**
 * [多言語対応ラウンド] Ver.6 Phase 1の200〜500%「下線反転」ギミック問題11種類
 * (src/questions/challenge500/*.tsx) が、各問題文を組み立てるのに使う、軸の単語を除いた
 * 「文章の枠組み」部分（例:「形が 」「 ものを全部押せ！」）の翻訳辞書。
 *
 * 軸の単語そのもの（同じ/異なる、大きい/小さい等）はsrc/engine/inversion/words.tsの
 * axisWordForSlot()がlocale別に解決する（このファイルの管轄外）。各問題のComponent側が
 * 「このDictの文字列」＋「axisWordForSlot()が返す単語」＋「このDictの文字列」という順で
 * segments配列を組み立てる。
 *
 * 既知の制約: tier3の「○の図形だけを数えて」のように、SHAPE_LABELS（src/components/ShapeIcon.tsx）
 * の図形名を直接文中に挟む箇所があるが、SHAPE_LABELSは本ラウンドの対象外（別コンポーネント・
 * 他の問題タイプからも共有される）のため日本語のまま変更していない。この辞書では
 * その図形名の直後に続く枠組み文字列だけを各言語向けに用意している（図形名自体は
 * 日本語のまま表示される既知の制限——SHAPE_LABELS自体の多言語化は別ラウンドの対象）。
 */

export interface QuestionTextC500Dict {
  /** ExcludePickQuestion.tsx（sameDifferent軸、除外・複数タップ） */
  excludePick: {
    prefix: string
    suffix: string
  }

  /** InsideOutsideCountPickQuestion.tsx（manyFew軸＋insideOutside軸） */
  insideOutsideCountPick: {
    /** SHAPE_LABELSの図形名の直後に続く（tier3のみ）。 */
    onlyCountSuffix: string
    /** zone語（内側/外側）の直後に続く。 */
    zoneSuffix: string
    mostPrefix: string
    mostSuffix: string
  }

  /** InterferenceSwipeQuestion.tsx（leftRight/upDown軸、矢印妨害つきスワイプ） */
  interferenceSwipe: {
    ignoreArrow: string
    suffix: string
  }

  /** LengthPickQuestion.tsx（longShort軸＋leftRight軸） */
  lengthPick: {
    thickOnlyPrefix: string
    sideSuffix: string
    mostPrefix: string
    mostSuffix: string
  }

  /** NumberPickQuestion.tsx（bigSmall軸＋leftRight軸） */
  numberPick: {
    evenOnlyPrefix: string
    sideSuffix: string
    mostPrefix: string
    mostSuffix: string
  }

  /** PositionPickQuestion.tsx（leftmostRightmost軸＋upDown軸） */
  positionPick: {
    evenOnlyPrefix: string
    rowSuffix: string
    suffix: string
  }

  /** RpsCompoundQuestion.tsx（winLose軸、じゃんけん複合判断） */
  rpsCompound: {
    handLabel: {
      rock: string
      paper: string
      scissors: string
    }
    /** 相手の手の表示ラベルの直後に続く。 */
    opponentSuffix: string
    suffix: string
  }

  /** SecondRankPickQuestion.tsx（bigSmall軸＋leftRight軸、2位選択） */
  secondRankPick: {
    evenOnlyPrefix: string
    sideSuffix: string
    secondPrefix: string
    suffix: string
  }

  /** SequenceRankQuestion.tsx（bigSmall軸＋leftRight軸、順序タップ） */
  sequenceRank: {
    evenOnlyPrefix: string
    sideSuffix: string
    suffix: string
  }

  /** ShapeCountPickQuestion.tsx（manyFew軸＋leftRight軸） */
  shapeCountPick: {
    /** SHAPE_LABELSの図形名の直後に続く（tier3のみ）。 */
    onlyCountSuffix: string
    sideSuffix: string
    mostPrefix: string
    mostSuffix: string
  }

  /** SwipeDirectionQuestion.tsx（leftRight/upDown軸、単純スワイプ） */
  swipeDirection: {
    suffix: string
  }
}
