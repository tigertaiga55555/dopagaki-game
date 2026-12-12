import { HEART_CAP, HEART_INITIAL_COUNT, settleHeartState } from '../heart/heartEngine'
import { SHARE_REWARD_DAILY_CAP } from '../config/shareRewardConfig'
import type { AuthContext } from './auth'

/**
 * iOS化・認証基盤ラウンド（設計書§9,10）: DOPA PASS（entitlement）とHeart残高の
 * server-authoritative実装。クライアントのlocalStorage（payment/entitlementRepository.ts・
 * utils/heartRepository.ts）は今後「表示用キャッシュ」に位置付けが変わる——このファイルが
 * 書き込む値こそが唯一の真実であり、クライアントが自己申告した値を信用して何かを
 * 許可することは一切しない。
 *
 * 権威の所在: AuthContext.accountIdが無い（アカウント未連携のゲスト）間はplayerId単位
 * （device_*テーブル）が権威。アカウント連携後はaccountId単位（account_*テーブル）が
 * 権威になり、そのアカウントに紐付く全デバイスで共有される。
 */

export type GrantPassSource = 'qa_dev' | 'iap_apple' | 'launch_campaign' | 'promotion_from_device'

export interface EffectivePassState {
  owned: boolean
  grantedAt: number | null
  isLaunchCampaignPurchaser: boolean
}

interface PassRow {
  granted_at: number
  metadata_json: string | null
}

function parsePassMetadata(metadataJson: string | null): { isLaunchCampaignPurchaser: boolean } {
  try {
    const parsed = metadataJson ? (JSON.parse(metadataJson) as { isLaunchCampaignPurchaser?: unknown }) : {}
    return { isLaunchCampaignPurchaser: parsed.isLaunchCampaignPurchaser === true }
  } catch {
    return { isLaunchCampaignPurchaser: false }
  }
}

function rowToPassState(row: PassRow | null): EffectivePassState {
  if (!row) return { owned: false, grantedAt: null, isLaunchCampaignPurchaser: false }
  return { owned: true, grantedAt: row.granted_at, ...parsePassMetadata(row.metadata_json) }
}

export async function getPassState(db: D1Database, auth: AuthContext): Promise<EffectivePassState> {
  if (auth.accountId) {
    const row = await db
      .prepare(`SELECT granted_at, metadata_json FROM account_entitlements WHERE account_id = ? AND entitlement_key = 'DOPA_PASS'`)
      .bind(auth.accountId)
      .first<PassRow>()
    return rowToPassState(row)
  }
  const row = await db
    .prepare(`SELECT granted_at, metadata_json FROM device_entitlements WHERE player_id = ? AND entitlement_key = 'DOPA_PASS'`)
    .bind(auth.playerId)
    .first<PassRow>()
  return rowToPassState(row)
}

/**
 * DOPA_PASSの付与。ON CONFLICT DO NOTHINGにより、既に付与済みのplayerId/accountIdへ
 * 再度呼んでも何も起こらない（エラーにもならない）——Apple IAPの検証リトライ・
 * サーバー通知の再送があっても二重付与にならないことの土台（Phase4で利用）。
 */
export async function grantPass(
  db: D1Database,
  auth: AuthContext,
  nowMs: number,
  source: GrantPassSource,
  isLaunchCampaignPurchaser: boolean,
): Promise<void> {
  const metadata = JSON.stringify({ isLaunchCampaignPurchaser })
  if (auth.accountId) {
    await db
      .prepare(
        `INSERT INTO account_entitlements (account_id, entitlement_key, granted_at, source, metadata_json)
         VALUES (?, 'DOPA_PASS', ?, ?, ?) ON CONFLICT (account_id, entitlement_key) DO NOTHING`,
      )
      .bind(auth.accountId, nowMs, source, metadata)
      .run()
    return
  }
  await db
    .prepare(
      `INSERT INTO device_entitlements (player_id, entitlement_key, granted_at, source, metadata_json)
       VALUES (?, 'DOPA_PASS', ?, ?, ?) ON CONFLICT (player_id, entitlement_key) DO NOTHING`,
    )
    .bind(auth.playerId, nowMs, source, metadata)
    .run()
}

export interface EffectiveHeartState {
  count: number
  lastUpdateAt: number
}

async function readHeartRow(db: D1Database, auth: AuthContext): Promise<EffectiveHeartState | null> {
  if (auth.accountId) {
    const row = await db.prepare(`SELECT count, last_update_at FROM account_hearts WHERE account_id = ?`).bind(auth.accountId).first<{ count: number; last_update_at: number }>()
    return row ? { count: row.count, lastUpdateAt: row.last_update_at } : null
  }
  const row = await db.prepare(`SELECT count, last_update_at FROM device_hearts WHERE player_id = ?`).bind(auth.playerId).first<{ count: number; last_update_at: number }>()
  return row ? { count: row.count, lastUpdateAt: row.last_update_at } : null
}

async function writeHeartRow(db: D1Database, auth: AuthContext, state: EffectiveHeartState): Promise<void> {
  if (auth.accountId) {
    await db.prepare(`UPDATE account_hearts SET count = ?, last_update_at = ? WHERE account_id = ?`).bind(state.count, state.lastUpdateAt, auth.accountId).run()
  } else {
    await db.prepare(`UPDATE device_hearts SET count = ?, last_update_at = ? WHERE player_id = ?`).bind(state.count, state.lastUpdateAt, auth.playerId).run()
  }
}

async function initHeartRowIfMissing(db: D1Database, auth: AuthContext, nowMs: number): Promise<EffectiveHeartState> {
  const initial: EffectiveHeartState = { count: HEART_INITIAL_COUNT, lastUpdateAt: nowMs }
  if (auth.accountId) {
    await db
      .prepare(`INSERT INTO account_hearts (account_id, count, last_update_at) VALUES (?, ?, ?) ON CONFLICT (account_id) DO NOTHING`)
      .bind(auth.accountId, initial.count, initial.lastUpdateAt)
      .run()
  } else {
    await db
      .prepare(`INSERT INTO device_hearts (player_id, count, last_update_at) VALUES (?, ?, ?) ON CONFLICT (player_id) DO NOTHING`)
      .bind(auth.playerId, initial.count, initial.lastUpdateAt)
      .run()
  }
  return initial
}

/**
 * 自然回復を清算した上での、現在のHeart状態。既存行が無ければ初期値（5個）で作成する
 * （item 18と同じ「既存/新規ユーザーの区別なく初回は5個から」という挙動を、サーバー側でも
 * そのまま再現する）。清算によって値が変わった場合はD1へ書き戻す。
 */
export async function getEffectiveHeartState(db: D1Database, auth: AuthContext, nowMs: number): Promise<EffectiveHeartState> {
  const existing = await readHeartRow(db, auth)
  const base = existing ?? (await initHeartRowIfMissing(db, auth, nowMs))
  const settled = settleHeartState(base, nowMs)
  if (settled.count !== base.count || settled.lastUpdateAt !== base.lastUpdateAt) {
    await writeHeartRow(db, auth, settled)
  }
  return settled
}

export type ConsumeHeartResult = { ok: true; remaining: number; bypassed: boolean } | { ok: false; remaining: number; reason: 'insufficient' }

/**
 * countdown開始時の1個消費。DOPA_PASS所有者は残高を一切変更せず常にok（既存の
 * `bypass`概念と同じ）。それ以外は、自然回復をまず清算した上で、1本の条件付きUPDATE
 * （`count > 0`の行だけを対象に、CASE式でlastUpdateAtの更新も同じ文の中で決定する）で
 * 原子的に減らす——read-then-writeではないため、同一playerId/accountIdへの同時リクエスト
 * が二重に消費を成功させることは構造的に起こらない（2本目のUPDATEはcount>0を満たさず
 * 0行しか更新しない）。
 */
export async function consumeHeart(db: D1Database, auth: AuthContext, nowMs: number): Promise<ConsumeHeartResult> {
  const pass = await getPassState(db, auth)
  if (pass.owned) {
    const state = await getEffectiveHeartState(db, auth, nowMs)
    return { ok: true, remaining: state.count, bypassed: true }
  }

  // 自然回復の清算を先に反映させる（この時点のcountがHEART_CAP以上なら、次のUPDATEの
  // CASE式はlast_update_atを更新しない分岐を取る——既存クライアント実装と同じ挙動）。
  await getEffectiveHeartState(db, auth, nowMs)

  const result = auth.accountId
    ? await db
        .prepare(
          `UPDATE account_hearts
             SET count = count - 1,
                 last_update_at = CASE WHEN count >= ? THEN ? ELSE last_update_at END
           WHERE account_id = ? AND count > 0`,
        )
        .bind(HEART_CAP, nowMs, auth.accountId)
        .run()
    : await db
        .prepare(
          `UPDATE device_hearts
             SET count = count - 1,
                 last_update_at = CASE WHEN count >= ? THEN ? ELSE last_update_at END
           WHERE player_id = ? AND count > 0`,
        )
        .bind(HEART_CAP, nowMs, auth.playerId)
        .run()

  if (!result.meta || result.meta.changes === 0) {
    // ここで改めてgetEffectiveHeartState()を呼ばない——もし行が無い理由が「本当にcount=0」
    // ではなく「このリクエストの処理中にDELETE /api/device・/api/accountが先に完了した」
    // 場合、getEffectiveHeartStateの「行が無ければ作る」ロジックが、既に削除されたはずの
    // identityへ向けてdevice_hearts/account_heartsの行を復活させてしまう
    // （削除直後のレースでのみ発生する、ごく小さな既知の穴を閉じる）。残高を報告する
    // だけの目的でDBへ書き込みを発生させる必要は無いため、常に0を返す。
    return { ok: false, remaining: 0, reason: 'insufficient' }
  }
  const after = await getEffectiveHeartState(db, auth, nowMs)
  return { ok: true, remaining: after.count, bypassed: false }
}

/**
 * リワード広告視聴・X結果シェア報酬など、無条件の+1付与（1日の上限は呼び出し元の
 * エンドポイント側で別途管理する）。HEART_CAPを超えて持てる既存の設計をそのまま保つ
 * （lastUpdateAtを更新しない単純な加算のため、settleHeartStateの「count>=CAPの間は
 * 回復停止」ロジックが自然に働く）。
 */
export async function grantHeart(db: D1Database, auth: AuthContext, nowMs: number, delta = 1): Promise<EffectiveHeartState> {
  await getEffectiveHeartState(db, auth, nowMs)
  if (auth.accountId) {
    await db.prepare(`UPDATE account_hearts SET count = count + ? WHERE account_id = ?`).bind(delta, auth.accountId).run()
  } else {
    await db.prepare(`UPDATE device_hearts SET count = count + ? WHERE player_id = ?`).bind(delta, auth.playerId).run()
  }
  return getEffectiveHeartState(db, auth, nowMs)
}

export type GrantShareRewardResult = { ok: true; remaining: number } | { ok: false; reason: 'already_granted' | 'daily_cap_reached' }

function dateKeyFor(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10)
}

/**
 * 独立レビューで発見された問題への対応: X結果シェア報酬（+1 Heart）は、AdMob SSVの
 * ような「視聴イベントそのものを暗号学的に検証する」手段が存在しないため
 * （Xに実際にシェアしたかどうかをサーバー側から確認する方法がない）、client側の
 * 自己申告を最終的には信頼するしかない。だが以前の実装はそれを無条件に信頼した上、
 * サーバー側の上限も一切持たなかった——curl/devtoolsから何度でも叩けば無限に
 * +1 Heartを得られた。
 *
 * ここではconfig/shareRewardConfig.tsのSHARE_REWARD_DAILY_CAP（1日2回）をサーバー側
 * でも強制し、かつreward_id（share:<resultId>:<identity>）をPRIMARY KEYにすることで
 * 「同じ結果を何度シェアしても2回目以降は付与しない」という既存クライアント側の
 * ルール（1結果につき1回まで）もサーバー側で裏切らないようにする。admobSsv.tsの
 * ad_reward_grantsと全く同じ「reward_id重複防止 + 日次件数カウント」パターンだが、
 * ユーザー指示の「広告3回＋シェア2回は独立」という設計を保つため、意図的に別の
 * テーブル（share_reward_grants）へ分けている。
 */
export async function grantShareReward(db: D1Database, auth: AuthContext, nowMs: number, resultId: string): Promise<GrantShareRewardResult> {
  const rewardId = `share:${resultId}:${auth.accountId ?? auth.playerId}`
  const existing = await db.prepare(`SELECT reward_id FROM share_reward_grants WHERE reward_id = ?`).bind(rewardId).first()
  if (existing) return { ok: false, reason: 'already_granted' }

  const todayKey = dateKeyFor(nowMs)
  const todayStartMs = Date.parse(`${todayKey}T00:00:00.000Z`)
  const grantedTodayCount = auth.accountId
    ? await db
        .prepare(`SELECT COUNT(*) as cnt FROM share_reward_grants WHERE account_id = ? AND granted_at >= ?`)
        .bind(auth.accountId, todayStartMs)
        .first<{ cnt: number }>()
    : await db
        .prepare(`SELECT COUNT(*) as cnt FROM share_reward_grants WHERE player_id = ? AND granted_at >= ?`)
        .bind(auth.playerId, todayStartMs)
        .first<{ cnt: number }>()
  if ((grantedTodayCount?.cnt ?? 0) >= SHARE_REWARD_DAILY_CAP) return { ok: false, reason: 'daily_cap_reached' }

  await db
    .prepare(`INSERT INTO share_reward_grants (reward_id, player_id, account_id, granted_at) VALUES (?, ?, ?, ?)`)
    .bind(rewardId, auth.accountId ? null : auth.playerId, auth.accountId, nowMs)
    .run()

  const state = await grantHeart(db, auth, nowMs, 1)
  return { ok: true, remaining: state.count }
}

/**
 * アカウント連携の直後に1回だけ呼ぶ、「コピー（移動ではない）」による昇格。
 *
 * - DOPA_PASS: デバイス側が所有していて、かつアカウント側がまだ持っていない場合だけ、
 *   アカウント側へも付与する（ON CONFLICT DO NOTHINGのため、既にアカウント側が
 *   所有していれば何も変わらない＝デバイス側の付与が上書きで消えることもない）。
 * - Heart: アカウント側にまだheart行が無い場合だけ、デバイス側の清算済みの残高を
 *   アカウントの初期値としてコピーする。既にアカウント側に行があるなら触れない
 *   （同じデバイスの再リンクや、別デバイスをさらに連携した場合に、Heartが
 *   二重にクレジットされることを防ぐ）。
 * - device側の行は削除しない（Apple IAP restore・デバイス変更・アカウント削除後の
 *   復元のために、デバイス単体の記録を残しておく）。
 */
export async function promoteDeviceToAccount(db: D1Database, playerId: string, accountId: string, nowMs: number): Promise<void> {
  const deviceAuth: AuthContext = { playerId, accountId: null }
  const devicePass = await getPassState(db, deviceAuth)
  if (devicePass.owned) {
    await grantPass(db, { playerId, accountId }, nowMs, 'promotion_from_device', devicePass.isLaunchCampaignPurchaser)

    // 独立レビューで発見された問題への対応(item 4): 上のgrantPassはaccount_entitlementsへ
    // 直接書き込むだけで、appleIap.revokePassForOriginalTransaction()が参照する
    // iap_transactionsには何の記録も残さない。そのためこのデバイスのPASSがApple IAP購入
    // 由来だった場合、「ゲストとして購入→アカウント連携→Appleでリファンド」という順序を
    // 踏むと、revokePassForOriginalTransaction()はiap_transactionsをoriginal_transaction_id
    // で検索するためこのaccount側のコピーを見つけられず、device側だけ剥奪されてaccount側の
    // PASSが永久に残ってしまう。
    //
    // ここでこのデバイス自身の（revoked_atがまだ無い）iap_transactions行を探し、見つかれば
    // handleRestoreOnTokenMismatchの`:restored:`と同じ「コピーの記録」パターンで
    // `:promoted:`行をaccount_id向けに追加しておく——これにより後のリファンドが
    // 正しくこのaccount側のコピーも見つけて剥奪できるようになる。
    const deviceTransaction = await db
      .prepare(
        `SELECT original_transaction_id, product_id, app_account_token, environment, purchased_at FROM iap_transactions WHERE player_id = ? AND revoked_at IS NULL`,
      )
      .bind(playerId)
      .first<{ original_transaction_id: string; product_id: string; app_account_token: string | null; environment: string; purchased_at: number }>()
    if (deviceTransaction) {
      const promotedRecordId = `promoted:${accountId}:${deviceTransaction.original_transaction_id}`
      const alreadyLinked = await db.prepare(`SELECT transaction_id FROM iap_transactions WHERE transaction_id = ?`).bind(promotedRecordId).first()
      if (!alreadyLinked) {
        await db
          .prepare(
            `INSERT INTO iap_transactions (transaction_id, original_transaction_id, product_id, player_id, account_id, app_account_token, environment, purchased_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            promotedRecordId,
            deviceTransaction.original_transaction_id,
            deviceTransaction.product_id,
            null,
            accountId,
            deviceTransaction.app_account_token,
            deviceTransaction.environment,
            deviceTransaction.purchased_at,
          )
          .run()
      }
    }
  }

  const accountHasHeartRow = await db.prepare(`SELECT 1 FROM account_hearts WHERE account_id = ?`).bind(accountId).first()
  if (!accountHasHeartRow) {
    const deviceHeartState = await getEffectiveHeartState(db, deviceAuth, nowMs)
    await db
      .prepare(`INSERT INTO account_hearts (account_id, count, last_update_at) VALUES (?, ?, ?) ON CONFLICT (account_id) DO NOTHING`)
      .bind(accountId, deviceHeartState.count, deviceHeartState.lastUpdateAt)
      .run()
  }
}
