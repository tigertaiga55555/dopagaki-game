import type { ComponentType } from 'react'

export type ScreenName =
  | 'title'
  | 'playing'
  | 'result'
  | 'endlessSelect'
  | 'endlessPlaying'
  | 'endlessResult'
  | 'profile'
  | 'profileEdit'
  /** [Phase9続き] Google/Apple Sign-In実装ラウンド: アカウント連携専用の最小画面（ProfileScreenから遷移）。 */
  | 'account'
  | 'achievements'
  | 'ranking'
  | 'challengeReceive'
  | 'challengeSent'
  | 'challengePlaying'
  | 'challengeResult'
  | 'challengeHistory'
  | 'challengeSentList'
  | 'challengeParticipatedList'
  | 'battleHome'
  | 'battleWorldMatching'
  | 'battleMatch'
  /** 次フェーズ（DOPA PASS基盤ラウンド）: PASS限定の詳細分析画面。 */
  | 'passAnalytics'
  /** 次フェーズ（DOPA PASS基盤ラウンド）: DOPA PASS購入（paywall）画面。 */
  | 'passPaywall'
  /** 次フェーズ（DOPA PASS基盤ラウンド、item 15 PRIVATE ROOM）: 作成/参加の入口。 */
  | 'privateRoomHome'
  /** 次フェーズ（item 15）: ロビー（メンバー一覧・ホスト操作）。 */
  | 'privateRoomLobby'
  /** 次フェーズ（item 15）: PRIVATE ROOM経由のNORMAL対戦（既存BattleMatchScreenを再利用）。 */
  | 'privateRoomMatch'
  /** 次フェーズ（item 15）: PRIVATE ROOM経由のENDLESS対戦。 */
  | 'privateEndlessMatch'
  /** 次フェーズ（FRIENDS/ナビ刷新ラウンド、item 27）: フレンド一覧（フレンドコード共有・申請・プレゼンス）。 */
  | 'friendsHome'
  /** 次フェーズ（item 27）: フレンドの公開プロフィール（ProfileScreenと同じ公開情報の部分集合）。 */
  | 'friendProfile'
  /**
   * 次フェーズ（ゲーム機能クローズラウンド、item 61-66）: X結果シェアURL（/s/:id）の着地画面。
   * 誰でも（フレンド・アカウント不問で）開ける公開ページ——「この結果を見て」という
   * 認知獲得導線であり、Challenge受信（challengeReceive、対戦の誘い）とは役割が別。
   */
  | 'resultShareLanding'

/**
 * Ver.6 Phase 4: Endlessモードの難易度。既存通常ゲームの問題難易度システム
 * （config/difficultyConfig.tsのDIFFICULTY_PHASES）を再利用するための3段階のラベルで、
 * Endless専用の新しい難易度分類ではない（config/endlessConfig.ts参照）。
 */
export type EndlessDifficulty = 'beginner' | 'intermediate' | 'advanced'

/**
 * Ver.6 Phase 4: 将来のオンラインランキング（Endless 初級/中級/上級の3種類）との互換性のため、
 * 1プレイぶんの記録をこの形に揃えておく。現段階ではlocalStorageの自己ベストにしか
 * 使わないが、difficulty/score/playedAtというフィールド構成自体は、将来DBへ送る
 * レコードとしてもそのまま使える形にしてある（DB/Supabase等は今回導入しない）。
 */
export interface EndlessRecord {
  difficulty: EndlessDifficulty
  score: number
  playedAt: number
}

export type Judgement = 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS'

export type QuestionTypeId =
  | 'color'
  | 'oddOneOut'
  | 'maxNumber'
  | 'minNumber'
  | 'differentOne'
  | 'sameOne'
  | 'moreSide'
  | 'biggerShape'
  | 'simpleMath'
  | 'swipe'
  | 'repeatTap'
  | 'holdPress'
  | 'noPress'
  | 'goWait'
  | 'skipWait'
  | 'rapidStop'
  | 'stopAt100'
  | 'clearNotifications'
  | 'spotChange'
  | 'foodSort'
  | 'sequenceTap'
  | 'findTarget'
  | 'releaseZone'
  | 'shortVideoSwipe'
  | 'colorWord'
  | 'flashSpot'
  | 'notifRush'
  | 'bonusTime'
  | 'arrowSwipe'
  | 'reverseArrowSwipe'
  | 'evenNumber'
  | 'popTarget'
  | 'dragGoal'
  | 'oddNumber'
  | 'fewerSide'
  | 'rps'

/**
 * お題のカテゴリ（Ver.4.2、Ver.4.5で拡張）。同じカテゴリの出題が連続しすぎないよう
 * questionPickerで参照する。
 * - reaction: 認知・反応系（見て即座に選ぶ）
 * - rapid: 高速入力系（連打）
 * - inhibition: 止まる・待つ系（衝動を抑える）
 * - visual: 視覚探索系（探して見つける）
 * - timing: タイミング系（狙った瞬間を当てる）
 * - sorting: 仕分け・選別系（対象だけを選び分ける）
 * - memory: 記憶・順序系（順番や位置を覚えて処理する）
 * - gesture: スワイプ・ドラッグ系（Ver.4.9で新設。似た操作感の問題同士が連続しすぎないよう、
 *   FoodSort/ShortVideoSwipe/ArrowSwipe/ReverseArrowSwipeを同じカテゴリにまとめた）
 */
export type QuestionCategory = 'reaction' | 'rapid' | 'inhibition' | 'visual' | 'timing' | 'sorting' | 'memory' | 'gesture'

export type DifficultyPhaseId = 'warmup' | 'ramp' | 'fake' | 'boost' | 'overload' | 'finalRush'

/** 1問ぶんの出題データ。type固有の内容はdataに詰める。 */
export interface QuestionSpec {
  instanceId: string
  type: QuestionTypeId
  targetTimeMs: number
  data: Record<string, unknown>
}

/** 1問終了時にエンジンへ返す結果 */
export interface QuestionResult {
  correct: boolean
  /** 出題からの反応時間（ms）。hold/noPressなど「速さ」で測れない問題は0や固定値でよい。 */
  reactionMs: number
  /** 通常はreactionMs/targetTimeMsの比率で判定するが、明示的にtierを指定したい問題用 */
  tierOverride?: Judgement
  /**
   * 反応比率（PERFECT/GREAT/GOOD判定・OVERDRIVEの反応速度評価）の分母として
   * spec.targetTimeMsの代わりに使う値（ms）。GOやSKIPのように「出題開始〜反応」ではなく
   * 「合図が出てから反応」など特定区間の速さで公平に評価したい問題用。省略時はspec.targetTimeMsを使う。
   */
  ratioWindowMs?: number
  meta?: {
    /** repeatTap/rapidStopで指定回数・停止確認を超えて余計にタップした回数 */
    extraTaps?: number
    /** noPress中に触れてしまった／hold前にフライングしたなど */
    forbiddenTouch?: boolean
    /** GO/SKIP/変わったやつなどで、合図より前にフライングした */
    earlyPress?: boolean
    /** 「100で止めろ」で実際に停止した値 */
    stoppedAtValue?: number
    /** 「通知を消せ」で消せた対象数と対象総数 */
    targetsCleared?: number
    targetsTotal?: number
    /** Ver.4.5: 信号連打で赤フェーズ中にタップしてしまった */
    redPhaseTap?: boolean
    /** Ver.4.5: 1→4などの順序お題で、順番を間違えた */
    wrongOrder?: boolean
    /** Ver.4.5: 緑で離せで、ゾーンを外れた向き（1=通り過ぎ、-1=早すぎ）とオーバー量(ms) */
    releaseOffsetMs?: number
    /** Ver.4.5: 文字の色で、文字の意味の色を選んでしまった（騙された） */
    fooledByWord?: boolean
    /** Ver.4.8: DOPA BONUS TIMEで連打できた回数（MISSが存在しないため常にcorrect:trueで使う） */
    bonusTapCount?: number
  }
}

export interface QuestionComponentProps {
  spec: QuestionSpec
  /** 演出レベル（0〜5）。問題側の派手さ調整に使ってよい */
  visualLevel: number
  onResult: (result: QuestionResult) => void
}

export interface QuestionModule {
  id: QuestionTypeId
  /** お題のカテゴリ。questionPickerが同カテゴリの連続出題を避けるのに使う。 */
  category: QuestionCategory
  /** ベースとなる制限時間（ms）。実際はフェーズのspeedMultiplierを掛けて使う */
  baseTargetTimeMs: number
  generate: () => Record<string, unknown>
  Component: ComponentType<QuestionComponentProps>
  /**
   * 生成したdataから「これ以上は絶対に短くしてはいけない」制限時間を返す（任意）。
   * 実際のtargetTimeMsは max(baseTargetTimeMs×speedMultiplier, この値) になる。
   * HOLDの必要保持時間や連打の必要回数など、速度倍率だけでは表現できない
   * 物理的な下限がある問題タイプはこれを実装する。
   */
  computeMinTargetTimeMs?: (data: Record<string, unknown>) => number
}

export interface DopagakiTypeDef {
  id: string
  name: string
}

/** 1プレイの統計ログ。犯行記録・タイプ判定・OVERDRIVE判定に使う。 */
export interface PlayStats {
  totalAnswered: number
  correctCount: number
  missCount: number
  maxCombo: number
  reactionSamples: { type: QuestionTypeId; reactionMs: number; targetTimeMs: number; correct: boolean }[]
  fastestReactionMs: number | null
  noPressTotal: number
  noPressFails: number
  hastyTapCount: number
  maxTapsInOneSecond: number
  comboLostToNoPress: number
  /** 問題タイプ別の成績。タイプ判定（連打が強い／スワイプが強い等）に使う。 */
  typeStats: Partial<Record<QuestionTypeId, { correct: number; total: number }>>
  /** GO/SKIP/変わったやつなどで合図より前にフライングした回数の合計（将来の待てない型判定・犯行記録用） */
  earlyPressCount: number
  /** repeatTap/rapidStopで指定回数・停止確認を超えて余計に押した回数の合計 */
  overPressCount: number
  /** 「100で止めろ」の記録（直近10件まで保持） */
  stopAt100Samples: { stopped: number; diff: number }[]
  /** 「通知を消せ」の記録（直近10件まで保持） */
  notificationClearSamples: { count: number; ms: number }[]
  /** Ver.4.5: 信号連打の赤フェーズ中に誤タップした回数の合計 */
  rapidStopRedTaps: number
  /** Ver.4.5: 「1→4」を正しく処理できた際の所要時間（直近10件） */
  sequenceTapSamples: { ms: number }[]
  /** Ver.4.5: 「ターゲットを探せ」で正解を発見した際の反応時間（直近10件、アイコン付き） */
  findTargetSamples: { icon: string; ms: number }[]
  /** Ver.4.5: 「緑で離せ」でゾーンを外した量（ms、通り過ぎ側のみ、直近10件） */
  releaseZoneOverMs: number[]
  /** Ver.4.5: 「ショート動画」3本を飛ばすのにかかった時間（直近10件） */
  shortVideoSamples: { ms: number }[]
  /** Ver.4.5: 「文字の色」で文字の意味の色を選んで騙された回数 */
  colorWordFooledCount: number
  /** Ver.4.5: 「通知ラッシュ」で規定数の赤を消すのにかかった時間（直近10件） */
  notifRushSamples: { count: number; ms: number }[]
  /**
   * Ver.6 Phase 5.3（Challenge勝敗判定強化）: DOPA BONUS TIME（bonusTime問題）で
   * rawScoreへ加算された量の合計（通常は1ゲーム1回ぶんのみ）。Challenge用の
   * 「通常獲得DOPA%」（最終DOPA%からボーナスタイム分を除いた値）を正確に算出するために
   * 追加した。既存の最終DOPA%（finalPercent/percent）の計算には一切影響しない
   * （rawScoreRef自体への加算ロジックは無変更、この値は別途記録するだけ）。
   */
  bonusGainRaw: number
}

/**
 * [多言語化追加対応ラウンド] 結果コメントの「どのパターンが該当するか」だけを表す構造化
 * データ。engine/resultEngineV4.tsはこのkey(+必要な数値パラメータ)だけを判定して返し、
 * 実際の表示文字列化はi18n/sections/resultComment.tsの辞書をlocaleで引いて行う
 * (engine/resultTextRender.ts renderResultComment())——内部の閾値判定ロジックと表示文言を
 * 分離し、同じ判定結果を選択言語でそのまま表示できる構造にする。
 */
export type ResultCommentDescriptor =
  | { kind: 'nearMissOne' }
  | { kind: 'nearMissClose' }
  | { kind: 'over100' }
  | { kind: 'exactly100' }
  | { kind: 'great' }
  | { kind: 'good' }
  | { kind: 'okay' }
  | { kind: 'default' }
  | { kind: 'finalTrialCleared200' }
  | { kind: 'finalTrialZeroCleared' }
  | { kind: 'finalTrialProgress'; trialsCleared: number }
  | { kind: 'challenge500Cleared' }
  | { kind: 'challenge500Floor400' }
  | { kind: 'challenge500Floor300' }
  | { kind: 'challenge500Floor200' }

/**
 * [多言語化追加対応ラウンド] 「犯行記録」1件ぶんの構造化データ(どのパターン+数値
 * パラメータ)。engine/resultEngineV4.ts buildCrimeRecords()の重み付け選出ロジック
 * (該当項目の判定・上位2件への絞り込み)は一切変更せず、ここで返す配列の要素を
 * string(日本語固定)からこの構造化データへ変えるだけ。表示文字列化は
 * i18n/sections/crimeRecord.tsの辞書をlocaleで引いて行う
 * (engine/resultTextRender.ts renderCrimeRecord())。
 */
export type CrimeRecordEntry =
  | { kind: 'comboLostToNoPress'; combo: number }
  | { kind: 'noPressFails'; total: number; fails: number }
  | { kind: 'maxTapsInOneSecond'; taps: number }
  | { kind: 'fastestReaction'; ms: number }
  | { kind: 'maxCombo'; combo: number }
  | { kind: 'earlyPress'; count: number }
  | { kind: 'overPress'; count: number }
  | { kind: 'stopAt100'; stopped: number }
  | { kind: 'notificationClearRed'; count: number; ms: number }
  | { kind: 'sequenceTap'; ms: number }
  | { kind: 'findTarget'; icon: string; ms: number }
  | { kind: 'releaseZoneOver'; ms: number }
  | { kind: 'shortVideoSkip'; ms: number }
  | { kind: 'colorWordFooled'; count: number }
  | { kind: 'notifRush'; count: number; ms: number }
  | { kind: 'rapidStopRedTaps'; count: number }

export interface FinalResultV4 {
  percent: number
  rawPercent: number
  overdriveActive: boolean
  type: DopagakiTypeDef
  comment: ResultCommentDescriptor
  crimeRecords: CrimeRecordEntry[]
  maxCombo: number
  fastestReactionMs: number | null
  accuracy: number
  isFirstPlay: boolean
  isNewBest: boolean
  bestPercent: number
  playCount: number
  /** Ver.5.0: 120%へ到達しFINAL DOPA TRIALへ突入した場合のみ存在する進捗情報。 */
  finalTrial?: FinalTrialResultInfo
  /** Ver.6 Phase 1: 200%到達後、限界突破チャレンジ（200〜500%）に挑戦した場合のみ存在する。 */
  challenge500?: Challenge500ResultInfo
  /**
   * Ver.6 Phase 5: 今回のプレイで新たに解除されたDOPA%実績（0件なら空配列）。
   * 300/400チェックポイント・490 FINAL QUESTION・500 CLEAR等の既存演出と競合しないよう、
   * ゲーム中には出さず結果画面でまとめて通知する（screens/ResultScreen.tsx参照）。
   */
  newlyUnlockedAchievements?: AchievementId[]
  /**
   * Ver.6 Phase 5.2（Challenge機能完成）: このプレイで実際に出題された問題列。
   * 結果画面の「挑戦状を送る」がこれをそのままChallengeのproblemSetとして送信する
   * （未定義または空配列なら「挑戦状を送る」ボタン自体を表示しない）。
   */
  recordedProblemSet?: ChallengeProblemSetItem[]
  /**
   * Ver.6 Phase 5.3（Challenge勝敗判定強化）: Challengeの作成・挑戦のどちらでも使う
   * 比較用performance。recordedProblemSetと同じく、未定義なら「挑戦状を送る」ボタンは
   * 表示されない（createChallengeFromResult.ts参照）。通常結果画面（screens/
   * ResultScreen.tsx）はこのフィールドを一切読まないため、表示内容に影響しない。
   */
  challengePerformance?: ChallengePerformance
}

/**
 * Ver.6 Phase 5.3（Challenge勝敗判定強化）: Challengeの勝敗を「最終DOPA%が同じなら即LOSE」
 * ではなく、複数指標の優先順位で決める——その比較に使う1プレイぶんの記録。
 * Challenge作成時（作成者の基準記録）・attempt送信時（挑戦者自身の記録）の両方で
 * このインターフェースをそのまま使う。
 */
export interface ChallengePerformance {
  /** 最終DOPA%（既存のFinalResultV4.percentと同じ値）。 */
  finalDopaPercent: number
  /**
   * 通常獲得DOPA%。最終DOPA%からボーナスタイム等で追加された分を除いた値。
   * 通常プレイ（0〜120%）はPlayStats.bonusGainRawを除いた値、FINAL DOPA TRIAL・
   * 限界突破チャレンジにはボーナス機構自体が存在しないため最終DOPA%と同値になる
   * （engine/resultEngineV4.ts参照）。
   */
  baseDopaPercent: number
  /** 正答率（0〜1）。 */
  accuracy: number
  /** 最大COMBO（連続正解数）。 */
  maxCombo: number
  /**
   * 正解した問題だけのreaction time（ms）一覧の中央値。比較可能な正解サンプルが
   * 一度も無かった場合はnull（例: 1問も答えずに終了した等の極端なケース）。
   */
  medianCorrectReactionMs: number | null
}

/**
 * Ver.6 Phase 5.2（Challenge機能完成）: 出題された1問を再現するための最小限の情報。
 * src/challenge/types.tsのChallengeProblemSetItemと同一の型をここで定義し、
 * challenge/types.ts側はこれをそのまま再利用する（types.ts→challenge/types.tsの
 * 一方向依存を保ち、循環importを避けるため）。既存の3つの問題体系
 * （QuestionSpec／FinalQuestionSpec／Challenge500QuestionSpec）はいずれも
 * {type, data} を核に持つ（targetTimeMs・tagsは体系によって有無が異なる）ため、
 * その共通部分だけを持つ。
 */
export interface ChallengeProblemSetItem {
  type: string
  targetTimeMs?: number
  tags?: string[]
  data: Record<string, unknown>
}

/** Ver.6 Phase 1: 結果画面用に持ち越す限界突破チャレンジ（200〜500%）の進捗情報。 */
export interface Challenge500ResultInfo {
  /** 確保済みの最高チェックポイント（200/300/400/500）。 */
  floor: number
  /** 500%まで完全クリアしたか。 */
  cleared: boolean
}

/**
 * Ver.5.0: FINAL DOPA TRIAL（120%到達後の16問連続正解チャレンジ）関連の型。
 * 通常の0〜100%お題（QuestionModule）とは別の、専用の問題モジュール体系を持つ。
 */
export type FinalQuestionTag = 'memory' | 'number' | 'color' | 'sequence' | 'swipe' | 'reverse' | 'inhibition' | 'math' | 'rps' | 'visual'

/** FINAL問題プールの階層。Q1-4=reversal、Q5-8=twoCondition、Q9-12=memory、Q13-15=mixed、Q16=boss（専用固定） */
export type FinalPoolTier = 'reversal' | 'twoCondition' | 'memory' | 'mixed'

export interface FinalQuestionResult {
  correct: boolean
  reactionMs: number
}

export interface FinalQuestionSpec {
  instanceId: string
  type: string
  tags: FinalQuestionTag[]
  /** 0ならtimeoutなし（FINAL QUESTIONの回答フェーズなど）。 */
  targetTimeMs: number
  data: Record<string, unknown>
}

export interface FinalQuestionComponentProps {
  spec: FinalQuestionSpec
  onResult: (result: FinalQuestionResult) => void
}

export interface FinalQuestionModule {
  id: string
  tags: FinalQuestionTag[]
  tier: FinalPoolTier
  generate: () => Record<string, unknown>
  /** 通常のQuestionModuleと異なりフェーズのspeedMultiplierは存在しないため、最終的なms値を直接返す。 */
  computeTargetTimeMs: (data: Record<string, unknown>) => number
  Component: ComponentType<FinalQuestionComponentProps>
}

/** 結果画面用に持ち越すFINAL DOPA TRIALの進捗情報。 */
export interface FinalTrialResultInfo {
  /** 成功したFINAL問題数（0〜16）。16ならFINAL QUESTIONまで含め全問正解＝200%。 */
  trialsCleared: number
  /** FINAL QUESTION（16問目）に正解して200%へ到達したか */
  cleared200: boolean
}

/**
 * Ver.6 Phase 5（Profile/Achievement/Ranking基盤）: 匿名プレイヤーID。ログイン不要の
 * まま、同一ブラウザ内でプレイヤーを識別するためだけの値（個人情報は含まない）。
 * crypto.randomUUID()等の衝突しにくい形式で生成し、一度生成したら
 * localStorage（utils/profileStorage.ts）へ保存してブラウザを閉じても維持する。
 * 将来のDOPA PASS購入・Google/Email認証導入時は、このIDをそのままアカウントへ
 * 紐付ける鍵として使う想定（storageへ密結合しすぎない構造にするため、型としては
 * ただのstringで扱う）。
 */
export type PlayerId = string

/**
 * Ver.6 Phase 5.1（icon拡充）: プロフィールアイコン。外部画像は使わず、既存のemoji
 * 24種から選ぶだけ。既存8種（bolt〜gem）のidは互換性維持のため一切変更していない。
 */
export type PresetIconId =
  // ネオン系（既存8種、Ver.6 Phase 5からそのまま）
  | 'bolt'
  | 'flame'
  | 'skull'
  | 'eye'
  | 'swirl'
  | 'star'
  | 'crown'
  | 'gem'
  // 顔
  | 'devil'
  | 'sunglasses'
  | 'mindblown'
  | 'hot'
  | 'ogre'
  // 動物
  | 'cat'
  | 'wolf'
  | 'fox'
  | 'frog'
  // ゲーム的
  | 'joystick'
  | 'target'
  | 'trophy'
  | 'dice'
  // エフェクト
  | 'boom'
  | 'rainbow'
  | 'crystalball'

/**
 * Ver.6 Phase 5.1: プロフィールアイコンの参照。今回はpresetのみ使用するが、将来
 * 自分の写真（サーバー画像ストレージ実装後）を追加しやすいよう、最初からkindで
 * 分岐する判別共用体にしてある。remoteCustomは今回どこからも生成しない
 * （型だけ先に用意し、実際のアップロード機能はサーバーProfile基盤＋R2実装時に追加する）。
 */
export type AvatarRef =
  | { kind: 'preset'; iconId: PresetIconId }
  | { kind: 'remoteCustom'; url: string }

/**
 * Ver.6 Phase 5: ログイン不要のローカルプロフィール。将来Public Profile（サーバー接続後）
 * にもそのまま使える最小限のフィールド構成にしてある。
 */
export interface PlayerProfile {
  playerId: PlayerId
  nickname: string
  /** Ver.6 Phase 5.1: 旧来の`iconId`フラットフィールドから移行。既存ユーザーの保存値は
   *  utils/profileStorage.tsのgetProfile()が透過的に{kind:'preset', iconId}へ変換する。 */
  avatar: AvatarRef
  /** メイン称号枠（config/titles.tsのTitleDef.id）。未装備はnull。全ユーザー共通・battle/challenge/friend-profile等の既存参照箇所すべてにそのまま伝わる（変更なし）。 */
  equippedTitleId: TitleId | null
  /**
   * 次フェーズ（ゲーム機能クローズラウンド、item 72-74）: サブ称号枠2つ（[sub1, sub2]固定長）。
   * 旧来のfavoriteTitleIds（PASS所有者専用「お気に入り」、装備状態にはならないProfile
   * ピン留め表示）をこの枠へ統合・置き換えた——「Profileに複数Titleを見せる」という目的が
   * 完全に重複する2つの並行する仕組みを持たないための整理（最終報告書に判断根拠を記載）。
   * 表示スコープはfavoriteTitleIdsと同じくProfile画面限定のまま（battle/challenge/
   * friend-profile等、既存のequippedTitleId伝搬経路には一切含めない——意図的なスコープ外）。
   * PASS非所有者は常に[null, null]のまま保たれる（utils/profileStorage.tsのequipTitleToSlotが
   * サブ枠への装備をガードする）。
   */
  subTitleIds: [TitleId | null, TitleId | null]
  /**
   * [国・地域設定ラウンド] ISO 3166-1 alpha-2コード（i18n/countryCodes.ts）。自己申告・
   * 任意項目(CEO指示)——初期状態は常にnull(未設定)で、設定しても国旗を表示しない。
   * GPS/IPアドレスによる自動検出は行わない。表示言語(i18n/localeCodes.ts)とは完全に独立。
   */
  countryCode: string | null
  createdAt: number
}

/**
 * Ver.6 Phase 5.1（Achievement大幅拡充）: 実績の識別子。DOPA%系12個
 * （既存6個のidは維持：dopa100/120/200/300/400/500）＋Endless系12個
 * （初級/中級/上級×4段階）＝計24個。idはnameと分離してあり、将来名称だけを
 * 差し替えてもid・解除済みフラグには一切影響しない。
 */
export type AchievementId =
  | 'dopa50'
  | 'dopa100'
  | 'dopa120'
  | 'dopa150'
  | 'dopa200'
  | 'dopa250'
  | 'dopa300'
  | 'dopa350'
  | 'dopa400'
  | 'dopa450'
  | 'dopa500'
  /**
   * 次フェーズ（ゲーム機能クローズラウンド、item 104-109）: DOPA TYPE（config/dopaType.ts
   * の単一定義）の帯のうち、500%未満の8帯に対応する新規実績。500%自体はdopa500
   * （「真・ドパガキ」→「ドパガキの神」へ改名）で対応するため、新規idはここには含めない。
   * 実際にその帯の結果を出した時だけ解除する（高いDOPA%を出したからといって
   * 下位TYPEを一括解除しない——achievementStorage.tsのcheckDopaTypeBandAchievements参照）。
   */
  | 'dopaTypeReason'
  | 'dopaTypeImpatient'
  | 'dopaTypeReflex'
  | 'dopaTypeWild'
  | 'dopaTypeAwakened'
  | 'dopaTypeAce'
  | 'dopaTypeLegend'
  | 'dopaTypeKing'
  | 'endlessBeginner10'
  | 'endlessBeginner25'
  | 'endlessBeginner50'
  | 'endlessBeginner100'
  | 'endlessIntermediate5'
  | 'endlessIntermediate15'
  | 'endlessIntermediate30'
  | 'endlessIntermediate50'
  | 'endlessAdvanced3'
  | 'endlessAdvanced10'
  | 'endlessAdvanced20'
  | 'endlessAdvanced30'
  /** 次フェーズ（item 142、大型最終仕上げラウンド）: 中級ラダーの新5段目（既存の5/15/30/50/75に続く100）。 */
  | 'endlessIntermediate100'
  /**
   * Ver.6 Phase 8（ENDLESS Challenge）: Challenge専用の実績2個。通常ENDLESSの連続正解
   * 実績（endlessStreak系）とは完全に独立しており、通常プレイからは絶対に解除されない
   * （Challenge経由の結果処理からのみ呼ばれる専用関数で解除する）。
   */
  | 'endlessChallengeFirstWin'
  | 'endlessChallengeFirstDefense'
  /**
   * Ver.6 Phase 10（実績拡張ラウンド、Achievement/Title 68個化）: 以下、既存26個に
   * 追加した42個。各カテゴリの件数はconfig/achievements.tsのコメント・テスト
   * （achievements.test.ts）で68ちょうどであることを保証する。
   *
   * ENDLESS追加3個（初級150/中級75/上級50、既存4段階ラダーへの5段目追加）。
   */
  | 'endlessBeginner150'
  | 'endlessIntermediate75'
  | 'endlessAdvanced50'
  /** Challenge追加10個（通常Challenge・ENDLESS Challenge双方を合算するladder系＋指名手配）。 */
  | 'challengeCreatedFirst'
  | 'challengeParticipatedFirst'
  | 'challengeWin1'
  | 'challengeWin5'
  | 'challengeWin20'
  | 'challengeWin50'
  | 'challengeDefense1'
  | 'challengeDefense10'
  | 'challengeDefense25'
  | 'challengeWanted10'
  /** World Battle 12個（新規カテゴリ）。 */
  | 'worldBattleFirstPlay'
  | 'worldBattleWin1'
  | 'worldBattleWin10'
  | 'worldBattleWin25'
  | 'worldBattleWin50'
  | 'worldBattleWin100'
  | 'worldBattleWin250'
  | 'worldBattleStreak3'
  | 'worldBattleStreak5'
  | 'worldBattleStreak10'
  | 'worldBattleStreak20'
  | 'worldBattleFirstDraw'
  /** Friend Battle 4個（新規カテゴリ）。 */
  | 'friendBattleFirstPlay'
  | 'friendBattlePlay10'
  | 'friendBattlePlay50'
  | 'friendBattlePlay100'
  /** Skill/Special 8個（新規カテゴリ）。 */
  | 'noMiss100'
  | 'noMiss200'
  | 'battleWinByBaseDopa'
  | 'battleWinByAccuracy'
  | 'battleWinByMaxCombo'
  | 'battleWinByReaction'
  | 'battleMirrorMatch'
  | 'battleComeback'
  /** Grind 6個（新規カテゴリ、item 129で300回を追加し6段階に再構成）。 */
  | 'grindPlay10'
  | 'grindPlay50'
  | 'grindPlay100'
  | 'grindPlay300'
  | 'grindPlay500'
  | 'grindPlay1000'
  /**
   * 次フェーズ（item 137-141、大型最終仕上げラウンド）: SECRET最終10個のうち、新規追加の
   * 8個（鏡写し・大逆転の既存2個は上記のまま変更なし）。各カテゴリの末尾に追加し、
   * 通常ラダーには一切混ぜない（「SECRETの存在を隠す」既存方針どおり）。
   */
  | 'dopaFinalWipeout'
  | 'endlessTripleCrown'
  | 'endlessAdvanced100'
  | 'challengeZeroWall'
  | 'challengeBeatTheGod'
  | 'challengeLastBoss'
  | 'friendRoomFullHouse'
  | 'friendRoomFrenemy'

/**
 * 実績の解除条件。
 * - dopaPercent: 通常モード・FINAL DOPA TRIAL・500%チャレンジのいずれで到達しても共通の
 *   bestPercentV4（utils/storage.ts）がthreshold以上になった時点で解除。
 * - endlessStreak: 難易度別のEndless自己ベストがthreshold以上になった時点で解除。
 * - challenge500MissedFinal: 次フェーズ（item 137-140、大型最終仕上げラウンド）。旧
 *   challenge500FinalQuestion（dopa490「最後の一問」、490%到達だけで解除）は削除した。
 *   代わりに、490%（FINAL QUESTION）に到達しながら不正解に終わり500%到達を逃した
 *   （state.reached490 && state.ended && !state.cleared、engine/challenge500Engine.ts参照）
 *   場合だけ解除するSECRET「全部水の泡」用の種別。
 * - endlessTripleCrown: ENDLESS初級150・中級100・上級50の自己ベストを3つとも同時に
 *   満たしている（SECRET「三冠王」）。
 * - challengeZeroStreakDefense: ENDLESS Challengeで、creatorScore===0の挑戦状を作成し、
 *   かつ挑戦者側も0 STREAKで終えたその挑戦者に対して防衛（ホスト視点でWIN）した
 *   （SECRET「0の壁」）。
 * - challengeBeat500: DOPA RUSH系Challengeで、相手（作成者）の基準記録が500%だった
 *   挑戦状へ挑戦し、既存のタイブレーク判定も含めて最終的にWINした（SECRET「神越え」）。
 * - challengeUndefeated10: 自分が作成した同一Challengeに、異なる10人以上の挑戦者が挑み、
 *   かつその全員から防衛できている（誰にも突破されていない）（SECRET「ラスボス」）。
 * - friendRoomAllTablesActive: PRIVATE ROOMが8/8満員、かつ4TABLEすべてが同時に対戦進行中
 *   （SECRET「ドパガキ大集合」）。
 * - friendRoomBeatAllMembers: 同一PRIVATE ROOM内で、自分以外の7人全員に最低1回ずつ勝利した
 *   （SECRET「フレネミー」）。
 *
 * Ver.6 Phase 10（実績拡張ラウンド）追加分：
 * - challengeCreated/challengeParticipated: Challenge作成／参加（挑戦者側）が初めて成立した。
 * - challengeWinCount/challengeDefenseCount: 通常Challenge・ENDLESS Challenge双方を合算した
 *   累計（挑戦者としての勝利数／作成者としての防衛数）がthreshold以上。
 * - challengeWanted: 自分が作成したいずれか1つのChallengeに、10人以上の異なる挑戦者が挑んだ。
 * - worldBattleFirstPlay/worldBattleFirstDraw: 世界対戦で初めてプレイ／初めてDRAWになった。
 * - worldBattleWinCount/worldBattleStreak: 世界対戦の累計勝利数／自己最大連勝数がthreshold以上。
 * - friendBattleFirstPlay/friendBattlePlayCount: フレンド対戦の初プレイ／累計プレイ回数。
 * - noMiss: 公式DOPA RUSHプレイでthreshold%以上に到達し、かつ正答率100%だった
 *   （Challenge/Battle経由のリプレイは対象外、officialフラグで判定）。
 * - battleDecidingStat: 世界対戦で、この項目（baseDopaPercent/accuracy/maxCombo/
 *   medianCorrectReactionMs）が実際の勝敗決定要因（decidedBy）になってWINした。
 * - battleMirror: 世界対戦で5項目（finalDopaPercent含む）が完全一致しDRAW（decidedBy==='exactTie'）。
 * - battleComeback: 世界対戦で、試合中に一定以上のDOPA%差を付けられた状態から最終的にWINした
 *   （BattleMatchScreen.tsxが試合中のopponentPercent-myPercentの最大値を追跡して判定）。
 * - officialPlayCount: 公式プレイ（DOPA RUSH・ENDLESS・世界対戦・フレンド対戦。Challenge・
 *   ENDLESS Challenge・QA/Preview専用モードは含まない）の累計回数がthreshold以上。
 */
export type AchievementUnlockCondition =
  | { type: 'dopaPercent'; threshold: number }
  /**
   * 次フェーズ（item 104-109）: DOPA TYPE（config/dopaType.tsの単一定義）の帯に
   * 実際にその結果が収まった場合だけ解除する（min以上かつmax以下。dopaPercentの
   * ような「以上なら全部解除」の累積判定とは異なる——下位TYPEを一括解除しない）。
   */
  | { type: 'dopaPercentBand'; min: number; max: number }
  | { type: 'endlessStreak'; difficulty: EndlessDifficulty; threshold: number }
  | { type: 'challenge500MissedFinal' }
  | { type: 'endlessTripleCrown' }
  | { type: 'challengeZeroStreakDefense' }
  | { type: 'challengeBeat500' }
  | { type: 'challengeUndefeated10' }
  | { type: 'friendRoomAllTablesActive' }
  | { type: 'friendRoomBeatAllMembers' }
  /** Ver.6 Phase 8（ENDLESS Challenge）: 挑戦者として初めてENDLESS ChallengeにWINした。 */
  | { type: 'endlessChallengeWin' }
  /** Ver.6 Phase 8（ENDLESS Challenge）: ホストとして初めて自分のENDLESS Challengeの防衛（相手のLOSE/DRAW）に成功した。 */
  | { type: 'endlessChallengeDefense' }
  | { type: 'challengeCreated' }
  | { type: 'challengeParticipated' }
  | { type: 'challengeWinCount'; threshold: number }
  | { type: 'challengeDefenseCount'; threshold: number }
  | { type: 'challengeWanted' }
  | { type: 'worldBattleFirstPlay' }
  | { type: 'worldBattleWinCount'; threshold: number }
  | { type: 'worldBattleStreak'; threshold: number }
  | { type: 'worldBattleFirstDraw' }
  | { type: 'friendBattleFirstPlay' }
  | { type: 'friendBattlePlayCount'; threshold: number }
  | { type: 'noMiss'; threshold: number }
  | { type: 'battleDecidingStat'; stat: 'baseDopaPercent' | 'accuracy' | 'maxCombo' | 'medianCorrectReactionMs' }
  | { type: 'battleMirror' }
  | { type: 'battleComeback' }
  | { type: 'officialPlayCount'; threshold: number }

/**
 * 実績のカテゴリ（Achievement画面のフィルタタブに使う）。
 * Ver.6 Phase 10（実績拡張ラウンド）: 'dopa'/'endless'の既存2値は維持しつつ（既存実績の
 * categoryフィールドを書き換える必要がないようにするため）、新規5カテゴリを追加した。
 */
export type AchievementCategory = 'dopa' | 'endless' | 'challenge' | 'worldBattle' | 'friendBattle' | 'special' | 'grind'

/**
 * 実績定義（config/achievements.ts）。id/name/description/unlockConditionを分離し、名称だけの差し替えを容易にする。
 * Ver.6 Phase 10（実績拡張ラウンド）: rarity/secretを追加。
 * - rarity: 'rare'は解除演出を強化する対象（500%・100勝・250勝・20連勝・1000プレイ・Secret系）。
 * - secret: trueの場合、未解除時はAchievement画面で名称・条件を「？？？」に隠す
 *   （鏡写し・大逆転など、条件を知らない方が面白いもの限定。基本的な進捗系実績は対象外）。
 */
export interface AchievementDef {
  id: AchievementId
  name: string
  description: string
  unlockCondition: AchievementUnlockCondition
  category: AchievementCategory
  /** categoryが'endless'の場合のみ存在。Achievement画面のカード上に難易度バッジを出すために使う。 */
  endlessDifficulty?: EndlessDifficulty
  rarity?: 'rare'
  secret?: boolean
  /**
   * 次フェーズ（item 130、追加最終調整ラウンド）: secret指定の実績限定。未解放中でも
   * 見られる、答えそのものではない方向性だけのヒント文（TitleDetailModal.tsxの
   * 「？ HINT」ボタンから表示）。通常の（secretでない）実績では設定しない。
   */
  hint?: string
}

/**
 * Ver.6 Phase 5: Title（称号）のid。現時点ではAchievementIdと1対1だが、将来Titleが
 * Achievement以外（Ranking順位・Challenge等）からも解放されうるため、型としては
 * AchievementIdへ固定せず別名として分離してある。
 */
export type TitleId = string

/**
 * 次フェーズ（Profile/Heart UI強化ラウンド、item 7/8）: Title専用の5段階レアリティ。
 * AchievementDef.rarity（'rare'の1値だけ・実績解除演出の強弱フラグ）とは完全に別物
 * （意図も値域も異なるため、既存のAchievementDef.rarityを拡張・流用せず、Title側に
 * 専用の型・専用のフィールド名を新設して混同を避ける）。難易度の低い順に
 * COMMON → RARE → EPIC → LEGENDARY → MYTHIC。
 */
export type TitleRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic'

/** Title定義（config/titles.ts）。今回は仮称（例: "DOPA 300%"）でよい。 */
export interface TitleDef {
  id: TitleId
  name: string
  description: string
  unlockedByAchievementId: AchievementId
  /** 称号のレアリティ（item 7/8）。既存のENDLESS難易度配色・AchievementDef.rarityとは別の表現系。 */
  rarity: TitleRarity
}

/**
 * 次フェーズ（DOPA PASS基盤ラウンド）: ゲームコア／UIがPASS関連の権限を確認する唯一の
 * キー集合。「hasDopaPass」のような単一bool値を各所に散らすのではなく、
 * payment/entitlementRepository.tsのEntitlementRepository.hasEntitlement(key)を通して
 * だけ確認する——現時点ではDOPA_PASS所有が常にこの5つ全てを意味するが（1:1写像）、
 * 将来の商品構成変更（例: PRIVATE_ROOM_CREATEだけの単体販売）があっても、ゲームコアの
 * 呼び出し側は一切書き換えずに済む設計にするための抽象境界。
 */
export type EntitlementKey = 'DOPA_PASS' | 'PRIVATE_ROOM_CREATE' | 'UNLIMITED_HEART' | 'AD_FREE' | 'FULL_HISTORY'

/**
 * Ver.6 Phase 5: 共通プレイヤー記録。既存storage（bestPercentV4・EndlessBestV1×3）を
 * 二重管理せず、utils/playerStatsRepository.tsが読み取り専用のビューとして組み立てる。
 * worldBattle*は将来のリアルタイム対戦実装後に初めて値を持つ（今回は常にundefined、
 * 偽の0としてUIへ表示しない）。
 */
export interface PlayerStats {
  maxDopaPercent: number
  endlessBeginnerBest: number
  endlessIntermediateBest: number
  endlessAdvancedBest: number
  achievementCount: number
  /** 将来用（世界対戦実装後）。今回は常にundefined。 */
  worldBattleWins?: number
  /** 将来用（世界対戦実装後）。今回は常にundefined。 */
  worldBattleMaxStreak?: number
}

/**
 * Ver.6 Phase 5: 将来のRanking6種類の識別子。Elo/rating/勝率ランキングは作らない
 * （ユーザー指示）。worldBattle系2種は対戦実装後に初めて値を持つカテゴリとして
 * 先に型だけ用意する。
 */
export type RankingCategoryId =
  | 'maxDopaPercent'
  | 'endlessBeginner'
  | 'endlessIntermediate'
  | 'endlessAdvanced'
  | 'worldBattleWins'
  | 'worldBattleMaxStreak'
