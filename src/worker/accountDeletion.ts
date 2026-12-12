/**
 * iOS化・認証基盤ラウンド（設計書§10）: Apple App Review Guideline 5.1.1(v)
 * （アカウント作成を伴うあらゆるアプリ——ゲスト/自動作成アカウントも含む——はアプリ内から
 * アカウント削除できなければならない）への対応。
 *
 * 2つの操作:
 * - deleteDevice: このplayerId（デバイス）自身の全ての足跡を消す。認証情報
 *   （device_credentials）・entitlement/Heart残高・公開プロフィール・フレンド関連
 *   （friend_codes/friendships/friend_requests、双方向）・アカウントへの紐付け
 *   （account_devicesの該当行のみ）を削除する。アカウント本体・他のデバイスには触れない
 *   ——アカウント未連携のゲストにとっては、これが実質的な「アカウント削除」そのもの。
 * - deleteAccount: そのアカウントに紐づく全デバイスへdeleteDeviceを適用した上で、
 *   account_entitlements/account_hearts/accounts本体を削除する。
 *
 * 削除後にdevice_credentials/accountsの行自体が存在しなくなるため、それまでに
 * 発行されていた全トークンはauthenticateRequest()のD1照合（行が無ければ必ずnullを返す）
 * により、別途token_versionを進める処理を挟まなくても即座に無効化される。
 *
 * 誠実な既知のギャップ（最終報告書にも記載）: Challenge・World Battle・PRIVATE ROOMの
 * 対戦履歴（challenges/challenge_attempts/battle_matches/player_battle_stats/
 * private_room_match_history等）はこのラウンドでは削除対象にしていない——これらは
 * 既にnickname等のスナップショットを独立して保持しており（player_public_profilesとは
 * 別物）、本人を特定できる情報を残したまま匿名化された対戦記録として扱う前提（多くの
 * アプリで一般的な「識別情報は消すが、匿名化された履歴統計は残す」方針）。この前提が
 * プライバシーポリシー上の記載と整合しているかは、CEOによる最終確認が必要。
 *
 * Phase9（セキュリティ強化ラウンド、item 9）: iap_transactions/ad_reward_grants/
 * share_reward_grantsのplayer_id/account_idは、上記のDELETE一覧に元々含まれておらず、
 * 削除後も残り続けるPII残留だった。この3テーブルは行自体を消すとDELETEではなく
 * UPDATEでNULL化する——transaction_id/reward_idによる重複防止（Appleの通知リトライ・
 * AdMobのSSV再送）と、iap_transactionsのrevokePassForOriginalTransaction用の
 * original_transaction_idインデックスという、識別情報と無関係な役割をこれらの行が
 * 引き続き持っているため、行自体の削除は二重付与防止を弱める（削除後に同じ
 * transactionId/reward_idを使った新規identityでの再申告を「初回」として通してしまう）。
 * player_id/account_idをNULLにするだけで、識別情報としての役割は完全に消える。
 */

async function deleteDeviceFootprint(db: D1Database, playerId: string): Promise<void> {
  await db.batch([
    db.prepare(`DELETE FROM device_credentials WHERE player_id = ?`).bind(playerId),
    db.prepare(`DELETE FROM device_entitlements WHERE player_id = ?`).bind(playerId),
    db.prepare(`DELETE FROM device_hearts WHERE player_id = ?`).bind(playerId),
    db.prepare(`DELETE FROM player_public_profiles WHERE player_id = ?`).bind(playerId),
    db.prepare(`DELETE FROM friend_codes WHERE player_id = ?`).bind(playerId),
    db.prepare(`DELETE FROM friendships WHERE player_a_id = ? OR player_b_id = ?`).bind(playerId, playerId),
    db.prepare(`DELETE FROM friend_requests WHERE from_player_id = ? OR to_player_id = ?`).bind(playerId, playerId),
    db.prepare(`DELETE FROM account_devices WHERE player_id = ?`).bind(playerId),
    db.prepare(`UPDATE iap_transactions SET player_id = NULL WHERE player_id = ?`).bind(playerId),
    db.prepare(`UPDATE ad_reward_grants SET player_id = NULL WHERE player_id = ?`).bind(playerId),
    db.prepare(`UPDATE share_reward_grants SET player_id = NULL WHERE player_id = ?`).bind(playerId),
    // [オンラインランキング正式実装] device:<playerId>のランキング登録・保留トークン・提出ログを削除する。
    db.prepare(`DELETE FROM ranking_best WHERE identity_key = ?`).bind(`device:${playerId}`),
    db.prepare(`DELETE FROM ranking_run_tokens WHERE identity_key = ?`).bind(`device:${playerId}`),
    db.prepare(`DELETE FROM ranking_submission_log WHERE identity_key = ?`).bind(`device:${playerId}`),
    // [過去記録移行ラウンド] 削除されたidentity_keyは二度と再利用されない（device_credentials
    // のplayer_idは乱数生成のため、削除後に同じplayerIdが再登場することは実質無い）ため、
    // この削除自体が移行ロックの再利用を許す抜け穴にはならない。
    db.prepare(`DELETE FROM ranking_legacy_migrations WHERE identity_key = ?`).bind(`device:${playerId}`),
  ])
}

/** このデバイス（playerId）自身の全データを削除する。アカウント本体・他デバイスには影響しない。 */
export async function deleteDevice(db: D1Database, playerId: string): Promise<void> {
  await deleteDeviceFootprint(db, playerId)
}

/** アカウント全体の削除。紐づく全デバイスのdeleteDeviceFootprintを適用した上で、アカウント本体を消す。 */
export async function deleteAccount(db: D1Database, accountId: string): Promise<void> {
  const linkedDevices = await db.prepare(`SELECT player_id FROM account_devices WHERE account_id = ?`).bind(accountId).all<{ player_id: string }>()
  for (const row of linkedDevices.results) {
    await deleteDeviceFootprint(db, row.player_id)
  }
  await db.batch([
    db.prepare(`DELETE FROM account_entitlements WHERE account_id = ?`).bind(accountId),
    db.prepare(`DELETE FROM account_hearts WHERE account_id = ?`).bind(accountId),
    // [Phase8] account_identities（Google/Appleのprovider_subject+email）もここで消す。
    // 消さずに残すと、アカウント削除後もどのGoogle/Appleアカウントがこのaccount_idを
    // 持っていたかという識別情報がPIIとして永久に残ってしまう。
    db.prepare(`DELETE FROM account_identities WHERE account_id = ?`).bind(accountId),
    db.prepare(`UPDATE iap_transactions SET account_id = NULL WHERE account_id = ?`).bind(accountId),
    db.prepare(`UPDATE ad_reward_grants SET account_id = NULL WHERE account_id = ?`).bind(accountId),
    db.prepare(`UPDATE share_reward_grants SET account_id = NULL WHERE account_id = ?`).bind(accountId),
    // [オンラインランキング正式実装] account:<accountId>側のランキング登録・保留トークン・提出ログも削除する。
    db.prepare(`DELETE FROM ranking_best WHERE identity_key = ?`).bind(`account:${accountId}`),
    db.prepare(`DELETE FROM ranking_run_tokens WHERE identity_key = ?`).bind(`account:${accountId}`),
    db.prepare(`DELETE FROM ranking_submission_log WHERE identity_key = ?`).bind(`account:${accountId}`),
    // [過去記録移行ラウンド] account:<accountId>側の移行ロック記録も削除する(device側と同じ理由)。
    db.prepare(`DELETE FROM ranking_legacy_migrations WHERE identity_key = ?`).bind(`account:${accountId}`),
    db.prepare(`DELETE FROM accounts WHERE account_id = ?`).bind(accountId),
  ])
}
