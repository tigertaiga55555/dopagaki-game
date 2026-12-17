/**
 * [多言語対応ラウンド] Challenge（挑戦状）関連6画面
 * (ChallengeReceiveScreen/ChallengeResultScreen/ChallengeSentScreen/ChallengeHistoryScreen/
 * SentChallengesScreen/ParticipatedChallengesScreen) の翻訳辞書。
 *
 * `modeLabel`/`modeLabelWithRange`は、従来ChallengeReceiveScreen.tsx・ChallengeSentScreen.tsx・
 * SentChallengesScreen.tsx・ParticipatedChallengesScreen.tsxの4箇所にコピペで重複定義されていた
 * `MODE_LABEL`（mode→表示ラベル）を一元化したもの。ChallengeReceiveScreen.tsxだけは
 * 「通常プレイ（0〜120%）」のようにDOPA%レンジまで含む詳細版を使っていたため、短縮版
 * (`modeLabel`)とレンジ付き版(`modeLabelWithRange`)の2セットに分けて持つ(本文中身は重複させない)。
 *
 * ニックネームを含む文（「{nickname}からの挑戦状」「{nickname}の{score}%を超えろ」等）は、
 * 単純な文字列断片の連結ではなく、必ず完全な1文を返す関数として持つ(dictionary.tsの
 * ドキュメントコメント・ranking.tsのrankLabelWords.ranked等と同じ方針)。ChallengeSentScreen.tsxの
 * シェア文言(shareTextPercent/shareTextEndless)も同様に、1言語1関数で完全な1文を組み立てる
 * ——ハッシュタグ(#ドパガキ)は翻訳対象外の固定文字列のため、関数の戻り値には含めず、
 * 呼び出し側で末尾に追記する(CEO指示でハッシュタグ自体は全言語で変更禁止)。
 */

export interface ChallengeModeLabels {
  normal: string
  finalTrial: string
  challenge500: string
  endless: string
}

export interface ChallengeLetterDict {
  /** 短縮版mode→ラベル。ChallengeSentScreen(シェア文言・完成画面バッジ)・SentChallengesScreen・ParticipatedChallengesScreen(一覧の各行)で共有する。 */
  modeLabel: ChallengeModeLabels
  /** DOPA%レンジ付きのmode→ラベル。ChallengeReceiveScreenの受信バッジだけで使う。 */
  modeLabelWithRange: ChallengeModeLabels

  /** 複数画面で全く同じ文言を使う箇所(ja側が完全に同一のもの)をまとめたもの。 */
  shared: {
    backToHomeButton: string
    viewHistoryButton: string
    /** 「{n}連続」相当(ENDLESSのSTREAK数表示)。ranking.ts側のSTREAK表記規則と統一する。 */
    streakCount: (count: number) => string
    /** 「{n}％」相当(DOPA%ベースの記録表示)。 */
    percentValue: (value: number) => string
    freeUserHistoryLimitNotice: string
    listLoading: string
    listLoadFailed: string
    filterEmpty: string
    /** 「最新: {resultLabel}」相当。resultLabelはWIN/LOSE/DRAW(呼び出し側で解決済み、ブランド用語のため翻訳しない)。 */
    latestResultLabel: (resultLabel: string) => string
  }

  /** ChallengeReceiveScreen固有の文言。 */
  receive: {
    loadingLetter: string
    errorNotFound: string
    errorNotConfigured: string
    errorGeneric: string
    heading: string
    subheading: string
    acceptButton: string
    /** 「{nickname}の ENDLESS {difficultyLabel} {score} STREAKを超えろ」相当。nicknameが無い場合は主語を省く。 */
    targetLineEndless: (nickname: string | null, difficultyLabel: string, score: number) => string
    /** 「{nickname}の{score}%を超えろ」相当。 */
    targetLinePercent: (nickname: string | null, score: number) => string
    beatRuleNote: string
    /** 「{score+1}連続正解でWIN　{score}連続ならDRAW」相当。 */
    endlessWinDrawRule: (score: number) => string
    tiebreakNote: string
  }

  /** ChallengeResultScreen固有の文言。 */
  result: {
    submitting: string
    submitFailed: string
    retryButton: string
    /** 見出し「CHALLENGE RESULT」。ranking.tsのheading同様、短い固定英語UIラベルとして全言語共通にする。 */
    heading: string
    /** 「挑戦{n}回目」相当。 */
    attemptCountLabel: (attemptNumber: number) => string
    /** 「ホスト（{nickname}）」相当。 */
    hostWithNickname: (nickname: string) => string
    youLabel: string
    yourRecordLabel: string
    /** 「{nickname}の記録」相当。 */
    creatorRecordLabel: (nickname: string) => string
  }

  /** ChallengeSentScreen固有の文言。 */
  sent: {
    heading: string
    performanceCaption: string
    perfLabelFinalDopaPercent: string
    perfLabelBaseDopaPercent: string
    perfLabelAccuracy: string
    perfLabelMaxCombo: string
    shareButton: string
    copyButton: string
    copiedButton: string
    /** Web Share APIのtitleに渡す文言。「ドパガキゲーム」はブランド名のため全言語で不変。 */
    shareDialogTitle: string
    /**
     * 「{nickname}からの挑戦状！{modeLabel}で{score}％を記録した。この記録を超えてみろ！」相当。
     * 末尾のハッシュタグ(#ドパガキ)はここに含めず、呼び出し側で別途追記する。
     */
    shareTextPercent: (nickname: string, modeLabel: string, score: number) => string
    /**
     * 「{nickname}からの挑戦状！ENDLESS {difficultyLabel}で{score}連続を記録した。これ抜ける？」相当。
     * 末尾のハッシュタグ(#ドパガキ)はここに含めず、呼び出し側で別途追記する。
     */
    shareTextEndless: (nickname: string, difficultyLabel: string, score: number) => string
  }

  /** ChallengeHistoryScreen固有の文言。 */
  history: {
    headerTitle: string
    /** ヘッダーの戻るボタン(矢印つき)。 */
    backButton: string
    /** エラー時の戻るボタン(矢印なし、plainBackButtonとは別文言)。 */
    plainBackButton: string
    loadingHistory: string
    loadFailed: string
    emptyHistory: string
    /** 「TARGET」。短い固定英語UIラベルとして全言語共通にする。 */
    targetLabel: string
    baselineTitleYou: string
    baselineTitleHost: string
    baselineLabelFinalPercent: string
    baselineLabelBasePercent: string
    baselineLabelAccuracy: string
    baselineLabelCombo: string
    /** 「挑戦{count}回 ・ {chain}」相当。chainはWIN→LOSE等、既に解決済みの文字列。 */
    attemptChainSummary: (count: number, chain: string) => string
    /** 「{index}回目」相当。 */
    attemptIndexLabel: (index: number) => string
    /** 「最終{finalPercent}% ・ 通常{basePercent}% ・ {accuracyText} ・ COMBO{combo}」相当。 */
    attemptDetailLine: (finalPercent: number, basePercent: number, accuracyText: string, combo: number) => string
    /** 購入導線つき(ボタン)の案内文言。 */
    truncatedNoticeButton: string
    /** 購入導線なし(テキストのみ)の案内文言。truncatedNoticeButtonとは末尾の表現が異なる別文言。 */
    truncatedNoticeText: string
  }

  /** SentChallengesScreen固有の文言。 */
  sentList: {
    title: string
    empty: string
    /** 「{scoreText}への挑戦状」相当。scoreTextは呼び出し側でshared.streakCount/percentValueにより解決済み。 */
    rowTitle: (scoreText: string) => string
    /** 「挑戦者 {challengerCount}人 ・ {attemptCount}回挑戦 ・ 突破 {clearedCount}人」相当。 */
    rowStatsLine: (challengerCount: number, attemptCount: number, clearedCount: number) => string
  }

  /** ParticipatedChallengesScreen固有の文言。 */
  participatedList: {
    title: string
    empty: string
    /** 「{nickname}への挑戦」相当。 */
    rowTitle: (nickname: string) => string
    /** 「{attemptCount}回挑戦」相当。 */
    rowStatsLine: (attemptCount: number) => string
  }
}
