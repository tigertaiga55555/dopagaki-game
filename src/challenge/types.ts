import type { LocaleCode } from '../i18n/localeCodes'
import type { AvatarRef, ChallengePerformance, ChallengeProblemSetItem, EndlessDifficulty } from '../types'

/**
 * Ver.6 Phase 5.1（Challengeバックエンド基盤）: クライアント（Worker API呼び出し側）と
 * Worker（src/worker/）の両方から参照する、Challenge機能の共有型定義。
 *
 * このファイルはReact・DOM・Workersランタイムのいずれにも依存しない純粋な型定義のみを
 * 置く（既存のengine/*.tsと同じ方針）。これにより、クライアント側（将来のChallenge
 * 送信・結果画面UI）とWorker側（src/worker/index.ts）が同じ型を安全に共有できる。
 *
 * ChallengeProblemSetItem自体はtypes.ts（FinalResultV4.recordedProblemSetと同じ型）で
 * 定義し、ここではそれを再エクスポートするだけにする（循環import回避のため、
 * types.ts→challenge/types.tsの一方向依存に統一する）。
 */
export type { ChallengeProblemSetItem, ChallengePerformance }

/**
 * Challengeの元になったプレイモード。既存のFinalResultV4が持つ3つの経路に加え、
 * Ver.6 Phase 8（ENDLESS Challenge）で'endless'を追加した。
 */
export type ChallengeMode = 'normal' | 'finalTrial' | 'challenge500' | 'endless'

/** 保存形式のバージョン。将来問題データの形を変える場合はversionを上げて両対応する。 */
export interface ChallengeProblemSet {
  version: 1
  items: ChallengeProblemSetItem[]
}

/**
 * プレイ条件。現時点ではmodeの重複保持がほとんどだが、mode==='endless'の場合のみ
 * endlessDifficultyが必須になる（初級/中級/上級でTARGETの意味・最低作成条件が変わるため）。
 */
export interface ChallengeConditions {
  mode: ChallengeMode
  /** Ver.6 Phase 8（ENDLESS Challenge）: mode==='endless'の場合のみ必須。それ以外では未使用。 */
  endlessDifficulty?: EndlessDifficulty
}

export interface ChallengeRecord {
  id: string
  creatorPlayerId: string
  creatorNickname: string
  creatorIcon: AvatarRef
  creatorEquippedTitle: string | null
  /**
   * 次フェーズ（item 157-159、挑戦状受信画面のプロフィール表示を通常プロフィールと統一）:
   * creatorEquippedTitleと全く同じ「作成時点のローカルプロフィールのスナップショット」
   * 方式（profileStorage.tsのPlayerProfile.subTitleIdsと同じ型・同じ意味）。サーバー側の
   * 中央アカウント/entitlement管理は無いため、推測で埋めず、必ず作成時点の値をそのまま
   * 保存する。このmigration以前に作成された既存Challengeは[null, null]（後方互換、
   * 推測で埋めない）。
   */
  creatorSubTitleIds: [string | null, string | null]
  /**
   * 次フェーズ（item 157-159）: 作成時点でDOPA PASSを所有していたかのスナップショット。
   * creatorEquippedTitle同様、後からPASSを購入/解約してもこの値は変わらない
   * （「送った時点」の見た目を保つという既存のchallenges.creator_*と同じ非正規化方針）。
   * このmigration以前に作成された既存Challengeはfalse（後方互換、推測で埋めない）。
   */
  creatorHasPass: boolean
  /**
   * [国・地域設定ラウンド拡張] 作成時点のローカルプロフィール（PlayerProfile.countryCode）の
   * スナップショット（creatorEquippedTitle/creatorSubTitleIdsと全く同じ方式）。自己申告の
   * ISO 3166-1 alpha-2コード、またはnull（未設定）。サーバー側の権威検証は行わない
   * （country_codeに偽装の実害は無いため、isValidCountryCodeで不正値を黙ってnullへ
   * 正規化するだけ——ranking/friends側のcountryCodeと同じ方針）。このmigration
   * （0024）以前に作成された既存Challengeはnull（後方互換、推測で埋めない）。
   */
  creatorCountryCode: string | null
  /**
   * [多言語対応OGP追加ラウンド] 作成時点のクライアント表示言語（useLocale()）のスナップショット。
   * creatorEquippedTitle/creatorCountryCode等と全く同じ「作成時点のローカル状態」方式——
   * 後から作成者が言語を切り替えてもこの値は変わらない。/challenge/:idのOGPカードを
   * 「共有元の言語」で表示するためだけに使い、Challengeの作成/参加/勝敗判定ロジックには
   * 一切関与しない。このmigration（0026）以前に作成された既存Challengeはnull
   * （後方互換、推測で埋めない——OGP生成側はnullを'ja'として扱う）。
   */
  creatorLocale: LocaleCode | null
  mode: ChallengeMode
  problemSet: ChallengeProblemSet
  conditions: ChallengeConditions
  creatorScore: number
  createdAt: number
  /**
   * Ver.6 Phase 5.3（Challenge勝敗判定強化）: 作成者の基準performance。
   * このmigration以前に作成された既存Challengeにはnull（推測で埋めない）。
   * nullの場合、挑戦の勝敗判定はcreatorScoreだけを使った旧ルールにフォールバックする
   * （src/worker/index.ts参照）。Ver.6 Phase 8（ENDLESS Challenge）: mode==='endless'の
   * 場合は常にnull（ENDLESSにはDOPA%/正答率等のperformance概念が存在しないため。
   * creatorScoreにホストのSTREAK数をそのまま入れる）。
   */
  performance: ChallengePerformance | null
}

/** 新規作成時、mode==='endless'以外は必ずperformanceを持つ（endlessのみnullを許可）。 */
export type CreateChallengeInput = Omit<ChallengeRecord, 'id' | 'createdAt' | 'performance'> & {
  performance: ChallengePerformance | null
}

/**
 * Ver.6 Phase 5.3（Challenge勝敗判定強化）: 勝敗を決めた比較項目。優先順位どおりに
 * finalDopaPercent→baseDopaPercent→accuracy→maxComboで必ず比較し、ここまで全て同値なら
 * 'exactTie'（Ver.6 Phase 8で意味づけを変更：挑戦者LOSE＝作成者防衛 ではなく DRAW）。
 * 'legacyScoreOnly'は、作成者のChallengeがこのmigration以前のものでperformanceを
 * 持たない場合のみ使う、creatorScoreだけを使った旧ルールへのフォールバック。
 * 'medianCorrectReactionMs'はVer.6 Phase 8より前に作成された既存attemptの表示にのみ
 * 残る値で、新規attemptの比較には二度と使われない（通常Challengeの比較から反応速度を
 * 除外したため）。'streak'はVer.6 Phase 8で追加：ENDLESS Challenge専用の比較
 * （ホストSTREAK数 vs 挑戦者STREAK数の単純比較）で確定した場合に使う。
 */
export type ChallengeDecidedBy =
  | 'finalDopaPercent'
  | 'baseDopaPercent'
  | 'accuracy'
  | 'maxCombo'
  | 'medianCorrectReactionMs'
  | 'exactTie'
  | 'legacyScoreOnly'
  | 'streak'

export type ChallengeApiError = 'invalid_input' | 'not_found' | 'not_configured' | 'internal_error'

export type ChallengeApiResult<T> = { ok: true; value: T } | { ok: false; error: ChallengeApiError; message: string }

/**
 * Ver.6 Phase 5.2（Challenge機能完成）: 1回ぶんの挑戦結果。challenge_attemptsテーブルの
 * 1行に対応する。creatorEquippedTitle同様、挑戦者のプロフィールも「挑戦した時点」の
 * スナップショットとして保存する（後からニックネームを変えても過去の挑戦記録の表示は
 * 変わらない——challenges.creator_*と同じ非正規化方針）。
 */
export interface ChallengeAttemptRecord {
  id: string
  challengeId: string
  playerId: string
  nickname: string
  avatar: AvatarRef
  equippedTitle: string | null
  /**
   * [国・地域設定ラウンド拡張] 挑戦時点のローカルプロフィール（PlayerProfile.countryCode）の
   * スナップショット（equippedTitleと全く同じ方式）。自己申告のISO 3166-1 alpha-2コード、
   * またはnull（未設定）。このmigration（0024）以前に作成された既存attemptはnull
   * （後方互換、推測で埋めない）。
   */
  countryCode: string | null
  /** Ver.6 Phase 8（ENDLESS Challenge）: mode==='endless'の場合はscoreに挑戦者のSTREAK数をそのまま入れる。 */
  score: number
  /** Ver.6 Phase 8: 'draw'を追加（通常Challengeの完全同値、およびENDLESS Challengeの同STREAK数）。 */
  result: 'win' | 'lose' | 'draw'
  attemptNumber: number
  createdAt: number
  /**
   * Ver.6 Phase 5.3: 挑戦者自身のperformance。クライアントの自己申告をサーバーが検証した
   * うえで保存する。このmigration以前に作成された既存attemptにはnull。Ver.6 Phase 8:
   * mode==='endless'の場合は常にnull。
   */
  performance: ChallengePerformance | null
  /**
   * Ver.6 Phase 5.3: この挑戦の勝敗を決めた比較項目（サーバー側のcompareChallengePerformanceが
   * 確定）。既存attemptにはnull。
   */
  decidedBy: ChallengeDecidedBy | null
}

/** 新規submit時、mode==='endless'以外は必ずperformanceを持つ（endlessのみnullを許可。result/decidedByはサーバーが確定するため入力に含めない）。 */
export type CreateChallengeAttemptInput = Omit<
  ChallengeAttemptRecord,
  'id' | 'createdAt' | 'attemptNumber' | 'result' | 'decidedBy' | 'performance'
> & { performance: ChallengePerformance | null }

/**
 * 履歴一覧の1件。GET /api/challenges/:id/attemptsが返す形。
 * 無料ユーザーの「直近10件まで」制限はサーバー側のページング（limit）で実現し、
 * challenge_attempts自体は何件あっても削除しない（将来DOPA PASSで全件取得できるよう、
 * limitを外すだけで済む構造にする）。
 */
export interface ChallengeAttemptListResult {
  attempts: ChallengeAttemptRecord[]
  /** サーバー側のlimitに切り詰められて、まだ古い履歴が残っている場合true。 */
  truncated: boolean
}

/**
 * Ver.6 Phase 5.1: 将来の画面（Challenge作成/受諾UI）がこのインターフェースだけに
 * 依存するようにしておくことで、utils/playerStatsRepository.ts・utils/
 * rankingDataSource.ts（Ver.6 Phase 5）と同じ「local-first repository/interface」方針を
 * Challengeにも踏襲する。今回はサーバー実装（remoteChallengeDataSource.ts）だけが存在し、
 * ローカル実装は存在しない（Challengeはそもそも他人と共有する以上、サーバー抜きで
 * 成立しない機能のため）。
 */
export interface ChallengeDataSource {
  createChallenge(input: CreateChallengeInput): Promise<ChallengeApiResult<ChallengeRecord>>
  getChallenge(id: string): Promise<ChallengeApiResult<ChallengeRecord>>
  createAttempt(challengeId: string, input: CreateChallengeAttemptInput): Promise<ChallengeApiResult<ChallengeAttemptRecord>>
  /** limitを渡さない場合、サーバー既定（無料ユーザー相当の直近10件）で返る。 */
  getAttempts(challengeId: string, options?: { playerId?: string; limit?: number }): Promise<ChallengeApiResult<ChallengeAttemptListResult>>
  /**
   * Ver.6 Phase 5.3（送った挑戦状一覧）: 複数のChallenge IDの要約を一括取得する
   * （utils/createdChallengesStorage.tsが保持するcreatedChallengeIds向け）。
   */
  getSummaries(ids: string[]): Promise<ChallengeApiResult<ChallengeSummary[]>>
  /**
   * Ver.6 Phase 5.4（実機QA最終修正）: 複数のChallenge IDについて、playerId視点の
   * 要約（ホスト情報＋自分の挑戦結果）を一括取得する（utils/participatedChallengesStorage.tsが
   * 保持するparticipatedChallengeIds向け）。
   */
  getParticipatedSummaries(ids: string[], playerId: string): Promise<ChallengeApiResult<ParticipatedChallengeSummary[]>>
}

/**
 * Ver.6 Phase 5.3（送った挑戦状一覧）: POST /api/challenges/summariesが返す1件ぶんの要約。
 * ホストが「送った挑戦状」一覧で表示する最低限の情報（基準記録・挑戦者数・総attempt数・
 * 突破者数）だけを持つ、ChallengeRecordより軽量な形。
 */
export interface ChallengeSummary {
  id: string
  mode: ChallengeMode
  creatorScore: number
  createdAt: number
  /** 挑戦したユニークプレイヤー数。 */
  challengerCount: number
  /** 総attempt数（同一プレイヤーの複数回挑戦も全てカウント）。 */
  attemptCount: number
  /** 一度でもWINした（突破した）ユニークプレイヤー数。 */
  clearedCount: number
  /** Ver.6 Phase 10（実績拡張ラウンド）: result='lose'だった挑戦の総数（＝このChallengeでの防衛回数）。Challenge防衛系実績の累計に使う。 */
  defeatedCount: number
  /** Ver.6 Phase 8（ENDLESS Challenge）: mode==='endless'の場合のみ設定される。一覧で「ENDLESS EASY/HARD/DANGER」のように表示するため。 */
  endlessDifficulty?: EndlessDifficulty
}

/**
 * Ver.6 Phase 5.4（実機QA最終修正）: POST /api/challenges/participated-summariesが返す1件ぶんの要約。
 * 「参加したChallenge」一覧（utils/participatedChallengesStorage.tsが保持する
 * participatedChallengeIds向け）で、自分が挑戦した相手（ホスト）の情報と、自分自身の
 * 挑戦結果（挑戦者視点のまま・反転しない）だけを持つ軽量な形。
 */
export interface ParticipatedChallengeSummary {
  id: string
  mode: ChallengeMode
  createdAt: number
  creatorNickname: string
  creatorIcon: AvatarRef
  creatorEquippedTitle: string | null
  /** [国・地域設定ラウンド拡張] ホストのcreatorCountryCodeスナップショット。このmigration（0024）以前のChallengeにはnull。 */
  creatorCountryCode: string | null
  creatorScore: number
  /** ホストの基準performance。このmigration以前のChallengeにはnull。 */
  hostPerformance: ChallengePerformance | null
  /** このChallengeへの自分の挑戦回数。 */
  myAttemptCount: number
  /** 自分の最新attemptのresult（挑戦者視点のまま）。 */
  myLatestResult: 'win' | 'lose' | 'draw'
  /** Ver.6 Phase 8（ENDLESS Challenge）: mode==='endless'の場合のみ設定される。 */
  endlessDifficulty?: EndlessDifficulty
}
