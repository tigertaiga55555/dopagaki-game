/**
 * [多言語対応ラウンド] src/questions/final/*.tsx の後半21ファイル分のプレイヤー向け文言。
 * 対象ファイルの正式な一覧はこのオブジェクトのキー（ファイル名からFinal/Questionを除いた
 * camelCase）を参照。前半21ファイルはquestionTextFinalA.ts（別エージェント担当）。
 *
 * ブランド名（DOPA RUSH等）・`#ドパガキ`ハッシュタグ・プレイヤーが設定したニックネームは
 * ここに置かない（常に原文のまま）。ShapeIcon.SHAPE_LABELS（○△□×）自体も言語非依存の
 * ユニバーサル記号として翻訳対象外——ただし、その記号を埋め込んだ文章部分は各言語が
 * 自然な語順で組み立てられるよう関数フィールドにしている。
 */
export interface QuestionTextFinalBDict {
  /** FinalNonMaxEvenAscendingQuestion: 「最大以外の偶数を小さい順に全て押せ！」の指示文。 */
  nonMaxEvenAscending: {
    instruction: string
  }
  /** FinalNotBiggerCircleQuestion: 「大きい丸じゃない方を押せ！」の指示文。 */
  notBiggerCircle: {
    instruction: string
  }
  /** FinalOppositeFlashQuestion: 「光った場所の反対を押せ！」の指示文。 */
  oppositeFlash: {
    instruction: string
  }
  /**
   * FinalRedFoodSwipeQuestion: 左右スワイプの判定基準を示す2つのラベル。右側はバッジ図形
   * （ShapeIcon.SHAPE_LABELSの記号、例: '○'）を埋め込むため関数にしている。
   */
  redFoodSwipe: {
    /** 「← それ以外は左へ」。 */
    leftLabel: string
    /** 「{symbol}の食べ物は右へ →」。symbolはSHAPE_LABELSの記号そのもの（翻訳しない）。 */
    rightLabel: (symbol: string) => string
  }
  /** FinalRedFoodSwipeTripleQuestion: RedFoodSwipeの3連版。残り枚数表示と完了表示を追加で持つ。 */
  redFoodSwipeTriple: {
    leftLabel: string
    rightLabel: (symbol: string) => string
    /** 「あと{remaining}枚」。 */
    remainingLabel: (remaining: number) => string
    /** 「完了！」。 */
    doneLabel: string
  }
  /**
   * FinalReverseSequenceQuestion: 記憶フェーズの4マスのラベル（左上/右上/左下/右下）と、
   * フェーズごとの指示文（記憶中→回答中で切り替わる）。
   */
  reverseSequence: {
    /** 記憶フェーズの指示「順番を覚えろ！」。 */
    instructionMemorize: string
    /** 回答フェーズの指示「光った順番を逆から全て押せ！」。 */
    instructionAnswer: string
    slotTopLeft: string
    slotTopRight: string
    slotBottomLeft: string
    slotBottomRight: string
  }
  /** FinalRpsForwardSequenceQuestion: 「順番に全部勝て！」＋記憶/回答フェーズのsub文言。 */
  rpsForwardSequence: {
    instruction: string
    subMemorize: string
    subAnswer: string
  }
  /** FinalRpsReverseSequenceQuestion: 「逆順に全部勝て！」＋記憶/回答フェーズのsub文言。 */
  rpsReverseSequence: {
    instruction: string
    subMemorize: string
    subAnswer: string
  }
  /** FinalSecondLargestEvenQuestion: 「2番目に大きい偶数を押せ！」。 */
  secondLargestEven: {
    instruction: string
  }
  /** FinalSecondLargestOddQuestion: 「2番目に大きい奇数を押せ！」。 */
  secondLargestOdd: {
    instruction: string
  }
  /** FinalSecondLargestQuestion: 「2番目に大きい数字を押せ！」。 */
  secondLargest: {
    instruction: string
  }
  /** FinalSecondSmallestQuestion: 「2番目に小さい数字を押せ！」。 */
  secondSmallest: {
    instruction: string
  }
  /**
   * FinalSmallestBlueCircleQuestion: 「{symbol}の中で一番小さいものを押せ！」。symbolは対象
   * 図形のSHAPE_LABELS記号（翻訳しない）。
   */
  smallestBlueCircle: {
    instruction: (symbol: string) => string
  }
  /** FinalSmallestEvenQuestion: 「一番小さい偶数を押せ！」。 */
  smallestEven: {
    instruction: string
  }
  /** FinalSplitRpsQuestion: 「左には勝て、右には負けろ！」。 */
  splitRps: {
    instruction: string
  }
  /** FinalTop3DescendingQuestion: 「大きい順に3つ押せ！」。 */
  top3Descending: {
    instruction: string
  }
  /**
   * FinalUltimateColorEvenSortQuestion: 「{symbol}以外の偶数を小さい順に全て押せ！」。symbolは
   * 除外図形のSHAPE_LABELS記号（翻訳しない）。
   */
  ultimateColorEvenSort: {
    instruction: (symbol: string) => string
  }
  /**
   * FinalUltimateMathInterferenceSwipeQuestion: 「文字は無視！矢印と逆方向へ答えの回数
   * スワイプ！」の指示文、残りスワイプ数/完了表示、および画面中央に出る干渉語（上/下/左/右の
   * いずれか1つ。矢印の向きとは独立に決まる無視対象のテキストで、正誤判定には一切使われない
   * ——常にスワイプ方向だけで判定される）。
   */
  ultimateMathInterferenceSwipe: {
    instruction: string
    /** 「あと{remaining}回」。 */
    remainingLabel: (remaining: number) => string
    /** 「完了！」。 */
    doneLabel: string
    /** 干渉語として表示する4方向の単語（矢印記号自体は翻訳しない）。 */
    directionWord: { up: string; down: string; left: string; right: string }
  }
  /** FinalUltimateMathOddSortQuestion: 「計算の答えより大きい奇数を小さい順に全て押せ！」。 */
  ultimateMathOddSort: {
    instruction: string
  }
  /**
   * FinalUltimateMemoryOddReverseQuestion: 「光った数字のうち奇数だけ逆順に全て押せ！」＋
   * 記憶/回答フェーズのsub文言。
   */
  ultimateMemoryOddReverse: {
    instruction: string
    subMemorize: string
    subAnswer: string
  }
  /** FinalUltimateRpsQuadReverseQuestion: 「逆順に全部勝て！」（4手版）＋記憶/回答フェーズのsub文言。 */
  ultimateRpsQuadReverse: {
    instruction: string
    subMemorize: string
    subAnswer: string
  }
}
