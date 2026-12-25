/**
 * [多言語対応ラウンド] Challenge500Screen.tsx / Challenge500IntroScreen.tsx
 * （200〜500%「限界突破チャレンジ」のプレイ画面・導入ルール説明画面）が使う辞書。
 * ChallengePlayScreen.tsxは既存の本番画面（PlayScreen/FinalTrialScreen/
 * Challenge500Screen）をそのまま再利用する薄いルーティング画面で、自身のJSXに
 * ユーザー向けの日本語リテラルを持たないため、この辞書は不要。
 *
 * "CHECKPOINT" / "MISS" / "ABSOLUTE CLEAR" はDictionary本体のDOPA RUSH等の
 * 保護ブランド用語リストには含まれていないが、このゲーム内で既に英語の固定表記として
 * 日本語版自身にも素のまま使われている既存ゲーム内用語（例: tier2/tier3のdetailや
 * Challenge500Screen.tsx側のCHECKPOINT表示）のため、一貫性を保つ目的で全8言語を通じて
 * 英語表記のまま統一する（翻訳時の判断——詳細は実装報告を参照）。
 */
export interface ChallengeGameTierRow {
  /** 段階の％帯（例: "200〜299%"）。数字はハードコードされた固定表示で、実行時変数ではない。 */
  range: string
  title: string
  detail: string
}

export interface ChallengeGameDict {
  /** Challenge500Screen.tsx（実プレイ画面）が使う文言。 */
  play: {
    /** 画面左上の小さいラベル。 */
    topLabel: string
    /** 画面上部、確保済みチェックポイント表示（snapshot.state.floor）。 */
    checkpointSecured: (percent: number) => string
    /** 300%チェックポイント到達ビート下部のヒント文。 */
    checkpoint300Hint: string
    /** 400%チェックポイント到達ビート下部のヒント文。 */
    checkpoint400Hint: string
    /** 490% FINAL QUESTION予告演出のサブテキスト。 */
    finalQuestionHint: string
  }
  /** Challenge500IntroScreen.tsx（導入ルール説明画面、3ページ構成）が使う文言。 */
  intro: {
    /** ページ1・2の「次へ」ボタン。 */
    nextButton: string
    /** 最終ページの「500%に挑戦する」開始ボタン。 */
    startButton: string
    page1: {
      /** "LIMIT BREAK"見出し直下のサブ見出し。 */
      beyondTagline: string
      /** 核となる下線反転ルールの説明、1行目。 */
      coreRuleLine1: string
      /** 核となる下線反転ルールの説明、2行目。 */
      coreRuleLine2: string
      /** ミニ例カードの小見出し。 */
      exampleLabel: string
      /** ミニ例の問題文、下線（反転）語より前の部分。 */
      exampleBefore: string
      /** ミニ例の問題文、下線（反転）が引かれる語そのもの。 */
      exampleHighlighted: string
      /** ミニ例の問題文、下線（反転）語より後の部分。 */
      exampleAfter: string
      /** ミニ例の「実際の正解」説明文。 */
      exampleAnswer: string
      /** 下線がない語はそのまま読む、という補足ルール。 */
      noUnderlineRule: string
      /** 「毎回見極めるのが核心」という締めの一文。 */
      judgeEachTime: string
    }
    page2: {
      heading: string
      tier1: ChallengeGameTierRow
      tier2: ChallengeGameTierRow
      tier3: ChallengeGameTierRow
      tier4: ChallengeGameTierRow
    }
    page3: {
      heading: string
      /** tier1/tier2のMISSペナルティ行（例: "MISS −12%"）。 */
      missPenalty: (percent: number) => string
      /** tier3（400〜499%）の「1 MISSで終了」ルール行。 */
      tier3Rule: string
      /** 正解ごとの上昇率＋チェックポイント不可逆の補足説明。 */
      footer: (gainPercent: number) => string
    }
  }
}
