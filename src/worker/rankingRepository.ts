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

  const existing = await db
    .prepare(`SELECT value FROM ranking_best WHERE identity_key = ? AND category_id = ?`)
    .bind(identityKey, input.category)
    .first<{ value: number }>()
  const isNewBest = !existing || input.value > existing.value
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
        `INSERT INTO ranking_best (identity_key, category_id, value, achieved_at, nickname, avatar_json, equipped_title_id, has_dopa_pass, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(identity_key, category_id) DO UPDATE SET
           value = excluded.value, achieved_at = excluded.achieved_at, nickname = excluded.nickname,
           avatar_json = excluded.avatar_json, equipped_title_id = excluded.equipped_title_id,
           has_dopa_pass = excluded.has_dopa_pass, updated_at = excluded.updated_at`,
      )
      .bind(identityKey, input.category, input.value, nowMs, input.nickname, input.avatarJson, input.equippedTitleId, passState.owned ? 1 : 0, nowMs)
      .run()
  }

  return { ok: true, isNewBest, value: isNewBest ? input.value : existing!.value }
}

export interface RankingEntry {
  rank: number
  identityKey: string
  value: number
  nickname: string
  avatarJson: string
  equippedTitleId: string | null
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

export async function getSoloTop(db: D1Database, category: string, limit: number): Promise<RankingEntry[]> {
  if (!isSoloRankingCategory(category)) return []
  const { results } = await db
    .prepare(
      `SELECT identity_key, value, achieved_at, nickname, avatar_json, equipped_title_id, has_dopa_pass
       FROM ranking_best WHERE category_id = ? ORDER BY value DESC, achieved_at ASC LIMIT ?`,
    )
    .bind(category, limit)
    .all<{
      identity_key: string
      value: number
      achieved_at: number
      nickname: string
      avatar_json: string
      equipped_title_id: string | null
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
      hasDopaPass: r.has_dopa_pass === 1,
    })),
  )
}

export interface MyRankResult {
  value: number | null
  rank: number | null
}

export async function getSoloMyRank(db: D1Database, auth: AuthContext, category: string): Promise<MyRankResult> {
  if (!isSoloRankingCategory(category)) return { value: null, rank: null }
  const identityKey = rankingIdentityKey(auth)
  const mine = await db.prepare(`SELECT value FROM ranking_best WHERE identity_key = ? AND category_id = ?`).bind(identityKey, category).first<{ value: number }>()
  if (!mine) return { value: null, rank: null }
  const higher = await db
    .prepare(`SELECT COUNT(*) as cnt FROM ranking_best WHERE category_id = ? AND value > ?`)
    .bind(category, mine.value)
    .first<{ cnt: number }>()
  return { value: mine.value, rank: (higher?.cnt ?? 0) + 1 }
}

/** worldBattleWins/worldBattleMaxStreakは既存のplayer_battle_statsを読むだけ（新規の書き込みは一切行わない）。 */
export async function getBattleTop(db: D1Database, category: string, limit: number): Promise<RankingEntry[]> {
  if (!isBattleRankingCategory(category)) return []
  const column = category === 'worldBattleWins' ? 'wins' : 'max_streak'
  const { results } = await db
    .prepare(
      `SELECT s.player_id as player_id, s.${column} as value, s.updated_at as achieved_at,
              p.nickname as nickname, p.avatar_json as avatar_json, p.equipped_title_id as equipped_title_id,
              p.has_dopa_pass as has_dopa_pass
       FROM player_battle_stats s
       LEFT JOIN player_public_profiles p ON p.player_id = s.player_id
       WHERE s.${column} > 0
       ORDER BY s.${column} DESC, s.updated_at ASC
       LIMIT ?`,
    )
    .bind(limit)
    .all<{
      player_id: string
      value: number
      achieved_at: number
      nickname: string | null
      avatar_json: string | null
      equipped_title_id: string | null
      has_dopa_pass: number | null
    }>()
  return assignRanks(
    results.map((r) => ({
      identityKey: `device:${r.player_id}`,
      value: r.value,
      achievedAt: r.achieved_at,
      nickname: r.nickname ?? '(名前未設定)',
      avatarJson: r.avatar_json ?? '{}',
      equippedTitleId: r.equipped_title_id,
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
    .prepare(`SELECT category_id, value, achieved_at, nickname, avatar_json, equipped_title_id, has_dopa_pass FROM ranking_best WHERE identity_key = ?`)
    .bind(deviceKey)
    .all<{
      category_id: string
      value: number
      achieved_at: number
      nickname: string
      avatar_json: string
      equipped_title_id: string | null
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
        `INSERT INTO ranking_best (identity_key, category_id, value, achieved_at, nickname, avatar_json, equipped_title_id, has_dopa_pass, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(identity_key, category_id) DO UPDATE SET
           value = excluded.value, achieved_at = excluded.achieved_at, nickname = excluded.nickname,
           avatar_json = excluded.avatar_json, equipped_title_id = excluded.equipped_title_id,
           has_dopa_pass = excluded.has_dopa_pass, updated_at = excluded.updated_at`,
      )
      .bind(accountKey, row.category_id, row.value, row.achieved_at, row.nickname, row.avatar_json, row.equipped_title_id, row.has_dopa_pass, nowMs)
      .run()
  }

  // コピーの成否に関わらず、device側の行はここで消す（公開ランキング上の二重掲載防止）。
  await db.prepare(`DELETE FROM ranking_best WHERE identity_key = ?`).bind(deviceKey).run()
}

/** アカウント/デバイス削除時に呼ぶ。指定identityのランキング登録・保留トークン・提出ログを消す。 */
export async function deleteRankingDataForIdentity(db: D1Database, identityKey: string): Promise<void> {
  await db.batch([
    db.prepare(`DELETE FROM ranking_best WHERE identity_key = ?`).bind(identityKey),
    db.prepare(`DELETE FROM ranking_run_tokens WHERE identity_key = ?`).bind(identityKey),
    db.prepare(`DELETE FROM ranking_submission_log WHERE identity_key = ?`).bind(identityKey),
  ])
}
