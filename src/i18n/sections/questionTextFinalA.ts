/**
 * [多言語対応ラウンド] src/questions/final/*.tsx のうち、担当分割の「前半22ファイル」
 * （Final{AscendingEvens,AscendingOdds,ColorReverseSequence,DescendingEvens,DescendingOdds,
 * ExcludeColor,ExcludeColorSorted,ExcludeOddOneOut,ExcludeWinningHand,FlashEvenReverse,
 * FlashOddDescending,IgnoreArrowSwipe,IgnoreTextSwipe,LargestNonRedCircle,LargestOdd,
 * MathRepeatTap,MathReverseSwipe,MathThreshold,MemoryArrowReverseSwipe,MemoryEvenPick,
 * MemoryPick,NeverLitSpot}Question.tsx）向けの出題文言。1ファイル1キー、キー名は
 * ファイル名から`Final`/`Question`を除いたcamelCase（例: FinalAscendingEvensQuestion.tsx →
 * ascendingEvens）。
 *
 * 図形記号（○△□×, ShapeIcon.tsx の SHAPE_LABELS）・矢印記号（↑↓←→）は言語に関係なく
 * 共通の記号として扱い翻訳しない。これらの記号を文中に埋め込む必要があるキーは、
 * 記号を引数で受け取り各言語が1つの完全な文として組み立てる関数にしている
 * （例: excludeColor.instruction, largestNonRedCircle.instruction）。
 *
 * 一方、方向を表す平仮名の単語（「うえ」「した」「ひだり」「みぎ」——矢印の記号ではなく
 * 言語テキストとしてプレイヤーに表示される）は翻訳対象。正誤判定は常に方向を表す
 * ロケール中立なID（'up'|'down'|'left'|'right'）で行われており、この表示文字列は
 * 判定には一切使われない（ignoreArrowSwipe.directionWord / ignoreTextSwipe.directionWord）。
 *
 * [コーディネーター向け統合手順（このコミットではdictionary.ts/locales/*.tsへの配線は
 * 行っていない——作業中の他エージェントとの競合を避けるため）]
 * 1. src/i18n/dictionary.ts に
 *    `import type { QuestionTextFinalADict } from './sections/questionTextFinalA'` を追加し、
 *    Dictionary interfaceへ `questionTextFinalA: QuestionTextFinalADict` を追加する。
 * 2. src/i18n/locales/{ja,en,ko,zh-Hans,zh-Hant,es,pt,id}.ts それぞれに、対応する
 *    `questionTextFinalA{Ja,En,Ko,ZhHans,ZhHant,Es,Pt,Id}`
 *    （src/i18n/sections/questionTextFinalA.{code}.ts からexport済み）のimportと、
 *    Dictionary実装オブジェクトへの `questionTextFinalA: questionTextFinalA{Code},` フィールド
 *    追加を行う。
 * これだけで `tsc --noEmit -p tsconfig.app.json` の
 * 「Property 'questionTextFinalA' does not exist on type 'Dictionary'」エラー
 * （対象22ファイル内の t.questionTextFinalA.* 参照箇所）が解消される。
 */
export interface QuestionTextFinalADict {
  /** FinalAscendingEvensQuestion.tsx: 「偶数だけ小さい順に全て押せ！」。 */
  ascendingEvens: {
    instruction: string
  }
  /** FinalAscendingOddsQuestion.tsx: 「奇数だけ小さい順に全て押せ！」。 */
  ascendingOdds: {
    instruction: string
  }
  /** FinalColorReverseSequenceQuestion.tsx: 記憶表示中/回答フェーズそれぞれの指示文。 */
  colorReverseSequence: {
    memorize: string
    answer: string
  }
  /** FinalDescendingEvensQuestion.tsx: 「偶数だけ大きい順に全て押せ！」。 */
  descendingEvens: {
    instruction: string
  }
  /** FinalDescendingOddsQuestion.tsx: 「奇数だけ大きい順に全て押せ！」。 */
  descendingOdds: {
    instruction: string
  }
  /**
   * FinalExcludeColorQuestion.tsx: 「{図形}以外を全て押せ！」。symbolは
   * SHAPE_LABELS由来の図形記号（翻訳しない）で、呼び出し側から渡される。
   */
  excludeColor: {
    instruction: (symbol: string) => string
  }
  /** FinalExcludeColorSortedQuestion.tsx: 「{図形}以外を小さい順に全て押せ！」。 */
  excludeColorSorted: {
    instruction: (symbol: string) => string
  }
  /** FinalExcludeOddOneOutQuestion.tsx: 「仲間外れ以外を全て押せ！」。 */
  excludeOddOneOut: {
    instruction: string
  }
  /** FinalExcludeWinningHandQuestion.tsx: 固定キャプション＋「勝つ手以外を全て押せ！」。 */
  excludeWinningHand: {
    sub: string
    instruction: string
  }
  /** FinalFlashEvenReverseQuestion.tsx: 記憶表示中/回答フェーズそれぞれの指示文。 */
  flashEvenReverse: {
    memorize: string
    answer: string
  }
  /** FinalFlashOddDescendingQuestion.tsx: 記憶表示中/回答フェーズそれぞれの指示文。 */
  flashOddDescending: {
    memorize: string
    answer: string
  }
  /**
   * FinalIgnoreArrowSwipeQuestion.tsx: 固定の指示文＋方向を表す単語（表示のみで、
   * 正誤判定には使われない。判定は常にロケール中立な方向ID基準）。
   */
  ignoreArrowSwipe: {
    instruction: string
    directionWord: (dir: 'up' | 'down' | 'left' | 'right') => string
  }
  /** FinalIgnoreTextSwipeQuestion.tsx: 固定の指示文＋方向を表す単語（同上）。 */
  ignoreTextSwipe: {
    instruction: string
    directionWord: (dir: 'up' | 'down' | 'left' | 'right') => string
  }
  /** FinalLargestNonRedCircleQuestion.tsx: 「{図形}以外で一番大きいものを押せ！」。 */
  largestNonRedCircle: {
    instruction: (symbol: string) => string
  }
  /** FinalLargestOddQuestion.tsx: 「一番大きい奇数を押せ！」。 */
  largestOdd: {
    instruction: string
  }
  /**
   * FinalMathRepeatTapQuestion.tsx: 入力中/停止確認中それぞれのsub・instruction。
   * promptSubは計算式(a, b)から完全な1文を組み立てる関数。
   */
  mathRepeatTap: {
    promptSub: (a: number, b: number) => string
    waitSub: string
    tapInstruction: string
    stopInstruction: string
  }
  /**
   * FinalMathReverseSwipeQuestion.tsx: 固定の指示文、残り回数表示（関数）、完了表示。
   */
  mathReverseSwipe: {
    instruction: string
    remaining: (count: number) => string
    done: string
  }
  /** FinalMathThresholdQuestion.tsx: 「計算の答えより大きい数字の中で一番小さいものを押せ！」。 */
  mathThreshold: {
    instruction: string
  }
  /** FinalMemoryArrowReverseSwipeQuestion.tsx: 記憶表示中/回答フェーズそれぞれの指示文。 */
  memoryArrowReverseSwipe: {
    memorize: string
    answer: string
  }
  /** FinalMemoryEvenPickQuestion.tsx: 記憶表示中の指示文、回答フェーズのsub・instruction。 */
  memoryEvenPick: {
    memorize: string
    answerSub: string
    answerInstruction: string
  }
  /** FinalMemoryPickQuestion.tsx: 記憶表示中の指示文、回答フェーズのsub・instruction。 */
  memoryPick: {
    memorize: string
    answerSub: string
    answerInstruction: string
  }
  /** FinalNeverLitSpotQuestion.tsx: 記憶表示中/回答フェーズそれぞれの指示文。 */
  neverLitSpot: {
    memorize: string
    answer: string
  }
}
