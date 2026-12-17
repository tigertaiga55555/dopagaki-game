/**
 * iOS化・認証基盤ラウンド（設計書§2,4,6）: auth.test.ts・providerAuth.test.ts専用の
 * 最小限D1フェイク（battleTestFakeD1.ts・friendsTestFakeD1.tsと同じ方針）。
 * auth.ts/providerAuth.tsが実際に発行するdevice_credentials/accounts/account_devices/
 * account_identities/auth_noncesへのクエリだけを認識する。
 *
 * device_credentials.player_idがPRIMARY KEYであることを、本物のD1と同じく
 * 「2回目のINSERTは例外を投げる」形で再現する——これが
 * 「他人が先に同じplayerIdを登録済みならalready_registeredになる」という
 * 設計上の保証を、フェイクD1レベルでも裏切らないようにするため。
 */
export function createAuthFakeD1Database() {
  const deviceCredentials = new Map<string, { device_secret_hash: string; token_version: number }>()
  const accounts = new Map<string, { email: string | null; token_version: number }>()
  const accountDevices = new Map<string, string>() // player_id -> account_id
  // [Phase8] "auth_provider:provider_subject" -> account_id（本物のD1の複合PRIMARY KEYを再現）。
  const accountIdentities = new Map<string, { account_id: string; email: string | null }>()
  const authNonces = new Map<string, { nonce: string; expires_at: number }>() // player_id -> nonce
  const deviceEntitlements = new Map<string, { granted_at: number; metadata_json: string | null }>() // player_id -> DOPA_PASS row
  const accountEntitlements = new Map<string, { granted_at: number; metadata_json: string | null }>() // account_id -> DOPA_PASS row
  const deviceHearts = new Map<string, { count: number; last_update_at: number }>()
  const accountHearts = new Map<string, { count: number; last_update_at: number }>()
  const iapTransactions = new Map<
    string,
    {
      original_transaction_id: string
      product_id: string
      player_id: string | null
      account_id: string | null
      app_account_token: string | null
      environment: string
      purchased_at: number
      revoked_at: number | null
    }
  >()
  const adRewardSessions = new Map<string, { player_id: string | null; account_id: string | null; consumed_at: number | null }>()
  const adRewardGrants = new Map<string, { player_id: string | null; account_id: string | null; granted_at: number }>()
  const shareRewardGrants = new Map<string, { player_id: string | null; account_id: string | null; granted_at: number }>()
  // iOS化・認証基盤ラウンド（設計書§10、アカウント/デバイス削除）: friends/プロフィール系の
  // 削除確認用の最小限の状態（testFakeD1.ts/friendsTestFakeD1.tsとは別の、このファイル専用の
  // 簡易モデル。読み書きの全パターンは持たず、削除カスケードのテストに必要な分だけ）。
  const publicProfiles = new Set<string>() // player_id
  const friendCodes = new Set<string>() // player_id
  const friendships = new Set<string>() // canonical "a::b"
  const friendRequestPlayerIds = new Set<string>() // from/toのどちらかとしてこのplayer_idが関わる行がある、という簡易フラグ管理
  // [オンラインランキング正式実装]
  const rankingBest = new Map<
    string,
    {
      value: number
      achieved_at: number
      nickname: string
      avatar_json: string
      equipped_title_id: string | null
      country_code: string | null
      has_dopa_pass: number
    }
  >() // key: `${identity_key}::${category_id}`
  const rankingRunTokens = new Map<string, { identity_key: string; category_id: string; issued_at: number; expires_at: number; consumed_at: number | null }>()
  const rankingSubmissionLog: { identity_key: string; submitted_at: number }[] = []
  // [過去記録移行ラウンド] key: `${identity_key}::${category_id}`。PRIMARY KEY制約を
  // 「2回目のINSERTは例外を投げる」形で再現する（device_credentialsと同じ方針、ファイル先頭コメント参照）。
  const rankingLegacyMigrations = new Map<string, { migrated_at: number; claimed_value: number; applied: number }>()
  // [ランキング×プロフィール連携ラウンド2] getBattleTop/getBattleMyRank/getRankingProfile用。
  // player_id -> 試合確定時にBattleRoom.tsが書き込むはずの戦績（このフェイクではSQL INSERTでの
  // 書き込みは再現せず、_seedBattleStatsで直接投入する——battleRepository.ts自体のテストは
  // 別のフェイクD1(battleTestFakeD1.ts)が担うため、ここでは読み取りクエリの再現だけで十分）。
  const playerBattleStats = new Map<string, { wins: number; max_streak: number; updated_at: number }>()
  // player_id -> player_public_profilesのニックネーム/アイコン/称号スナップショット
  // （既存のpublicProfiles Setは削除確認用の「存在するか」だけのフラグ管理のため、
  // 中身の値が要るこちらは別のMapとして持つ）。
  const publicProfileSnapshots = new Map<
    string,
    {
      nickname: string
      avatar_json: string
      equipped_title_id: string | null
      sub_title_1: string | null
      sub_title_2: string | null
      country_code: string | null
      updated_at: number
    }
  >()

  function prepare(query: string) {
    let boundValues: unknown[] = []
    const stmt = {
      bind(...values: unknown[]) {
        boundValues = values
        return stmt
      },
      async run() {
        if (query.startsWith('INSERT INTO device_credentials')) {
          const [playerId, hash] = boundValues as [string, string]
          if (deviceCredentials.has(playerId)) {
            throw new Error('UNIQUE constraint failed: device_credentials.player_id')
          }
          deviceCredentials.set(playerId, { device_secret_hash: hash, token_version: 1 })
          return { success: true, meta: {} }
        }
        if (query.startsWith('UPDATE device_credentials SET token_version = token_version + 1 WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          const row = deviceCredentials.get(playerId)
          if (row) row.token_version += 1
          return { success: true, meta: {} }
        }
        if (query.startsWith('UPDATE accounts SET token_version = token_version + 1 WHERE account_id = ?')) {
          const [accountId] = boundValues as [string]
          const row = accounts.get(accountId)
          if (row) row.token_version += 1
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO accounts')) {
          const [accountId, email] = boundValues as [string, string | null]
          if (accounts.has(accountId)) throw new Error('UNIQUE constraint failed: accounts.account_id')
          // [Phase8] emailはもうUNIQUEではない——同じemailで複数のaccountが存在できる
          // （CEOの指示通り、emailの一致だけでは絶対に統合しない）。
          accounts.set(accountId, { token_version: 1, email })
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM account_devices WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          accountDevices.delete(playerId)
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO account_devices')) {
          const [accountId, playerId] = boundValues as [string, string]
          accountDevices.set(playerId, accountId)
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO account_identities')) {
          const [provider, subject, accountId, email] = boundValues as [string, string, string, string | null]
          const key = `${provider}:${subject}`
          if (accountIdentities.has(key)) throw new Error('UNIQUE constraint failed: account_identities.(auth_provider, provider_subject)')
          accountIdentities.set(key, { account_id: accountId, email })
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO auth_nonces') && query.includes('ON CONFLICT')) {
          const [playerId, nonce, expiresAt] = boundValues as [string, string, number]
          authNonces.set(playerId, { nonce, expires_at: expiresAt })
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM auth_nonces WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          authNonces.delete(playerId)
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO account_entitlements')) {
          const [accountId, grantedAt, , metadataJson] = boundValues as [string, number, string, string]
          if (!accountEntitlements.has(accountId)) accountEntitlements.set(accountId, { granted_at: grantedAt, metadata_json: metadataJson })
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO device_entitlements')) {
          const [playerId, grantedAt, , metadataJson] = boundValues as [string, number, string, string]
          if (!deviceEntitlements.has(playerId)) deviceEntitlements.set(playerId, { granted_at: grantedAt, metadata_json: metadataJson })
          return { success: true, meta: {} }
        }
        if (query.includes('UPDATE account_hearts') && query.includes('count = ?')) {
          const [count, lastUpdateAt, accountId] = boundValues as [number, number, string]
          accountHearts.set(accountId, { count, last_update_at: lastUpdateAt })
          return { success: true, meta: {} }
        }
        if (query.includes('UPDATE device_hearts') && query.includes('count = ?')) {
          const [count, lastUpdateAt, playerId] = boundValues as [number, number, string]
          deviceHearts.set(playerId, { count, last_update_at: lastUpdateAt })
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO account_hearts')) {
          const [accountId, count, lastUpdateAt] = boundValues as [string, number, number]
          if (!accountHearts.has(accountId)) accountHearts.set(accountId, { count, last_update_at: lastUpdateAt })
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO device_hearts')) {
          const [playerId, count, lastUpdateAt] = boundValues as [string, number, number]
          if (!deviceHearts.has(playerId)) deviceHearts.set(playerId, { count, last_update_at: lastUpdateAt })
          return { success: true, meta: {} }
        }
        if (query.includes('UPDATE account_hearts') && query.includes('count - 1')) {
          const [heartCap, nowMs, accountId] = boundValues as [number, number, string]
          const row = accountHearts.get(accountId)
          if (!row || row.count <= 0) return { success: true, meta: { changes: 0 } }
          const wasAtOrAboveCap = row.count >= heartCap
          accountHearts.set(accountId, { count: row.count - 1, last_update_at: wasAtOrAboveCap ? nowMs : row.last_update_at })
          return { success: true, meta: { changes: 1 } }
        }
        if (query.includes('UPDATE device_hearts') && query.includes('count - 1')) {
          const [heartCap, nowMs, playerId] = boundValues as [number, number, string]
          const row = deviceHearts.get(playerId)
          if (!row || row.count <= 0) return { success: true, meta: { changes: 0 } }
          const wasAtOrAboveCap = row.count >= heartCap
          deviceHearts.set(playerId, { count: row.count - 1, last_update_at: wasAtOrAboveCap ? nowMs : row.last_update_at })
          return { success: true, meta: { changes: 1 } }
        }
        if (query.includes('UPDATE account_hearts') && query.includes('count + ?')) {
          const [delta, accountId] = boundValues as [number, string]
          const row = accountHearts.get(accountId)
          if (row) row.count += delta
          return { success: true, meta: {} }
        }
        if (query.includes('UPDATE device_hearts') && query.includes('count + ?')) {
          const [delta, playerId] = boundValues as [number, string]
          const row = deviceHearts.get(playerId)
          if (row) row.count += delta
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO iap_transactions')) {
          const [transactionId, originalTransactionId, productId, playerId, accountId, appAccountToken, environment, purchasedAt] = boundValues as [
            string,
            string,
            string,
            string | null,
            string | null,
            string | null,
            string,
            number,
          ]
          iapTransactions.set(transactionId, {
            original_transaction_id: originalTransactionId,
            product_id: productId,
            player_id: playerId,
            account_id: accountId,
            app_account_token: appAccountToken,
            environment,
            purchased_at: purchasedAt,
            revoked_at: null,
          })
          return { success: true, meta: {} }
        }
        if (query.startsWith('UPDATE iap_transactions SET revoked_at = ? WHERE transaction_id = ?')) {
          const [revokedAt, transactionId] = boundValues as [number, string]
          const row = iapTransactions.get(transactionId)
          if (row) row.revoked_at = revokedAt
          return { success: true, meta: {} }
        }
        if (query.startsWith(`DELETE FROM account_entitlements WHERE account_id = ? AND entitlement_key = 'DOPA_PASS'`)) {
          const [accountId] = boundValues as [string]
          accountEntitlements.delete(accountId)
          return { success: true, meta: {} }
        }
        if (query.startsWith(`DELETE FROM device_entitlements WHERE player_id = ? AND entitlement_key = 'DOPA_PASS'`)) {
          const [playerId] = boundValues as [string]
          deviceEntitlements.delete(playerId)
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO ad_reward_sessions')) {
          const [sessionId, playerId, accountId] = boundValues as [string, string | null, string | null]
          adRewardSessions.set(sessionId, { player_id: playerId, account_id: accountId, consumed_at: null })
          return { success: true, meta: {} }
        }
        if (query.startsWith('UPDATE ad_reward_sessions SET consumed_at = ? WHERE session_id = ?')) {
          const [consumedAt, sessionId] = boundValues as [number, string]
          const row = adRewardSessions.get(sessionId)
          if (row) row.consumed_at = consumedAt
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO ad_reward_grants')) {
          const [rewardId, playerId, accountId, grantedAt] = boundValues as [string, string | null, string | null, number]
          adRewardGrants.set(rewardId, { player_id: playerId, account_id: accountId, granted_at: grantedAt })
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO share_reward_grants')) {
          const [rewardId, playerId, accountId, grantedAt] = boundValues as [string, string | null, string | null, number]
          shareRewardGrants.set(rewardId, { player_id: playerId, account_id: accountId, granted_at: grantedAt })
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM device_credentials WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          deviceCredentials.delete(playerId)
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM device_entitlements WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          deviceEntitlements.delete(playerId)
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM device_hearts WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          deviceHearts.delete(playerId)
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM player_public_profiles WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          publicProfiles.delete(playerId)
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM friend_codes WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          friendCodes.delete(playerId)
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM friendships WHERE player_a_id = ? OR player_b_id = ?')) {
          const [playerId] = boundValues as [string, string]
          for (const key of [...friendships]) {
            const [a, b] = key.split('::')
            if (a === playerId || b === playerId) friendships.delete(key)
          }
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM friend_requests WHERE from_player_id = ? OR to_player_id = ?')) {
          const [playerId] = boundValues as [string, string]
          friendRequestPlayerIds.delete(playerId)
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM account_devices WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          accountDevices.delete(playerId)
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM account_entitlements WHERE account_id = ?')) {
          const [accountId] = boundValues as [string]
          accountEntitlements.delete(accountId)
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM account_hearts WHERE account_id = ?')) {
          const [accountId] = boundValues as [string]
          accountHearts.delete(accountId)
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM account_identities WHERE account_id = ?')) {
          const [accountId] = boundValues as [string]
          for (const [key, row] of accountIdentities) if (row.account_id === accountId) accountIdentities.delete(key)
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM accounts WHERE account_id = ?')) {
          const [accountId] = boundValues as [string]
          accounts.delete(accountId)
          return { success: true, meta: {} }
        }
        // Phase9 item9: アカウント/デバイス削除時にiap_transactions/ad_reward_grants/
        // share_reward_grantsのPII(player_id/account_id)だけをNULL化する（行自体は
        // 重複防止のために残す——accountDeletion.tsの該当コメント参照）。
        if (query.startsWith('UPDATE iap_transactions SET player_id = NULL WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          for (const row of iapTransactions.values()) if (row.player_id === playerId) row.player_id = null
          return { success: true, meta: {} }
        }
        if (query.startsWith('UPDATE iap_transactions SET account_id = NULL WHERE account_id = ?')) {
          const [accountId] = boundValues as [string]
          for (const row of iapTransactions.values()) if (row.account_id === accountId) row.account_id = null
          return { success: true, meta: {} }
        }
        if (query.startsWith('UPDATE ad_reward_grants SET player_id = NULL WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          for (const row of adRewardGrants.values()) if (row.player_id === playerId) row.player_id = null
          return { success: true, meta: {} }
        }
        if (query.startsWith('UPDATE ad_reward_grants SET account_id = NULL WHERE account_id = ?')) {
          const [accountId] = boundValues as [string]
          for (const row of adRewardGrants.values()) if (row.account_id === accountId) row.account_id = null
          return { success: true, meta: {} }
        }
        if (query.startsWith('UPDATE share_reward_grants SET player_id = NULL WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          for (const row of shareRewardGrants.values()) if (row.player_id === playerId) row.player_id = null
          return { success: true, meta: {} }
        }
        if (query.startsWith('UPDATE share_reward_grants SET account_id = NULL WHERE account_id = ?')) {
          const [accountId] = boundValues as [string]
          for (const row of shareRewardGrants.values()) if (row.account_id === accountId) row.account_id = null
          return { success: true, meta: {} }
        }
        // [オンラインランキング正式実装]
        if (query.startsWith('INSERT INTO ranking_run_tokens')) {
          const [token, identityKey, categoryId, issuedAt, expiresAt] = boundValues as [string, string, string, number, number]
          rankingRunTokens.set(token, { identity_key: identityKey, category_id: categoryId, issued_at: issuedAt, expires_at: expiresAt, consumed_at: null })
          return { success: true, meta: {} }
        }
        if (query.startsWith('UPDATE ranking_run_tokens SET consumed_at = ? WHERE token = ? AND consumed_at IS NULL')) {
          const [consumedAt, token] = boundValues as [number, string]
          const row = rankingRunTokens.get(token)
          if (!row || row.consumed_at !== null) return { success: true, meta: { changes: 0 } }
          row.consumed_at = consumedAt
          return { success: true, meta: { changes: 1 } }
        }
        if (query.startsWith('INSERT INTO ranking_submission_log')) {
          const [identityKey, submittedAt] = boundValues as [string, number]
          rankingSubmissionLog.push({ identity_key: identityKey, submitted_at: submittedAt })
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO ranking_best')) {
          const [identityKey, categoryId, value, achievedAt, nickname, avatarJson, equippedTitleId, countryCode, hasDopaPass] = boundValues as [
            string,
            string,
            number,
            number,
            string,
            string,
            string | null,
            string | null,
            number,
          ]
          rankingBest.set(`${identityKey}::${categoryId}`, {
            value,
            achieved_at: achievedAt,
            nickname,
            avatar_json: avatarJson,
            equipped_title_id: equippedTitleId,
            country_code: countryCode,
            has_dopa_pass: hasDopaPass,
          })
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM ranking_best WHERE identity_key = ?')) {
          const [identityKey] = boundValues as [string]
          for (const key of [...rankingBest.keys()]) if (key.startsWith(`${identityKey}::`)) rankingBest.delete(key)
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM ranking_run_tokens WHERE identity_key = ?')) {
          const [identityKey] = boundValues as [string]
          for (const [token, row] of rankingRunTokens) if (row.identity_key === identityKey) rankingRunTokens.delete(token)
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM ranking_submission_log WHERE identity_key = ?')) {
          const [identityKey] = boundValues as [string]
          for (let i = rankingSubmissionLog.length - 1; i >= 0; i--) if (rankingSubmissionLog[i].identity_key === identityKey) rankingSubmissionLog.splice(i, 1)
          return { success: true, meta: {} }
        }
        // [過去記録移行ラウンド]
        if (query.startsWith('INSERT INTO ranking_legacy_migrations')) {
          const [identityKey, categoryId, migratedAt, claimedValue] = boundValues as [string, string, number, number]
          const key = `${identityKey}::${categoryId}`
          if (rankingLegacyMigrations.has(key)) {
            throw new Error('UNIQUE constraint failed: ranking_legacy_migrations.(identity_key, category_id)')
          }
          rankingLegacyMigrations.set(key, { migrated_at: migratedAt, claimed_value: claimedValue, applied: 0 })
          return { success: true, meta: {} }
        }
        if (query.startsWith('UPDATE ranking_legacy_migrations SET applied = 1 WHERE identity_key = ? AND category_id = ?')) {
          const [identityKey, categoryId] = boundValues as [string, string]
          const row = rankingLegacyMigrations.get(`${identityKey}::${categoryId}`)
          if (row) row.applied = 1
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM ranking_legacy_migrations WHERE identity_key = ?')) {
          const [identityKey] = boundValues as [string]
          for (const key of [...rankingLegacyMigrations.keys()]) if (key.startsWith(`${identityKey}::`)) rankingLegacyMigrations.delete(key)
          return { success: true, meta: {} }
        }
        throw new Error(`auth fake D1: unsupported run() query: ${query}`)
      },
      async first<T>() {
        if (query.startsWith('SELECT player_id, account_id, consumed_at FROM ad_reward_sessions WHERE session_id = ?')) {
          const [sessionId] = boundValues as [string]
          return (adRewardSessions.get(sessionId) as T | undefined) ?? null
        }
        if (query.startsWith('SELECT COUNT(*) as cnt FROM ad_reward_grants WHERE account_id = ? AND granted_at >= ?')) {
          const [accountId, since] = boundValues as [string, number]
          const cnt = [...adRewardGrants.values()].filter((g) => g.account_id === accountId && g.granted_at >= since).length
          return { cnt } as unknown as T
        }
        if (query.startsWith('SELECT COUNT(*) as cnt FROM ad_reward_grants WHERE player_id = ? AND granted_at >= ?')) {
          const [playerId, since] = boundValues as [string, number]
          const cnt = [...adRewardGrants.values()].filter((g) => g.player_id === playerId && g.granted_at >= since).length
          return { cnt } as unknown as T
        }
        if (query.startsWith('SELECT reward_id FROM ad_reward_grants WHERE reward_id = ?')) {
          const [rewardId] = boundValues as [string]
          return (adRewardGrants.has(rewardId) ? ({ reward_id: rewardId } as unknown as T) : null)
        }
        if (query.startsWith('SELECT COUNT(*) as cnt FROM share_reward_grants WHERE account_id = ? AND granted_at >= ?')) {
          const [accountId, since] = boundValues as [string, number]
          const cnt = [...shareRewardGrants.values()].filter((g) => g.account_id === accountId && g.granted_at >= since).length
          return { cnt } as unknown as T
        }
        if (query.startsWith('SELECT COUNT(*) as cnt FROM share_reward_grants WHERE player_id = ? AND granted_at >= ?')) {
          const [playerId, since] = boundValues as [string, number]
          const cnt = [...shareRewardGrants.values()].filter((g) => g.player_id === playerId && g.granted_at >= since).length
          return { cnt } as unknown as T
        }
        if (query.startsWith('SELECT reward_id FROM share_reward_grants WHERE reward_id = ?')) {
          const [rewardId] = boundValues as [string]
          return (shareRewardGrants.has(rewardId) ? ({ reward_id: rewardId } as unknown as T) : null)
        }
        if (query.startsWith('SELECT transaction_id, player_id, account_id FROM iap_transactions WHERE transaction_id = ? OR original_transaction_id = ?')) {
          const [transactionId, originalTransactionId] = boundValues as [string, string]
          const direct = iapTransactions.get(transactionId)
          if (direct) return { transaction_id: transactionId, player_id: direct.player_id, account_id: direct.account_id } as unknown as T
          for (const [id, row] of iapTransactions) {
            if (row.original_transaction_id === originalTransactionId) {
              return { transaction_id: id, player_id: row.player_id, account_id: row.account_id } as unknown as T
            }
          }
          return null
        }
        if (query.startsWith('SELECT transaction_id FROM iap_transactions WHERE transaction_id = ? OR original_transaction_id = ?')) {
          const [transactionId, originalTransactionId] = boundValues as [string, string]
          if (iapTransactions.has(transactionId)) return { transaction_id: transactionId } as unknown as T
          for (const [id, row] of iapTransactions) {
            if (row.original_transaction_id === originalTransactionId) return { transaction_id: id } as unknown as T
          }
          return null
        }
        if (query.startsWith('SELECT transaction_id FROM iap_transactions WHERE transaction_id = ?')) {
          const [transactionId] = boundValues as [string]
          return (iapTransactions.has(transactionId) ? ({ transaction_id: transactionId } as unknown as T) : null)
        }
        if (query.startsWith("SELECT COUNT(*) as cnt FROM iap_transactions WHERE original_transaction_id = ? AND transaction_id LIKE '%:restored:%'")) {
          const [originalTransactionId] = boundValues as [string]
          const cnt = [...iapTransactions.entries()].filter(
            ([id, row]) => row.original_transaction_id === originalTransactionId && id.includes(':restored:'),
          ).length
          return { cnt } as unknown as T
        }
        if (query.startsWith('SELECT original_transaction_id, product_id, app_account_token, environment, purchased_at FROM iap_transactions WHERE player_id = ? AND revoked_at IS NULL')) {
          const [playerId] = boundValues as [string]
          for (const row of iapTransactions.values()) {
            if (row.player_id === playerId && row.revoked_at === null) {
              return {
                original_transaction_id: row.original_transaction_id,
                product_id: row.product_id,
                app_account_token: row.app_account_token,
                environment: row.environment,
                purchased_at: row.purchased_at,
              } as unknown as T
            }
          }
          return null
        }
        if (query.startsWith('SELECT granted_at, metadata_json FROM account_entitlements WHERE account_id = ?')) {
          const [accountId] = boundValues as [string]
          return (accountEntitlements.get(accountId) as T | undefined) ?? null
        }
        if (query.startsWith('SELECT granted_at, metadata_json FROM device_entitlements WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          return (deviceEntitlements.get(playerId) as T | undefined) ?? null
        }
        if (query.startsWith('SELECT count, last_update_at FROM account_hearts WHERE account_id = ?')) {
          const [accountId] = boundValues as [string]
          return (accountHearts.get(accountId) as T | undefined) ?? null
        }
        if (query.startsWith('SELECT count, last_update_at FROM device_hearts WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          return (deviceHearts.get(playerId) as T | undefined) ?? null
        }
        if (query.startsWith('SELECT 1 FROM account_hearts WHERE account_id = ?')) {
          const [accountId] = boundValues as [string]
          return (accountHearts.has(accountId) ? ({ '1': 1 } as unknown as T) : null)
        }
        if (query.startsWith('SELECT device_secret_hash, token_version FROM device_credentials WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          return (deviceCredentials.get(playerId) as T | undefined) ?? null
        }
        if (query.startsWith('SELECT account_id FROM account_devices WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          const accountId = accountDevices.get(playerId)
          return (accountId ? ({ account_id: accountId } as unknown as T) : null)
        }
        if (query.startsWith('SELECT token_version FROM accounts WHERE account_id = ?')) {
          const [accountId] = boundValues as [string]
          const row = accounts.get(accountId)
          return (row ? ({ token_version: row.token_version } as unknown as T) : null)
        }
        if (query.startsWith('SELECT 1 FROM accounts WHERE account_id = ?')) {
          const [accountId] = boundValues as [string]
          return (accounts.has(accountId) ? ({ '1': 1 } as unknown as T) : null)
        }
        if (query.startsWith('SELECT account_id FROM account_identities WHERE auth_provider = ? AND provider_subject = ?')) {
          const [provider, subject] = boundValues as [string, string]
          const row = accountIdentities.get(`${provider}:${subject}`)
          return (row ? ({ account_id: row.account_id } as unknown as T) : null)
        }
        if (query.startsWith('SELECT token_version FROM device_credentials WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          const row = deviceCredentials.get(playerId)
          return (row ? ({ token_version: row.token_version } as unknown as T) : null)
        }
        if (query.startsWith('SELECT 1 FROM device_credentials WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          return (deviceCredentials.has(playerId) ? ({ '1': 1 } as unknown as T) : null)
        }
        if (query.startsWith('SELECT nonce, expires_at FROM auth_nonces WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          return (authNonces.get(playerId) as T | undefined) ?? null
        }
        // [オンラインランキング正式実装]
        if (query.startsWith('SELECT identity_key, category_id, issued_at, expires_at, consumed_at FROM ranking_run_tokens WHERE token = ?')) {
          const [token] = boundValues as [string]
          return (rankingRunTokens.get(token) as T | undefined) ?? null
        }
        if (query.startsWith('SELECT COUNT(*) as cnt FROM ranking_run_tokens WHERE identity_key = ? AND issued_at >= ?')) {
          const [identityKey, since] = boundValues as [string, number]
          const cnt = [...rankingRunTokens.values()].filter((r) => r.identity_key === identityKey && r.issued_at >= since).length
          return { cnt } as unknown as T
        }
        if (query.startsWith('SELECT COUNT(*) as cnt FROM ranking_submission_log WHERE identity_key = ? AND submitted_at >= ?')) {
          const [identityKey, since] = boundValues as [string, number]
          const cnt = rankingSubmissionLog.filter((r) => r.identity_key === identityKey && r.submitted_at >= since).length
          return { cnt } as unknown as T
        }
        if (query.startsWith('SELECT value FROM ranking_best WHERE identity_key = ? AND category_id = ?')) {
          const [identityKey, categoryId] = boundValues as [string, string]
          const row = rankingBest.get(`${identityKey}::${categoryId}`)
          return (row ? ({ value: row.value } as unknown as T) : null)
        }
        if (query.startsWith('SELECT COUNT(*) as cnt FROM ranking_best WHERE category_id = ? AND value > ?')) {
          const [categoryId, value] = boundValues as [string, number]
          const cnt = [...rankingBest.entries()].filter(([key, row]) => key.endsWith(`::${categoryId}`) && row.value > value).length
          return { cnt } as unknown as T
        }
        // [順位表示統一ラウンド] getSoloTop/getBattleTopの「同率100位全員ランクイン」用
        // floorValue算出クエリ。exact equalityで判定する(AND value > ?の長い方と前方一致で
        // 誤マッチしないように)。
        if (query === 'SELECT COUNT(*) as cnt FROM ranking_best WHERE category_id = ?') {
          const [categoryId] = boundValues as [string]
          const cnt = [...rankingBest.keys()].filter((key) => key.endsWith(`::${categoryId}`)).length
          return { cnt } as unknown as T
        }
        if (query.startsWith('SELECT value FROM ranking_best WHERE category_id = ? ORDER BY value DESC, achieved_at ASC LIMIT 1 OFFSET ?')) {
          const [categoryId, offset] = boundValues as [string, number]
          const sorted = [...rankingBest.entries()]
            .filter(([key]) => key.endsWith(`::${categoryId}`))
            .map(([, row]) => row.value)
            .sort((a, b) => b - a)
          const value = sorted[offset]
          return (value === undefined ? null : ({ value } as unknown as T))
        }
        // [ランキング×プロフィール連携ラウンド2] getBattleMyRank/battleValueAndRank用。
        {
          const singleColMatch = query.match(/^SELECT (wins|max_streak) as value FROM player_battle_stats WHERE player_id = \?$/)
          if (singleColMatch) {
            const [playerId] = boundValues as [string]
            const row = playerBattleStats.get(playerId)
            const col = singleColMatch[1] as 'wins' | 'max_streak'
            return (row ? ({ value: row[col] } as unknown as T) : null)
          }
          const countMatch = query.match(/^SELECT COUNT\(\*\) as cnt FROM player_battle_stats WHERE (wins|max_streak) > \?$/)
          if (countMatch) {
            const [value] = boundValues as [number]
            const col = countMatch[1] as 'wins' | 'max_streak'
            const cnt = [...playerBattleStats.values()].filter((r) => r[col] > value).length
            return { cnt } as unknown as T
          }
          // [順位表示統一ラウンド] getBattleTopの「同率100位全員ランクイン」用floorValue算出。
          const battleCountMatch = query.match(/^SELECT COUNT\(\*\) as cnt FROM player_battle_stats WHERE (wins|max_streak) > 0$/)
          if (battleCountMatch) {
            const col = battleCountMatch[1] as 'wins' | 'max_streak'
            const cnt = [...playerBattleStats.values()].filter((r) => r[col] > 0).length
            return { cnt } as unknown as T
          }
          const battleFloorMatch = query.match(
            /^SELECT (wins|max_streak) as value FROM player_battle_stats WHERE (wins|max_streak) > 0 ORDER BY (wins|max_streak) DESC, updated_at ASC LIMIT 1 OFFSET \?$/,
          )
          if (battleFloorMatch) {
            const col = battleFloorMatch[1] as 'wins' | 'max_streak'
            const [offset] = boundValues as [number]
            const sorted = [...playerBattleStats.values()]
              .filter((r) => r[col] > 0)
              .map((r) => r[col])
              .sort((a, b) => b - a)
            const value = sorted[offset]
            return (value === undefined ? null : ({ value } as unknown as T))
          }
          const aggMatch = query.match(/^SELECT (SUM|MAX)\((wins|max_streak)\) as value FROM player_battle_stats WHERE player_id IN \([?,]+\)$/)
          if (aggMatch) {
            const [, aggFn, col] = aggMatch
            const playerIds = boundValues as string[]
            const rows = playerIds.map((pid) => playerBattleStats.get(pid)).filter((r): r is NonNullable<typeof r> => !!r)
            if (rows.length === 0) return { value: null } as unknown as T
            const values = rows.map((r) => r[col as 'wins' | 'max_streak'])
            const value = aggFn === 'SUM' ? values.reduce((a, b) => a + b, 0) : Math.max(...values)
            return { value } as unknown as T
          }
          if (query.startsWith('SELECT nickname, avatar_json, equipped_title_id, sub_title_1, sub_title_2, country_code FROM player_public_profiles')) {
            const playerIds = boundValues as string[]
            const rows = playerIds.map((pid) => publicProfileSnapshots.get(pid)).filter((r): r is NonNullable<typeof r> => !!r)
            if (rows.length === 0) return null
            rows.sort((a, b) => b.updated_at - a.updated_at)
            const top = rows[0]
            return {
              nickname: top.nickname,
              avatar_json: top.avatar_json,
              equipped_title_id: top.equipped_title_id,
              sub_title_1: top.sub_title_1,
              sub_title_2: top.sub_title_2,
              country_code: top.country_code,
            } as unknown as T
          }
        }
        throw new Error(`auth fake D1: unsupported first() query: ${query}`)
      },
      async all<T>() {
        if (query.startsWith('SELECT player_id FROM account_devices WHERE account_id = ?')) {
          const [accountId] = boundValues as [string]
          const results = [...accountDevices.entries()].filter(([, aId]) => aId === accountId).map(([playerId]) => ({ player_id: playerId }))
          return { results: results as T[], success: true, meta: {} }
        }
        if (query.startsWith('SELECT transaction_id, player_id, account_id FROM iap_transactions WHERE original_transaction_id = ?')) {
          const [originalTransactionId] = boundValues as [string]
          const results = [...iapTransactions.entries()]
            .filter(([, row]) => row.original_transaction_id === originalTransactionId && row.revoked_at === null)
            .map(([transactionId, row]) => ({ transaction_id: transactionId, player_id: row.player_id, account_id: row.account_id }))
          return { results: results as T[], success: true, meta: {} }
        }
        // [オンラインランキング正式実装]
        if (
          query.startsWith('SELECT identity_key, value, achieved_at, nickname, avatar_json, equipped_title_id, country_code, has_dopa_pass\n       FROM ranking_best WHERE category_id = ?')
        ) {
          // [順位表示統一ラウンド] floorValue(2番目のbind値)が渡されている場合はvalue >= floorValueで絞る
          // (同率100位を全員含むTOP100クエリの再現)。渡されていない場合は従来どおり全件(=limit不要時)。
          const [categoryId, floorValue] = boundValues as [string, number | undefined]
          let results = [...rankingBest.entries()]
            .filter(([key]) => key.endsWith(`::${categoryId}`))
            .map(([key, row]) => ({ identity_key: key.slice(0, -(`::${categoryId}`.length)), ...row }))
          if (floorValue !== undefined) results = results.filter((r) => r.value >= floorValue)
          results.sort((a, b) => (b.value !== a.value ? b.value - a.value : a.achieved_at - b.achieved_at))
          return { results: results as T[], success: true, meta: {} }
        }
        if (
          query.startsWith(
            'SELECT category_id, value, achieved_at, nickname, avatar_json, equipped_title_id, country_code, has_dopa_pass FROM ranking_best WHERE identity_key = ?',
          )
        ) {
          const [identityKey] = boundValues as [string]
          const prefix = `${identityKey}::`
          const results = [...rankingBest.entries()]
            .filter(([key]) => key.startsWith(prefix))
            .map(([key, row]) => ({ category_id: key.slice(prefix.length), ...row }))
          return { results: results as T[], success: true, meta: {} }
        }
        // [ランキング×プロフィール連携ラウンド2] getBattleTop用（player_battle_stats×public_profiles
        // ×account_devices/entitlementsの複合JOIN。実際のSQL文字列は動的な列名(wins/max_streak)を
        // 含むため、固定文字列prefixではなく特徴的な部分文字列で判定する）。
        if (query.includes('FROM player_battle_stats s') && query.includes('LEFT JOIN player_public_profiles p')) {
          const colMatch = query.match(/s\.(wins|max_streak) as value/)
          const col = (colMatch?.[1] ?? 'wins') as 'wins' | 'max_streak'
          // [順位表示統一ラウンド] floorValueが条件に含まれる場合のみbind値を読む(同率100位を
          // 全員含むTOP100クエリの再現)。含まれない場合は全件(=limit不要時、従来のLIMITは撤廃済み)。
          const hasFloor = query.includes(`AND s.${col} >= ?`)
          const floorValue = hasFloor ? (boundValues as [number])[0] : undefined
          const results = [...playerBattleStats.entries()]
            .filter(([, r]) => r[col] > 0 && (floorValue === undefined || r[col] >= floorValue))
            .map(([playerId, r]) => {
              const profile = publicProfileSnapshots.get(playerId)
              const accountId = accountDevices.get(playerId)
              const hasDopaPass = accountId ? accountEntitlements.has(accountId) : deviceEntitlements.has(playerId)
              return {
                player_id: playerId,
                value: r[col],
                achieved_at: r.updated_at,
                nickname: profile?.nickname ?? null,
                avatar_json: profile?.avatar_json ?? null,
                equipped_title_id: profile?.equipped_title_id ?? null,
                country_code: profile?.country_code ?? null,
                has_dopa_pass: hasDopaPass ? 1 : 0,
              }
            })
            .sort((a, b) => (b.value !== a.value ? b.value - a.value : a.achieved_at - b.achieved_at))
          return { results: results as T[], success: true, meta: {} }
        }
        throw new Error(`auth fake D1: unsupported all() query: ${query}`)
      },
    }
    return stmt
  }

  async function batch(statements: { run: () => Promise<unknown> }[]) {
    const out: unknown[] = []
    for (const statement of statements) out.push(await statement.run())
    return out
  }

  return {
    prepare,
    batch,
    /** テストのセットアップ専用: device_credentialsへ直接投入する近道。 */
    _seedDevice(playerId: string, deviceSecretHash: string, tokenVersion = 1) {
      deviceCredentials.set(playerId, { device_secret_hash: deviceSecretHash, token_version: tokenVersion })
    },
    /** テストのセットアップ専用: device_credentials.token_versionを直接書き換える（失効シミュレーション）。 */
    _bumpDeviceTokenVersion(playerId: string) {
      const row = deviceCredentials.get(playerId)
      if (row) row.token_version += 1
    },
    _seedAccount(accountId: string, email: string | null, tokenVersion = 1) {
      accounts.set(accountId, { email, token_version: tokenVersion })
    },
    _linkDeviceToAccount(playerId: string, accountId: string) {
      accountDevices.set(playerId, accountId)
    },
    _seedAccountIdentity(provider: string, subject: string, accountId: string, email: string | null = null) {
      accountIdentities.set(`${provider}:${subject}`, { account_id: accountId, email })
    },
    _hasAccountIdentity(provider: string, subject: string) {
      return accountIdentities.has(`${provider}:${subject}`)
    },
    _getAccountIdentityAccountId(provider: string, subject: string) {
      return accountIdentities.get(`${provider}:${subject}`)?.account_id
    },
    _countAccountIdentities() {
      return accountIdentities.size
    },
    _seedAuthNonce(playerId: string, nonce: string, expiresAt: number) {
      authNonces.set(playerId, { nonce, expires_at: expiresAt })
    },
    _getAuthNonce(playerId: string) {
      return authNonces.get(playerId)
    },
    _seedDeviceHeart(playerId: string, count: number, lastUpdateAt: number) {
      deviceHearts.set(playerId, { count, last_update_at: lastUpdateAt })
    },
    _seedAccountHeart(accountId: string, count: number, lastUpdateAt: number) {
      accountHearts.set(accountId, { count, last_update_at: lastUpdateAt })
    },
    _getDeviceHeart(playerId: string) {
      return deviceHearts.get(playerId)
    },
    _getAccountHeart(accountId: string) {
      return accountHearts.get(accountId)
    },
    _seedDeviceEntitlement(playerId: string, grantedAt: number, metadataJson: string | null = null) {
      deviceEntitlements.set(playerId, { granted_at: grantedAt, metadata_json: metadataJson })
    },
    _seedAccountEntitlement(accountId: string, grantedAt: number, metadataJson: string | null = null) {
      accountEntitlements.set(accountId, { granted_at: grantedAt, metadata_json: metadataJson })
    },
    _getAccountEntitlement(accountId: string) {
      return accountEntitlements.get(accountId)
    },
    _seedPublicProfile(playerId: string) {
      publicProfiles.add(playerId)
    },
    _hasPublicProfile(playerId: string) {
      return publicProfiles.has(playerId)
    },
    _seedFriendCode(playerId: string) {
      friendCodes.add(playerId)
    },
    _hasFriendCode(playerId: string) {
      return friendCodes.has(playerId)
    },
    _seedFriendship(a: string, b: string) {
      friendships.add(a < b ? `${a}::${b}` : `${b}::${a}`)
    },
    _hasFriendship(a: string, b: string) {
      return friendships.has(a < b ? `${a}::${b}` : `${b}::${a}`)
    },
    _seedFriendRequestInvolving(playerId: string) {
      friendRequestPlayerIds.add(playerId)
    },
    _hasFriendRequestInvolving(playerId: string) {
      return friendRequestPlayerIds.has(playerId)
    },
    _hasDeviceCredential(playerId: string) {
      return deviceCredentials.has(playerId)
    },
    _hasAccount(accountId: string) {
      return accounts.has(accountId)
    },
    _getAccountDevices(accountId: string) {
      return [...accountDevices.entries()].filter(([, aId]) => aId === accountId).map(([playerId]) => playerId)
    },
    _seedShareRewardGrant(rewardId: string, playerId: string | null, accountId: string | null, grantedAt: number) {
      shareRewardGrants.set(rewardId, { player_id: playerId, account_id: accountId, granted_at: grantedAt })
    },
    _countShareRewardGrants() {
      return shareRewardGrants.size
    },
    _getShareRewardGrant(rewardId: string) {
      return shareRewardGrants.get(rewardId)
    },
    /** Phase9 item9: アカウント/デバイス削除後のPII残留テスト用。 */
    _seedIapTransaction(
      transactionId: string,
      originalTransactionId: string,
      playerId: string | null,
      accountId: string | null,
      purchasedAt: number,
    ) {
      iapTransactions.set(transactionId, {
        original_transaction_id: originalTransactionId,
        product_id: 'com.yugonakai.dopagakigame.dopapass',
        player_id: playerId,
        account_id: accountId,
        app_account_token: null,
        environment: 'Production',
        purchased_at: purchasedAt,
        revoked_at: null,
      })
    },
    _getIapTransaction(transactionId: string) {
      return iapTransactions.get(transactionId)
    },
    _seedAdRewardGrant(rewardId: string, playerId: string | null, accountId: string | null, grantedAt: number) {
      adRewardGrants.set(rewardId, { player_id: playerId, account_id: accountId, granted_at: grantedAt })
    },
    _getAdRewardGrant(rewardId: string) {
      return adRewardGrants.get(rewardId)
    },
    /** [ランキング×プロフィール連携ラウンド2] 世界対戦ランキング/プロフィール向けテストの戦績シード。 */
    _seedBattleStats(playerId: string, wins: number, maxStreak: number, updatedAt = 0) {
      playerBattleStats.set(playerId, { wins, max_streak: maxStreak, updated_at: updatedAt })
    },
    /** [ランキング×プロフィール連携ラウンド2] player_public_profilesのニックネーム/アイコン/称号スナップショットのシード。 */
    _seedPublicProfileSnapshot(
      playerId: string,
      nickname: string,
      avatarJson: string,
      equippedTitleId: string | null,
      updatedAt: number,
      countryCode: string | null = null,
      // [称号3つ表示ラウンド] サブ1/サブ2。既存の呼び出し元は省略すれば[null, null]のまま。
      subTitleIds: [string | null, string | null] = [null, null],
    ) {
      publicProfileSnapshots.set(playerId, {
        nickname,
        avatar_json: avatarJson,
        equipped_title_id: equippedTitleId,
        sub_title_1: subTitleIds[0],
        sub_title_2: subTitleIds[1],
        country_code: countryCode,
        updated_at: updatedAt,
      })
    },
  }
}
