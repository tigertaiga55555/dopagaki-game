import { PRESET_ICONS } from '../config/profileConfig'
import { TITLE_DEFS } from '../config/titles'
import { isValidCountryCode } from '../i18n/countryCodes'
import { isSupportedLocale } from '../i18n/localeCodes'
import type {
  ChallengeConditions,
  ChallengeMode,
  ChallengePerformance,
  ChallengeProblemSet,
  ChallengeProblemSetItem,
  CreateChallengeAttemptInput,
  CreateChallengeInput,
} from '../challenge/types'
import type { AvatarRef, EndlessDifficulty } from '../types'

const KNOWN_TITLE_IDS = new Set(TITLE_DEFS.map((t) => t.id))

/**
 * Ver.6 Phase 5.1（Challengeバックエンド基盤）: 「任意のクライアント入力をそのまま信用しない」
 * というユーザー指示に基づき、Worker（src/worker/index.ts）がD1へ書き込む前に必ず通す
 * 検証ロジック。DOM・Workersランタイムに依存しない純粋関数のみで構成するため、vitestで
 * モックなしに直接テストできる。
 *
 * 1項目でも不正ならinvalid（理由付き）を返す——部分的に信用して一部だけ補正する、
 * という曖昧な扱いは一切しない。
 */
const MAX_NICKNAME_LENGTH = 40
const MAX_PLAYER_ID_LENGTH = 128
// Ver.6 Phase 5.2: 通常モード（0〜120%）は60秒間で理論上200問を超えうるため、
// Phase 5.1時点の200/32000から引き上げた（それでも無制限ではない、明確な上限）。
const MAX_PROBLEM_SET_ITEMS = 300
const MAX_PROBLEM_SET_JSON_BYTES = 60_000
const MAX_QUESTION_TYPE_LENGTH = 80
const MAX_TAG_LENGTH = 40
const MAX_SCORE = 100_000

const CHALLENGE_MODES: ChallengeMode[] = ['normal', 'finalTrial', 'challenge500', 'endless']

const ENDLESS_DIFFICULTIES: EndlessDifficulty[] = ['beginner', 'intermediate', 'advanced']

function isNonEmptyString(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= maxLength
}

function isFiniteNumberInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function validateAvatar(value: unknown): value is AvatarRef {
  if (typeof value !== 'object' || value === null) return false
  const avatar = value as Partial<AvatarRef>
  if (avatar.kind === 'preset') {
    return typeof avatar.iconId === 'string' && (PRESET_ICONS as string[]).includes(avatar.iconId)
  }
  if (avatar.kind === 'remoteCustom') {
    // Ver.6 Phase 5.1時点ではまだどの画面からも生成されない（将来のサーバー画像用の型だけ先に許容する）。
    return typeof avatar.url === 'string' && avatar.url.length > 0 && avatar.url.length <= 2000
  }
  return false
}

function validateProblemSetItem(value: unknown): value is ChallengeProblemSetItem {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Partial<ChallengeProblemSetItem>
  if (!isNonEmptyString(item.type, MAX_QUESTION_TYPE_LENGTH)) return false
  if (item.targetTimeMs !== undefined && !isFiniteNumberInRange(item.targetTimeMs, 0, 60_000)) return false
  if (item.tags !== undefined) {
    if (!Array.isArray(item.tags) || item.tags.length > 20) return false
    if (!item.tags.every((t) => typeof t === 'string' && t.length <= MAX_TAG_LENGTH)) return false
  }
  if (typeof item.data !== 'object' || item.data === null || Array.isArray(item.data)) return false
  return true
}

function validateProblemSet(value: unknown): value is ChallengeProblemSet {
  if (typeof value !== 'object' || value === null) return false
  const set = value as Partial<ChallengeProblemSet>
  if (set.version !== 1) return false
  if (!Array.isArray(set.items) || set.items.length === 0 || set.items.length > MAX_PROBLEM_SET_ITEMS) return false
  if (!set.items.every(validateProblemSetItem)) return false
  // シリアライズ後のサイズも必ず検証する（1項目ずつは妥当でも、件数×サイズで肥大化するD1行を防ぐ）。
  if (JSON.stringify(set).length > MAX_PROBLEM_SET_JSON_BYTES) return false
  return true
}

function validateConditions(value: unknown, mode: ChallengeMode): value is ChallengeConditions {
  if (typeof value !== 'object' || value === null) return false
  const conditions = value as Partial<ChallengeConditions>
  if (conditions.mode !== mode) return false
  // Ver.6 Phase 8（ENDLESS Challenge）: mode==='endless'の場合のみendlessDifficultyが必須。
  if (mode === 'endless') {
    return typeof conditions.endlessDifficulty === 'string' && ENDLESS_DIFFICULTIES.includes(conditions.endlessDifficulty as EndlessDifficulty)
  }
  return true
}

/**
 * Ver.6 Phase 5.3（Challenge勝敗判定強化）: ChallengePerformanceの検証。
 * 比較用の数値を使うため、各フィールドが有限・妥当な範囲の値であることを厳格に確認する
 * （クライアントが勝敗を操作できる余地を一切残さない——特にmaxCombo・accuracy等を
 * 不当に大きい/小さい値へ偽装しても、ここで弾かれる）。
 */
function validateChallengePerformance(value: unknown): value is ChallengePerformance {
  if (typeof value !== 'object' || value === null) return false
  const perf = value as Partial<ChallengePerformance>
  if (!isFiniteNumberInRange(perf.finalDopaPercent, 0, MAX_SCORE)) return false
  if (!isFiniteNumberInRange(perf.baseDopaPercent, 0, MAX_SCORE)) return false
  if (!isFiniteNumberInRange(perf.accuracy, 0, 1)) return false
  if (!isFiniteNumberInRange(perf.maxCombo, 0, MAX_SCORE)) return false
  if (perf.medianCorrectReactionMs !== null && !isFiniteNumberInRange(perf.medianCorrectReactionMs, 0, 600_000)) return false
  return true
}

/** null（未装備）、または実在するTitleDef.idのいずれかだけを許可する（任意の文字列を信用しない）。 */
function isValidEquippedTitle(value: unknown): value is string | null {
  if (value === null) return true
  return typeof value === 'string' && KNOWN_TITLE_IDS.has(value)
}

/**
 * 次フェーズ（item 157-159、挑戦状受信画面のプロフィール表示を通常プロフィールと統一）:
 * creatorSubTitleIdsは必ず要素数2の配列で、各要素はcreatorEquippedTitleと同じ検証
 * （null、またはKNOWN_TITLE_IDSに実在するid）を通す。
 */
function isValidSubTitleIds(value: unknown): value is [string | null, string | null] {
  if (!Array.isArray(value) || value.length !== 2) return false
  return value.every((v) => isValidEquippedTitle(v))
}

export interface ValidationResult {
  ok: boolean
  value?: CreateChallengeInput
  message?: string
}

export function validateCreateChallengeInput(raw: unknown): ValidationResult {
  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, message: 'request body must be a JSON object' }
  }
  const input = raw as Partial<CreateChallengeInput>

  if (!isNonEmptyString(input.creatorPlayerId, MAX_PLAYER_ID_LENGTH)) {
    return { ok: false, message: 'creatorPlayerId is required' }
  }
  if (!isNonEmptyString(input.creatorNickname, MAX_NICKNAME_LENGTH)) {
    return { ok: false, message: 'creatorNickname is required' }
  }
  if (!validateAvatar(input.creatorIcon)) {
    return { ok: false, message: 'creatorIcon is invalid' }
  }
  if (!isValidEquippedTitle(input.creatorEquippedTitle)) {
    return { ok: false, message: 'creatorEquippedTitle must be a known title id or null' }
  }
  if (!isValidSubTitleIds(input.creatorSubTitleIds)) {
    return { ok: false, message: 'creatorSubTitleIds must be a 2-element array of known title ids or null' }
  }
  if (typeof input.creatorHasPass !== 'boolean') {
    return { ok: false, message: 'creatorHasPass must be a boolean' }
  }
  // [国・地域設定ラウンド拡張] 自己申告で偽装の実害が無いため拒否はしない——不正/未知のコードは
  // 黙ってnull(未設定)へ正規化するだけ(validateRankingSubmitFieldsと同じ方針)。
  const creatorCountryCode = isValidCountryCode(input.creatorCountryCode) ? input.creatorCountryCode : null
  // [多言語対応OGP追加ラウンド] creatorCountryCode同様、自己申告で偽装の実害が無いため拒否はしない——
  // 不正/未知の値は黙ってnull(='ja'扱い)へ正規化するだけ。
  const creatorLocale = isSupportedLocale(input.creatorLocale) ? input.creatorLocale : null
  if (typeof input.mode !== 'string' || !CHALLENGE_MODES.includes(input.mode as ChallengeMode)) {
    return { ok: false, message: 'mode is invalid' }
  }
  if (!validateProblemSet(input.problemSet)) {
    return { ok: false, message: 'problemSet is invalid' }
  }
  if (!validateConditions(input.conditions, input.mode as ChallengeMode)) {
    return { ok: false, message: 'conditions is invalid or does not match mode' }
  }
  if (!isFiniteNumberInRange(input.creatorScore, 0, MAX_SCORE)) {
    return { ok: false, message: 'creatorScore is invalid' }
  }

  // Ver.6 Phase 8（ENDLESS Challenge）: ENDLESSにはDOPA%/正答率等のperformance概念が
  // 存在しないため、modeで完全に分岐する。creatorScoreはホストのSTREAK数（整数）として扱う。
  // Ver.6 Phase 10（実績拡張ラウンド）: 旧来の最低STREAK作成条件（初級10／中級5／上級3）は
  // 完全撤廃した。0 STREAK（TARGET 0）でも必ずChallengeを作成できる——低記録・クソプレイも
  // ネタとして共有できることに価値がある、というユーザー指示による。
  if (input.mode === 'endless') {
    if (input.performance !== null && input.performance !== undefined) {
      return { ok: false, message: 'performance must be null for endless challenges' }
    }
    if (!Number.isInteger(input.creatorScore)) {
      return { ok: false, message: 'creatorScore (host streak) must be an integer for endless challenges' }
    }
  } else if (!validateChallengePerformance(input.performance)) {
    return { ok: false, message: 'performance is invalid' }
  }

  return {
    ok: true,
    value: {
      creatorPlayerId: input.creatorPlayerId,
      creatorNickname: input.creatorNickname,
      creatorIcon: input.creatorIcon as AvatarRef,
      creatorEquippedTitle: input.creatorEquippedTitle ?? null,
      creatorSubTitleIds: input.creatorSubTitleIds as [string | null, string | null],
      creatorHasPass: input.creatorHasPass as boolean,
      creatorCountryCode,
      creatorLocale,
      mode: input.mode as ChallengeMode,
      problemSet: input.problemSet as ChallengeProblemSet,
      conditions: input.conditions as ChallengeConditions,
      creatorScore: input.creatorScore as number,
      performance: input.mode === 'endless' ? null : (input.performance as ChallengePerformance),
    },
  }
}

/** Challenge IDとしてURLに載せる値の形式チェック（D1へクエリを投げる前の最終防衛）。 */
export function isValidChallengeId(id: string): boolean {
  return /^[A-Za-z0-9_-]{1,64}$/.test(id)
}

export interface RankingSubmitFieldsResult {
  ok: boolean
  value?: { nickname: string; avatarJson: string; equippedTitleId: string | null; countryCode: string | null }
  message?: string
}

/**
 * [オンラインランキング最終監査での修正] POST /api/ranking/submitのnickname/avatar/
 * equippedTitleIdは、既存のCreateChallengeInput/AttemptInputと同じ「上位100件として公開
 * 表示される」入力でありながら、見落として検証をかけていなかった（nicknameの文字数だけ
 * 40文字に切っていたのみで、avatarは無検証のまま丸ごとJSON化してD1へ保存、
 * equippedTitleIdもKNOWN_TITLE_IDSと無関係に任意の文字列をそのまま信用していた）。
 * これは「APIの直接操作による不正登録防止」要件に対する実質的な穴——curl等でAPIを直接叩けば
 * (a) 本人が所有していない称号をランキング上で自称できる、(b) 巨大なavatarオブジェクトを
 * 送ってD1の行サイズを肥大化させられる、の2つが可能だった。既存のvalidateCreateChallengeInput
 * と全く同じ検証関数（isNonEmptyString/validateAvatar/isValidEquippedTitle）をそのまま流用する。
 */
export function validateRankingSubmitFields(raw: {
  nickname?: unknown
  avatar?: unknown
  equippedTitleId?: unknown
  countryCode?: unknown
}): RankingSubmitFieldsResult {
  if (!isNonEmptyString(raw.nickname, MAX_NICKNAME_LENGTH)) {
    return { ok: false, message: 'nickname is invalid' }
  }
  if (!validateAvatar(raw.avatar)) {
    return { ok: false, message: 'avatar is invalid' }
  }
  const equippedTitleId = raw.equippedTitleId ?? null
  if (!isValidEquippedTitle(equippedTitleId)) {
    return { ok: false, message: 'equippedTitleId must be a known title id or null' }
  }
  // [国・地域設定ラウンド] 自己申告で偽装の実害が無いため拒否はしない——ISO 3166-1 alpha-2の
  // 既知コードでなければ黙ってnull(未設定)へ正規化するだけ(他の列と同じ方針、index.ts
  // handleUpsertPublicProfileのコメント参照)。
  const countryCode = isValidCountryCode(raw.countryCode) ? raw.countryCode : null
  return {
    ok: true,
    value: {
      nickname: raw.nickname,
      avatarJson: JSON.stringify(raw.avatar),
      equippedTitleId,
      countryCode,
    },
  }
}

export interface AttemptValidationResult {
  ok: boolean
  value?: CreateChallengeAttemptInput
  message?: string
}

/**
 * Ver.6 Phase 5.2（Challenge機能完成）: POST /api/challenges/:id/attemptsの入力検証。
 * challengeIdはURLパス由来（既にisValidChallengeIdで検証済みの前提）のためここでは
 * 見ない。resultやattemptNumberはクライアントから一切受け取らず、常にサーバー側
 * （index.ts）がcreatorScoreとの比較・countForPlayerの結果から確定させる
 * （クライアントが勝敗や挑戦回数を自己申告できる余地を一切残さない）。
 */
/**
 * Ver.6 Phase 8（ENDLESS Challenge）: modeを引数で受け取るようになった
 * （呼び出し側=index.tsが、先にChallenge本体を取得してからこの検証を呼ぶ構成に変更した。
 * ENDLESSかどうかでperformance必須/scoreの意味が変わるため、検証時点でmodeが必要）。
 */
export function validateCreateChallengeAttemptInput(raw: unknown, challengeId: string, mode: ChallengeMode): AttemptValidationResult {
  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, message: 'request body must be a JSON object' }
  }
  const input = raw as Partial<CreateChallengeAttemptInput>

  if (!isNonEmptyString(input.playerId, MAX_PLAYER_ID_LENGTH)) {
    return { ok: false, message: 'playerId is required' }
  }
  if (!isNonEmptyString(input.nickname, MAX_NICKNAME_LENGTH)) {
    return { ok: false, message: 'nickname is required' }
  }
  if (!validateAvatar(input.avatar)) {
    return { ok: false, message: 'avatar is invalid' }
  }
  if (!isValidEquippedTitle(input.equippedTitle)) {
    return { ok: false, message: 'equippedTitle must be a known title id or null' }
  }
  // [国・地域設定ラウンド拡張] creatorCountryCode同様、自己申告で偽装の実害が無いため拒否はしない。
  const countryCode = isValidCountryCode(input.countryCode) ? input.countryCode : null
  if (!isFiniteNumberInRange(input.score, 0, MAX_SCORE)) {
    return { ok: false, message: 'score is invalid' }
  }

  if (mode === 'endless') {
    // ENDLESS Challengeのscoreは挑戦者が実際に記録したSTREAK数（整数）。
    if (!Number.isInteger(input.score)) {
      return { ok: false, message: 'score (streak) must be an integer for endless challenges' }
    }
  } else if (!validateChallengePerformance(input.performance)) {
    return { ok: false, message: 'performance is invalid' }
  }

  return {
    ok: true,
    value: {
      challengeId,
      playerId: input.playerId,
      nickname: input.nickname,
      avatar: input.avatar as AvatarRef,
      equippedTitle: input.equippedTitle ?? null,
      countryCode,
      score: input.score as number,
      performance: mode === 'endless' ? null : (input.performance as ChallengePerformance),
    },
  }
}
