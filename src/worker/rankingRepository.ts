import type { AuthContext } from './auth'
import type { RankingCategoryId } from '../types'
import { getPassState } from './entitlementsRepository'

/**
 * [オンラインランキング正式実装] 旧実装（utils/rankingRepository.ts）は「自己ベスト表示のみ」
 * （サーバーを一切介さないlocalStorage直読み）だった。このファイルはその正式版——
 * サーバー確定の全世界ランキング（上位100件＋自分の順位）を提供する。
 *
 * カテゴリは2系統に分かれる（worker/index.tsのハンドラ側でどちらかに振り分ける）:
 *
 * - ソロ系（maxDopaPercent/endlessBeginner/endlessIntermediate/endlessAdvanced）:
 *   このファイルの ranking_best テーブルが正本。DOPA RUSH/ENDLESSは元々クライアント内だけで
 *   完結する複雑な判定ロジック（反応速度・COMBO・タイプ別正答率等、多数のミニゲームを横断する
 *   PlayStats全体）を持ち、これをサーバー側で丸ごと再現して「本当にそのプレイが行われたか」を
 *   暗号学的に証明することは、既存のソロプレイ体験を壊すリスクと再実装コストに対して
 *   現実的ではないと判断した（詳細は下のsubmitSoloRun()コメント）。代わりに
 *   トークン・境界値・経過時間・レート制限の多層防御を行う——「検証不能なローカル記録を
 *   無条件で信頼しない」という要求を満たす、現実的な範囲での対策。
 *
 * - 世界対戦系（worldBattleWins/worldBattleMaxStreak）: 新しいテーブルを一切追加しない。
 *   既存のplayer_battle_stats（BattleRoom DOがmode==='world'の試合確定時にだけ書き込む、
 *   既にサーバー確定済みのデータ、battleRepository.ts）を読むだけ——BattleRoom.tsには
 *   このラウンドで一切手を入れていない。
 *
 * 誠実な既知のギャップ（最終報告書にも記載）:
 * - ソロ系はaccount連携時にdevice→accountへマージする（下のmergeDeviceRankingIntoAccount）が、
 *   世界対戦系（player_battle_stats）はこれまで一度もマージされておらず（この機能追加以前からの
 *   既存の制約）、このラウンドでもBattleRoom.tsを変更しない方針上、player_id単位のままで
 *   ランキングに出す。同一アカウントで複数端末から世界対戦をプレイした場合、端末ごとに別の
 *   ランキング行になる。
 * - ソロ系の不正対策はトークン・境界値・経過時間・レート制限によるものであり、App Attest/
 *   Play Integrity等の端末アテステーションのような暗号学的証明は行っていない。クライアントを
 *   直接操作できる行為者（APIを直接叩く・改造クライアントを使う等）に対しては、依然として
 *   不正なスコアを登録される残存リスクがある。
 */

export const SOLO_RANKING_CATEGORIES: ReadonlySet<RankingCategoryId> = new Set([
  'maxDopaPercent',
  'endlessBeginner',
  'endlessIntermediate',
  'endlessAdvanced',
])

export const BATTLE_RANKING_CATEGORIES: ReadonlySet<RankingCategoryId> = new Set(['worldBattleWins', 'worldBattleMaxStreak'])

export function isSoloRankingCategory(category: string): category is RankingCategoryId {
  return SOLO_RANKING_CATEGORIES.has(category as RankingCategoryId)
}
export function isBattleRankingCategory(category: string): category is RankingCategoryId {
  return BATTLE_RANKING_CATEGORIES.has(category as RankingCategoryId)
}

/** worker/appleIap.ts expectedAppAccountTokenIdentity()と同じ命名規則。accountId優先。 */
export function rankingIdentityKey(auth: AuthContext): string {
  return auth.accountId ? `account:${auth.accountId}` : `device:${auth.playerId}`
}

const VALUE_BOUNDS: Record<string, { min: number; max: number }> = {
  // 既存の限界突破チャレンジ（Challenge500）が定義する理論上の最大値と同じ上限。
  maxDopaPercent: { min: 0, max: 500 },
  // ENDLESSに理論上の上限は無いが、桁あふれ・明らかな不正値を弾くための十分大きい天井。
  endlessBeginner: { min: 0, max: 9999 },
  endlessIntermediate: { min: 0, max: 9999 },
  endlessAdvanced: { min: 0, max: 9999 },
}

const TOKEN_TTL_MS = 3 * 60 * 60 * 1000 // 3時間（中断・再開を許容しつつ、無制限の先行発行は防ぐ）
const MAX_SUBMISSIONS_PER_HOUR = 20
// [最終監査での修正] 従来submitSoloRun側にしかレート制限が無く、start-run自体は無制限に
// 何度でも呼べた。通常プレイはカテゴリ開始ごとに1回しか呼ばないため、この上限に正規ユーザーが
// 到達することは実質無い——悪意ある呼び出し側がトークンを大量に先行発行してranking_run_tokens
// を肥大化させる行為（D1の書き込み負荷・ストレージ消費）だけを機械的に弾く。
const MAX_TOKEN_ISSUANCE_PER_HOUR = 30

/**
 * 発行から提出までの最短経過時間。「実際にプレイした」ことの証明にはならない
 * （トークン発行後にsleepするだけで満たせる）が、スクリプトによる即時連打・
 * 明らかに人間の反応速度を超える連続提出だけは機械的に弾ける。
 */
function minDurationMsFor(category: RankingCategoryId, value: number): number {
  if (category === 'maxDopaPercent') return 5_000
  // ENDLESSは1問ごとに最低限のインタラクションが必要なため、claim値に比例した下限を設ける。
  return Math.max(3_000, value * 300)
}

export type IssueRunTokenResult =
  | { ok: true; token: string; expiresAtMs: number }
  | { ok: false; reason: 'unknown_category' | 'rate_limited' }

export async function issueRunToken(db: D1Database, auth: AuthContext, category: string, nowMs: number): Promise<IssueRunTokenResult> {
  if (!isSoloRankingCategory(category)) return { ok: false, reason: 'unknown_category' }

  const identityKey = rankingIdentityKey(auth)
  const since = nowMs - 60 * 60 * 1000
  const recentIssued = await db
    .prepare(`SELECT COUNT(*) as cnt FROM ranking_run_tokens WHERE identity_key = ? AND issued_at >= ?`)
    .bind(identityKey, since)
    .first<{ cnt: number }>()
  if ((recentIssued?.cnt ?? 0) >= MAX_TOKEN_ISSUANCE_PER_HOUR) return { ok: false, reason: 'rate_limited' }

  const token = crypto.randomUUID()
  const expiresAtMs = nowMs + TOKEN_TTL_MS
  await db
    .prepare(`INSERT INTO ranking_run_tokens (token, identity_key, category_id, issued_at, expires_at, consumed_at) VALUES (?, ?, ?, ?, ?, NULL)`)
    .bind(token, identityKey, category, nowMs, expiresAtMs)
    .run()
  return { ok: true, token, expiresAtMs }
}

export interface SubmitSoloRunInput {
  token: string
  category: string
  value: number
  nickname: string
  avatarJson: string
  equippedTitleId: string | null
  /** [国・地域設定ラウンド] ISO 3166-1 alpha-2コード。自己申告・未設定可(CEO指示)。 */
  countryCode: string | null
}

export type SubmitSoloRunResult =
  | { ok: true; isNewBest: boolean; value: number }
  | { ok: false; reason: 'unknown_category' | 'invalid_value' | 'invalid_token' | 'token_expired' | 'token_already_consumed' | 'too_fast' | 'rate_limited' }

/**
 * ソロモード（DOPA RUSH/ENDLESS）のスコア提出。既存のcomputeFinalResult/useEndlessGame側の
 * official（公式プレイ）判定とは完全に独立した、サーバー側だけの検証——クライアントの
 * official=trueという主張自体も信用の起点にしない。
 *
 * 起動開始時に発行されたrunToken（issueRunToken）を1回だけ消費できる。既に消費済み・
 * 期限切れ・存在しない・identity/categoryが一致しない、のいずれかであれば拒否する。
 */
export async function submitSoloRun(db: D1Database, auth: AuthContext, input: SubmitSoloRunInput, nowMs: number): Promise<SubmitSoloRunResult> {
  if (!isSoloRankingCategory(input.category)) return { ok: false, reason: 'unknown_category' }
  const bounds = VALUE_BOUNDS[input.category]
  if (!Number.isFinite(input.value) || !Number.isInteger(input.value) || input.value < bounds.min || input.value > bounds.max) {
    return { ok: false, reason: 'invalid_value' }
  }

  const identityKey = rankingIdentityKey(auth)
  const tokenRow = await db
    .prepare(`SELECT identity_key, category_id, issued_at, expires_at, consumed_at FROM ranking_run_tokens WHERE token = ?`)
    .bind(input.token)
    .first<{ identity_key: string; category_id: string; issued_at: number; expires_at: number; consumed_at: number | null }>()
  if (!tokenRow || tokenRow.identity_key !== identityKey || tokenRow.category_id !== input.category) {
    return { ok: false, reason: 'invalid_token' }
  }
  if (tokenRow.consumed_at !== null) return { ok: false, reason: 'token_already_consumed' }
  if (tokenRow.expires_at < nowMs) return { ok: false, reason: 'token_expired' }

  // 使い捨てトークンをここで即座に消費する（この後の判定結果に関わらず、同じトークンの
  // 再利用は二度と成立しない——境界値・レート制限で後から拒否される場合でも、
  // 同じトークンを使った再試行を許さない）。
  const consume = await db
    .prepare(`UPDATE ranking_run_tokens SET consumed_at = ? WHERE token = ? AND consumed_at IS NULL`)
    .bind(nowMs, input.token)
    .run()
  if (!consume.meta || consume.meta.changes !== 1) return { ok: false, reason: 'token_already_consumed' }

  if (nowMs - tokenRow.issued_at < minDurationMsFor(input.category, input.value)) {
    return { ok: false, reason: 'too_fast' }
  }

  const since = nowMs - 60 * 60 * 1000
  const recentCount = await db
    .prepare(`SELECT COUNT(*) as cnt FROM ranking_submission_log WHERE identity_key = ? AND submitted_at >= ?`)
    .bind(identityKey, since)
    .first<{ cnt: number }>()
  if ((recentCount?.cnt ?? 0) >= MAX_SUBMISSIONS_PER_HOUR) return { ok: false, reason: 'rate_limited' }

  await db.prepare(`INSERT INTO ranking_submission_log (identity_key, submitted_at) VALUES (?, ?)`).bind(identityKey, nowMs).run()

  const result = await upsertRankingBestIfHigher(
    db,
    auth,
    identityKey,
    input.category,
    input.value,
    input.nickname,
    input.avatarJson,
    input.equippedTitleId,
    input.countryCode,
    nowMs,
  )
  return { ok: true, isNewBest: result.isNewBest, value: result.value }
}

/**
 * [過去記録移行ラウンド] submitSoloRun()とmigrateLegacyBest()共通の「既存のranking_best.value
 * より高い場合だけ上書きする」更新本体。既存の自己ベストを絶対に下げない（CEO指示）。
 */
async function upsertRankingBestIfHigher(
  db: D1Database,
  auth: AuthContext,
  identityKey: string,
  category: string,
  value: number,
  nickname: string,
  avatarJson: string,
  equippedTitleId: string | null,
  countryCode: string | null,
  nowMs: number,
): Promise<{ isNewBest: boolean; value: number }> {
  const existing = await db
    .prepare(`SELECT value FROM ranking_best WHERE identity_key = ? AND category_id = ?`)
    .bind(identityKey, category)
    .first<{ value: number }>()
  const isNewBest = !existing || value > existing.value
  if (isNewBest) {
    // [ランキング×プロフィール連携ラウンド] ランキング上でDOPA PASS所有者のアイコンを
    // 金枠で囲む(CEO指示)ための所有状態スナップショット。nickname/avatar/称号と同じ
    // 「提出時点のスナップショット」方式だが、ここだけはクライアントの自己申告を一切
    // 受け取らず、サーバー権威のgetPassState()で検証した値だけを保存する——PASSバッジは
    // 「購入特典の可視化」そのものであり、自己申告を信用すると無料ユーザーが金枠を
    // 偽装できてしまう(他のスナップショット列と違い、偽装の実害があるため特別扱いする)。
    const passState = await getPassState(db, auth)
    await db
      .prepare(
        `INSERT INTO ranking_best (identity_key, category_id, value, achieved_at, nickname, avatar_json, equipped_title_id, country_code, has_dopa_pass, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(identity_key, category_id) DO UPDATE SET
           value = excluded.value, achieved_at = excluded.achieved_at, nickname = excluded.nickname,
           avatar_json = excluded.avatar_json, equipped_title_id = excluded.equipped_title_id,
           country_code = excluded.country_code,
           has_dopa_pass = excluded.has_dopa_pass, updated_at = excluded.updated_at`,
      )
      .bind(identityKey, category, value, nowMs, nickname, avatarJson, equippedTitleId, countryCode, passState.owned ? 1 : 0, nowMs)
      .run()
  }
  return { isNewBest, value: isNewBest ? value : existing!.value }
}

export interface MigrateLegacyBestInput {
  category: string
  value: number
  nickname: string
  avatarJson: string
  equippedTitleId: string | null
  /** [国・地域設定ラウンド] ISO 3166-1 alpha-2コード。自己申告・未設定可(CEO指示)。 */
  countryCode: string | null
}

export type MigrateLegacyBestResult =
  | { ok: true; applied: boolean; value: number }
  | { ok: false; reason: 'unknown_category' | 'invalid_value' | 'already_migrated' }

/**
 * [過去記録移行ラウンド] CEO指示「ランキング実装以前からプレイしていた既存ユーザーの
 * 過去の自己ベストもオンラインランキングに反映してほしい」への対応。ソロ系4カテゴリ
 * （maxDopaPercent/endlessBeginner/endlessIntermediate/endlessAdvanced）限定——世界対戦系
 * 2カテゴリ（worldBattleWins/worldBattleMaxStreak）は既にplayer_battle_stats（サーバー
 * 確定済み）を直接参照しているため、この移行を経由せずとも既にランキングへ反映されている
 * （isSoloRankingCategoryで弾かれるため、呼んでも'unknown_category'になる）。
 *
 * submitSoloRun()の不正対策（issueRunToken発行→経過時間チェック→レート制限、「今まさに
 * プレイした」ことの検証が前提）は、過去の記録を一括で持ち込むこの用途には原理的に
 * 当てはまらない（トークンを発行して即座に提出しても「速すぎる」判定にはならないが、
 * 意味のある検証にもならない）。代わりに、この移行専用の現実的な対策を課す:
 *
 *  1. identity_key×category_idの組み合わせごとに生涯1回だけ（migrations/0022の
 *     ranking_legacy_migrations、PRIMARY KEY制約そのものをロックとして使う——事前の
 *     SELECTだけに頼ると同時リクエストの競合で二重適用されうるため、INSERT自体の成否を
 *     正とする。auth.tsのdevice_credentials登録と同じ方針）。
 *  2. 値は既存のVALUE_BOUNDS（ライブプレイにも適用される理論上限、maxDopaPercentなら
 *     0〜500）を超えない——異常値の機械的な検出。
 *  3. 認証済みのidentity（authenticateRequestを通過したAuthContext）からのみ受け付ける
 *     ——任意の他人のidentityKeyを騙って移行することはできない。
 *  4. 既存の自己ベストより高い場合のみ上書き（upsertRankingBestIfHigher、submitSoloRunと
 *     全く同じisNewBest方式）——既存の記録を絶対に下げない。
 *  5. 移行の試行自体（申告値・実際に適用されたか）をranking_legacy_migrationsに記録し、
 *     新規ライブプレイ由来の記録（ranking_best単体では区別がつかない）と区別できる監査証跡
 *     として残す。
 *
 * 誠実な既知の残存リスク（最終報告書にも記載）: localStorageの値はクライアントの自己申告で
 * あり、暗号学的な正当性証明は不可能（CEO了承済み——「過去のlocalStorage記録は完全な
 * 正当性検証ができないことを理解しています」）。アプリの再インストールは正規の新規端末登録
 * と区別がつかないため、理論上は「端末を再インストールし、改変したlocalStorage値を一度だけ
 * 移行申告する」行為を完全には防げない——これはsubmitSoloRun側の既存コメントが述べる
 * 「クライアントを直接操作できる行為者には残存リスクがある」という既存の前提の範囲内であり、
 * 新規ライブプレイ側の不正対策（issueRunToken+経過時間+レート制限）は一切変更・弱体化して
 * いない。
 */
export async function migrateLegacyBest(db: D1Database, auth: AuthContext, input: MigrateLegacyBestInput, nowMs: number): Promise<MigrateLegacyBestResult> {
  if (!isSoloRankingCategory(input.category)) return { ok: false, reason: 'unknown_category' }
  const bounds = VALUE_BOUNDS[input.category]
  if (!Number.isFinite(input.value) || !Number.isInteger(input.value) || input.value < bounds.min || input.value > bounds.max) {
    return { ok: false, reason: 'invalid_value' }
  }

  const identityKey = rankingIdentityKey(auth)

  try {
    await db
      .prepare(`INSERT INTO ranking_legacy_migrations (identity_key, category_id, migrated_at, claimed_value, applied) VALUES (?, ?, ?, ?, 0)`)
      .bind(identityKey, input.category, nowMs, input.value)
      .run()
  } catch {
    return { ok: false, reason: 'already_migrated' }
  }

  const result = await upsertRankingBestIfHigher(
    db,
    auth,
    identityKey,
    input.category,
    input.value,
    input.nickname,
    input.avatarJson,
    input.equippedTitleId,
    input.countryCode,
    nowMs,
  )

  if (result.isNewBest) {
    await db
      .prepare(`UPDATE ranking_legacy_migrations SET applied = 1 WHERE identity_key = ? AND category_id = ?`)
      .bind(identityKey, input.category)
      .run()
  }

  return { ok: true, applied: result.isNewBest, value: result.value }
}

export interface RankingEntry {
  rank: number
  identityKey: string
  value: number
  /**
   * [多言語化追加対応ラウンド] getBattleTop()経由(player_public_profilesへのLEFT JOIN)では、
   * プロフィールを一度も作成していないプレイヤーの行でnullになりうる(低頻度の異常系)。
   * サーバー側は閲覧者のlocaleを知らないため、固定の日本語フォールバック文字列で埋めずnullの
   * まま返す——表示文字列化はクライアント側(RankingScreen.tsx、t.ranking.nicknameNotSet)が行う。
   */
  nickname: string | null
  avatarJson: string
  equippedTitleId: string | null
  /** [国・地域設定ラウンド] ISO 3166-1 alpha-2コード。自己申告・未設定の場合null(CEO指示)。 */
  countryCode: string | null
  /** [ランキング×プロフィール連携ラウンド] DOPA PASS所有者のアイコンを金枠で囲むためのフラグ。 */
  hasDopaPass: boolean
  achievedAt: number
}

/** [同率順位] 標準的な競技順位（1,1,3,4,...）。valueが同じ行は同じ順位を共有する。 */
function assignRanks<T extends { value: number }>(rows: T[]): (T & { rank: number })[] {
  let lastValue: number | null = null
  let lastRank = 0
  return rows.map((row, index) => {
    if (lastValue === null || row.value !== lastValue) {
      lastRank = index + 1
      lastValue = row.value
    }
    return { ...row, rank: lastRank }
  })
}

/**
 * [順位表示統一ラウンド] 「上位limit位(同率含む)」の境界となる値(=limit位の記録値)を求める。
 * 該当件数がlimit以下ならnull(閾値不要、全件がランクイン対象)を返す。countSql/floorSqlは
 * 呼び出し元が用意する、同じWHERE句を持つクエリ文字列——新しいテーブル・列は一切追加しない。
 */
async function topLimitFloorValue(
  db: D1Database,
  countSql: string,
  countBinds: unknown[],
  floorSql: string,
  floorBinds: unknown[],
  limit: number,
): Promise<number | null> {
  const countRow = await db
    .prepare(countSql)
    .bind(...countBinds)
    .first<{ cnt: number }>()
  if ((countRow?.cnt ?? 0) <= limit) return null
  const floorRow = await db
    .prepare(floorSql)
    .bind(...floorBinds)
    .first<{ value: number }>()
  return floorRow?.value ?? null
}

/**
 * [順位表示統一ラウンド] CEO指示「同率100位は全員ランクインとする」への対応。従来は
 * 単純な`LIMIT 100`で、同率100位の中から更に`achieved_at ASC`で絞り込んでいた（例えば
 * 100位が3人同率でも、先に記録した1人だけが上位100件に残り、残り2人は一覧から漏れていた）。
 * 「100位の記録値(floorValue)」をあらかじめ求め、その値以上の行を全て取得することで、
 * 同率100位を取りこぼさない。1-indexedでlimit位目の値を求めるためOFFSETはlimit-1。
 */
export async function getSoloTop(db: D1Database, category: string, limit: number): Promise<RankingEntry[]> {
  if (!isSoloRankingCategory(category)) return []
  const floorValue = await topLimitFloorValue(
    db,
    `SELECT COUNT(*) as cnt FROM ranking_best WHERE category_id = ?`,
    [category],
    `SELECT value FROM ranking_best WHERE category_id = ? ORDER BY value DESC, achieved_at ASC LIMIT 1 OFFSET ?`,
    [category, limit - 1],
    limit,
  )
  const query =
    floorValue === null
      ? `SELECT identity_key, value, achieved_at, nickname, avatar_json, equipped_title_id, country_code, has_dopa_pass
       FROM ranking_best WHERE category_id = ? ORDER BY value DESC, achieved_at ASC`
      : `SELECT identity_key, value, achieved_at, nickname, avatar_json, equipped_title_id, country_code, has_dopa_pass
       FROM ranking_best WHERE category_id = ? AND value >= ? ORDER BY value DESC, achieved_at ASC`
  const binds = floorValue === null ? [category] : [category, floorValue]
  const { results } = await db
    .prepare(query)
    .bind(...binds)
    .all<{
      identity_key: string
      value: number
      achieved_at: number
      nickname: string
      avatar_json: string
      equipped_title_id: string | null
      country_code: string | null
      has_dopa_pass: number
    }>()
  return assignRanks(
    results.map((r) => ({
      identityKey: r.identity_key,
      value: r.value,
      achievedAt: r.achieved_at,
      nickname: r.nickname,
      avatarJson: r.avatar_json,
      equippedTitleId: r.equipped_title_id,
      countryCode: r.country_code,
      hasDopaPass: r.has_dopa_pass === 1,
    })),
  )
}

export interface MyRankResult {
  value: number | null
  rank: number | null
}

/** [ランキング×プロフィール連携ラウンド2] getSoloMyRankの共通本体。identityKeyを直接渡せるようにし、getRankingProfile()からも（authを経由せず）再利用できるようにした。 */
async function soloValueAndRank(db: D1Database, identityKey: string, category: string): Promise<MyRankResult> {
  const mine = await db.prepare(`SELECT value FROM ranking_best WHERE identity_key = ? AND category_id = ?`).bind(identityKey, category).first<{ value: number }>()
  if (!mine) return { value: null, rank: null }
  const higher = await db
    .prepare(`SELECT COUNT(*) as cnt FROM ranking_best WHERE category_id = ? AND value > ?`)
    .bind(category, mine.value)
    .first<{ cnt: number }>()
  return { value: mine.value, rank: (higher?.cnt ?? 0) + 1 }
}

export async function getSoloMyRank(db: D1Database, auth: AuthContext, category: string): Promise<MyRankResult> {
  if (!isSoloRankingCategory(category)) return { value: null, rank: null }
  return soloValueAndRank(db, rankingIdentityKey(auth), category)
}

/**
 * worldBattleWins/worldBattleMaxStreakは既存のplayer_battle_statsを読むだけ（新規の書き込みは一切行わない）。
 *
 * [ランキング×プロフィール連携ラウンド2] has_dopa_passは意図的にplayer_public_profiles側の
 * 列を使わない——あのテーブルのhas_dopa_passはクライアントが自己申告したスナップショット
 * （worker/index.ts handleUpsertPublicProfile、サーバー側の検証を一切経由しない）であり、
 * 無料ユーザーが自己申告だけで金枠を偽装できてしまう実際の抜け穴だった（ソロ系カテゴリの
 * ranking_best.has_dopa_passはgetPassState()で検証済みのため安全だが、世界対戦系だけこの
 * 抜け穴が残っていた）。account_devices→account_entitlements、またはdevice_entitlements
 * への直接JOINに置き換え、getPassState()と同じ判定ロジック（account連携済みなら
 * accountEntitlements、未連携ならdeviceEntitlements）をSQL側でそのまま再現する。
 */
export async function getBattleTop(db: D1Database, category: string, limit: number): Promise<RankingEntry[]> {
  if (!isBattleRankingCategory(category)) return []
  const column = category === 'worldBattleWins' ? 'wins' : 'max_streak'
  // [順位表示統一ラウンド] getSoloTopと同じ「floorValue以上を全件取得」方式で同率100位の
  // 取りこぼしを防ぐ（コメントはgetSoloTop参照）。
  const floorValue = await topLimitFloorValue(
    db,
    `SELECT COUNT(*) as cnt FROM player_battle_stats WHERE ${column} > 0`,
    [],
    `SELECT ${column} as value FROM player_battle_stats WHERE ${column} > 0 ORDER BY ${column} DESC, updated_at ASC LIMIT 1 OFFSET ?`,
    [limit - 1],
    limit,
  )
  const { results } = await db
    .prepare(
      `SELECT s.player_id as player_id, s.${column} as value, s.updated_at as achieved_at,
              p.nickname as nickname, p.avatar_json as avatar_json, p.equipped_title_id as equipped_title_id,
              p.country_code as country_code,
              CASE WHEN ad.account_id IS NOT NULL THEN (ae.account_id IS NOT NULL) ELSE (de.player_id IS NOT NULL) END as has_dopa_pass
       FROM player_battle_stats s
       LEFT JOIN player_public_profiles p ON p.player_id = s.player_id
       LEFT JOIN account_devices ad ON ad.player_id = s.player_id
       LEFT JOIN account_entitlements ae ON ae.account_id = ad.account_id AND ae.entitlement_key = 'DOPA_PASS'
       LEFT JOIN device_entitlements de ON de.player_id = s.player_id AND de.entitlement_key = 'DOPA_PASS'
       WHERE s.${column} > 0${floorValue === null ? '' : ` AND s.${column} >= ?`}
       ORDER BY s.${column} DESC, s.updated_at ASC`,
    )
    .bind(...(floorValue === null ? [] : [floorValue]))
    .all<{
      player_id: string
      value: number
      achieved_at: number
      nickname: string | null
      avatar_json: string | null
      equipped_title_id: string | null
      country_code: string | null
      has_dopa_pass: number | null
    }>()
  return assignRanks(
    results.map((r) => ({
      identityKey: `device:${r.player_id}`,
      value: r.value,
      achievedAt: r.achieved_at,
      nickname: r.nickname,
      avatarJson: r.avatar_json ?? '{}',
      equippedTitleId: r.equipped_title_id,
      countryCode: r.country_code,
      hasDopaPass: r.has_dopa_pass === 1,
    })),
  )
}

export async function getBattleMyRank(db: D1Database, playerId: string, category: string): Promise<MyRankResult> {
  if (!isBattleRankingCategory(category)) return { value: null, rank: null }
  const column = category === 'worldBattleWins' ? 'wins' : 'max_streak'
  const mine = await db.prepare(`SELECT ${column} as value FROM player_battle_stats WHERE player_id = ?`).bind(playerId).first<{ value: number }>()
  if (!mine || mine.value <= 0) return { value: mine ? mine.value : null, rank: null }
  const higher = await db
    .prepare(`SELECT COUNT(*) as cnt FROM player_battle_stats WHERE ${column} > ?`)
    .bind(mine.value)
    .first<{ cnt: number }>()
  return { value: mine.value, rank: (higher?.cnt ?? 0) + 1 }
}

/** [ランキング×プロフィール連携ラウンド2] 指定accountIdに連携済みの全playerId。0件なら空配列。 */
async function getAccountDeviceIds(db: D1Database, accountId: string): Promise<string[]> {
  const { results } = await db.prepare(`SELECT player_id FROM account_devices WHERE account_id = ?`).bind(accountId).all<{ player_id: string }>()
  return results.map((r) => r.player_id)
}

/**
 * [ランキング×プロフィール連携ラウンド2] 指定したplayerId群（1件なら未連携の端末、複数件なら
 * アカウント連携済みの全端末）を横断して世界対戦カテゴリの値を集計する。worldBattleWinsは
 * 複数端末の合計（「累計」の定義どおり）、worldBattleMaxStreakは複数端末中の最大値。
 * rankは既存のgetBattleTop/getBattleMyRankと同じ「生のplayer_battle_stats行との比較」で
 * 算出する——他のアカウント連携済みユーザー側がランキング一覧上は常に未集計の単一端末行の
 * ままである点を踏まえると厳密な全体整合ではないが、「このプロフィール閲覧者自身の記録を
 * 正しく見せる」という目的に対しては、既存の制約の中で現実的な近似である（最終報告書に記載）。
 */
async function battleValueAndRank(db: D1Database, playerIds: string[], category: string): Promise<MyRankResult> {
  if (playerIds.length === 0) return { value: null, rank: null }
  const column = category === 'worldBattleWins' ? 'wins' : 'max_streak'
  const aggFn = category === 'worldBattleWins' ? 'SUM' : 'MAX'
  const placeholders = playerIds.map(() => '?').join(',')
  const row = await db
    .prepare(`SELECT ${aggFn}(${column}) as value FROM player_battle_stats WHERE player_id IN (${placeholders})`)
    .bind(...playerIds)
    .first<{ value: number | null }>()
  const value = row?.value ?? null
  if (value === null || value <= 0) return { value: null, rank: null }
  const higher = await db
    .prepare(`SELECT COUNT(*) as cnt FROM player_battle_stats WHERE ${column} > ?`)
    .bind(value)
    .first<{ cnt: number }>()
  return { value, rank: (higher?.cnt ?? 0) + 1 }
}

/**
 * [ランキング×プロフィール連携ラウンド2] 複数端末が紐づく場合は最後に同期された
 * （最新のupdated_at）プロフィールを使う——CEO指示「称号は取得可能な最新の装着中の称号を
 * 表示してください」どおり。has_dopa_passはここでは選ばない（player_public_profiles側の
 * この列はクライアント自己申告のスナップショットで検証を経ていないため——getBattleTopの
 * コメント参照。DOPA PASS所有状態は必ずgetPassState()で別途検証する）。
 */
async function mostRecentPublicProfile(
  db: D1Database,
  playerIds: string[],
): Promise<{
  nickname: string
  avatar_json: string
  equipped_title_id: string | null
  sub_title_1: string | null
  sub_title_2: string | null
  country_code: string | null
} | null> {
  if (playerIds.length === 0) return null
  const placeholders = playerIds.map(() => '?').join(',')
  return db
    .prepare(
      `SELECT nickname, avatar_json, equipped_title_id, sub_title_1, sub_title_2, country_code FROM player_public_profiles
       WHERE player_id IN (${placeholders}) ORDER BY updated_at DESC LIMIT 1`,
    )
    .bind(...playerIds)
    .first<{
      nickname: string
      avatar_json: string
      equipped_title_id: string | null
      sub_title_1: string | null
      sub_title_2: string | null
      country_code: string | null
    }>()
}

/** [ランキング×プロフィール連携ラウンド2] identityKeyから、getPassState()を再利用するためだけのAuthContext相当値を組み立てる（本人の認証とは無関係、他人の識別子からの変換専用）。 */
function authContextFromIdentityKey(identityKey: string): AuthContext {
  if (identityKey.startsWith('account:')) return { playerId: '', accountId: identityKey.slice('account:'.length) }
  return { playerId: identityKey.slice('device:'.length), accountId: null }
}

export interface RankingProfile {
  nickname: string | null
  avatarJson: string | null
  equippedTitleId: string | null
  /**
   * [称号3つ表示ラウンド] サブ1/サブ2。hasDopaPassがfalseの場合は必ず[null, null]
   * （下のgetRankingProfile()本体でgetPassState()の検証結果により強制する——
   * player_public_profiles側に偽装された値が残っていても、ここで無害化される）。
   */
  subTitleIds: [string | null, string | null]
  countryCode: string | null
  hasDopaPass: boolean
  categories: Record<string, MyRankResult>
}

/**
 * [ランキング×プロフィール連携ラウンド2] ランキングの行をタップした際の「簡易プロフィール」
 * 詳細表示（その他の記録を見る）用。全6カテゴリの自己ベスト＋順位と、最新の装着中称号・
 * ニックネーム・アイコン・DOPA PASS所有状態をまとめて返す。
 *
 * 誠実な既知のギャップ: ソロ系カテゴリ（ranking_best）はアカウント連携時に正しくマージ
 * 済みのため、identityKeyをそのまま使えば正確。世界対戦系（player_battle_stats）はこれまで
 * 一度もマージされていないため（ファイル先頭のコメント参照）、アカウント連携済みの場合は
 * ここで初めて「連携済みの全端末を横断して集計」する。この集計はこの関数専用で、世界対戦
 * ランキング本体（getBattleTop/getBattleMyRank）の表示・順位算出には一切影響しない
 * （既存のWorld Battle機能・公開ランキング一覧は無変更）。
 */
export async function getRankingProfile(db: D1Database, identityKey: string): Promise<RankingProfile> {
  const isAccount = identityKey.startsWith('account:')
  const linkedPlayerIds = isAccount ? await getAccountDeviceIds(db, identityKey.slice('account:'.length)) : [identityKey.slice('device:'.length)]

  const categories: Record<string, MyRankResult> = {}
  for (const category of SOLO_RANKING_CATEGORIES) {
    categories[category] = await soloValueAndRank(db, identityKey, category)
  }
  for (const category of BATTLE_RANKING_CATEGORIES) {
    categories[category] = await battleValueAndRank(db, linkedPlayerIds, category)
  }

  const profile = await mostRecentPublicProfile(db, linkedPlayerIds)
  const passState = await getPassState(db, authContextFromIdentityKey(identityKey))

  return {
    nickname: profile?.nickname ?? null,
    avatarJson: profile?.avatar_json ?? null,
    equippedTitleId: profile?.equipped_title_id ?? null,
    // [称号3つ表示ラウンド] 無料ユーザーによるサブ称号偽装を防止(CEO指示)——
    // player_public_profiles側の値は書き込み時点でも既にgetPassState()で検証済みだが、
    // 「書き込み後にPASSが失効した」ケースにも対応するため、読み取り時にも
    // 今まさに検証したhasDopaPassでもう一段ガードする(多層防御)。
    subTitleIds: passState.owned ? [profile?.sub_title_1 ?? null, profile?.sub_title_2 ?? null] : [null, null],
    countryCode: profile?.country_code ?? null,
    hasDopaPass: passState.owned,
    categories,
  }
}

/**
 * アカウント連携直後に1回呼ぶ（entitlementsRepository.promoteDeviceToAccountと同じ
 * タイミング）。deviceが持つ各カテゴリの自己ベストのうち、account側より高い値だけを
 * account側へ「コピー」する。
 *
 * [最終監査での修正] entitlementsRepository.promoteDeviceToAccount（PASS/HEART）は
 * device側の行を消さない方針だが、それは非公開データ（ユーザー本人以外には見えない）
 * だから問題にならない。ranking_bestは上位100件として「公開」されるため、同じ方針を
 * そのまま流用すると、連携後もdevice:<playerId>の行がaccount:<accountId>の行と並んで
 * 「別人の記録」としてランキングに残り続けてしまう（同一人物の二重掲載）。
 * auth.tsのaccount_devicesテーブルにより、連携後このデバイスからの以降のリクエストは
 * 常にauth.accountIdを持つ（=以降は必ずaccount:<accountId>キーでしか提出されない）ため、
 * device:<playerId>の行はコピー後は二度と更新されない「幽霊行」になる。そのため
 * コピー完了後、device側のranking_best行は（コピーされたかどうかに関わらず）削除する。
 */
export async function mergeDeviceRankingIntoAccount(db: D1Database, playerId: string, accountId: string, nowMs: number): Promise<void> {
  const deviceKey = `device:${playerId}`
  const accountKey = `account:${accountId}`
  const { results } = await db
    .prepare(
      `SELECT category_id, value, achieved_at, nickname, avatar_json, equipped_title_id, country_code, has_dopa_pass FROM ranking_best WHERE identity_key = ?`,
    )
    .bind(deviceKey)
    .all<{
      category_id: string
      value: number
      achieved_at: number
      nickname: string
      avatar_json: string
      equipped_title_id: string | null
      country_code: string | null
      has_dopa_pass: number
    }>()

  if (results.length === 0) return

  for (const row of results) {
    const accountRow = await db
      .prepare(`SELECT value FROM ranking_best WHERE identity_key = ? AND category_id = ?`)
      .bind(accountKey, row.category_id)
      .first<{ value: number }>()
    if (accountRow && accountRow.value >= row.value) continue
    await db
      .prepare(
        `INSERT INTO ranking_best (identity_key, category_id, value, achieved_at, nickname, avatar_json, equipped_title_id, country_code, has_dopa_pass, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(identity_key, category_id) DO UPDATE SET
           value = excluded.value, achieved_at = excluded.achieved_at, nickname = excluded.nickname,
           avatar_json = excluded.avatar_json, equipped_title_id = excluded.equipped_title_id,
           country_code = excluded.country_code,
           has_dopa_pass = excluded.has_dopa_pass, updated_at = excluded.updated_at`,
      )
      .bind(
        accountKey,
        row.category_id,
        row.value,
        row.achieved_at,
        row.nickname,
        row.avatar_json,
        row.equipped_title_id,
        row.country_code,
        row.has_dopa_pass,
        nowMs,
      )
      .run()
  }

  // コピーの成否に関わらず、device側の行はここで消す（公開ランキング上の二重掲載防止）。
  await db.prepare(`DELETE FROM ranking_best WHERE identity_key = ?`).bind(deviceKey).run()
}

/** アカウント/デバイス削除時に呼ぶ。指定identityのランキング登録・保留トークン・提出ログ・移行記録を消す。 */
export async function deleteRankingDataForIdentity(db: D1Database, identityKey: string): Promise<void> {
  await db.batch([
    db.prepare(`DELETE FROM ranking_best WHERE identity_key = ?`).bind(identityKey),
    db.prepare(`DELETE FROM ranking_run_tokens WHERE identity_key = ?`).bind(identityKey),
    db.prepare(`DELETE FROM ranking_submission_log WHERE identity_key = ?`).bind(identityKey),
    // [過去記録移行ラウンド] アカウント/デバイス削除後に同じ端末で再登録した場合、
    // 新しいidentity_keyになるため、この削除自体がロックの再利用を許す抜け穴にはならない
    // （削除されたidentity_key自体は二度と再利用されない設計、auth.ts参照）。
    db.prepare(`DELETE FROM ranking_legacy_migrations WHERE identity_key = ?`).bind(identityKey),
  ])
}
