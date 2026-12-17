/**
 * 次フェーズ（FRIENDS/ナビ刷新ラウンド、item 27）: friendsRepository.ts専用のテストフェイクD1。
 * 既存のtestFakeD1.ts/battleTestFakeD1.tsと同じ方針（本物のSQLパーサは実装せず、
 * friendsRepository.tsが実際に発行する既知クエリだけを認識するインメモリstore）。
 *
 * db.batch()も使うため（respondToRequest/sendRequestByCodeの「承認+friendships挿入」を
 * 1回のbatchでまとめて実行する箇所）、トップレベルのbatch()メソッドも用意する——
 * テスト用途のため、本物のD1のような原子性（全成功/全失敗）は実装せず、単純に
 * 配列の各文を順番に実行するだけで十分。
 */
interface ProfileRow {
  player_id: string
  nickname: string
  avatar_json: string
  equipped_title_id: string | null
  sub_title_1: string | null
  sub_title_2: string | null
  country_code: string | null
  has_dopa_pass: number
  best_dopa_percent: number
  endless_beginner_best: number
  endless_intermediate_best: number
  endless_advanced_best: number
  world_battle_wins: number
  achievement_count: number
  updated_at: number
}

interface FriendRequestRow {
  id: string
  from_player_id: string
  to_player_id: string
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled'
  created_at: number
  responded_at: number | null
}

export function createFriendsFakeD1Database() {
  const profiles = new Map<string, ProfileRow>()
  const codesByPlayer = new Map<string, string>()
  const playerByCode = new Map<string, string>()
  const requests: FriendRequestRow[] = []
  const friendships = new Map<string, number>()
  // Phase 9（セキュリティ強化ラウンド、item 3）: FRIENDS系エンドポイントがauthenticateRequest()
  // 必須になったため、本物の/api/auth/device-tokenでトークンを発行できるよう、
  // device_credentials/accountsの最小限の読み書きを追加する。
  const deviceCredentials = new Map<string, { device_secret_hash: string; token_version: number }>()
  const accounts = new Map<string, { token_version: number }>()
  const accountDevices = new Map<string, string>()

  function friendshipKey(a: string, b: string): string {
    return `${a}|${b}`
  }

  function prepare(query: string) {
    let boundValues: unknown[] = []
    const stmt = {
      bind(...values: unknown[]) {
        boundValues = values
        return stmt
      },
      async run() {
        if (query.startsWith('INSERT INTO player_public_profiles')) {
          const [
            playerId,
            nickname,
            avatarJson,
            equippedTitleId,
            subTitle1,
            subTitle2,
            countryCode,
            hasDopaPass,
            bestDopaPercent,
            endlessBeginnerBest,
            endlessIntermediateBest,
            endlessAdvancedBest,
            worldBattleWins,
            achievementCount,
            updatedAt,
          ] = boundValues as [
            string,
            string,
            string,
            string | null,
            string | null,
            string | null,
            string | null,
            number,
            number,
            number,
            number,
            number,
            number,
            number,
            number,
          ]
          profiles.set(playerId, {
            player_id: playerId,
            nickname,
            avatar_json: avatarJson,
            equipped_title_id: equippedTitleId,
            sub_title_1: subTitle1,
            sub_title_2: subTitle2,
            country_code: countryCode,
            has_dopa_pass: hasDopaPass,
            best_dopa_percent: bestDopaPercent,
            endless_beginner_best: endlessBeginnerBest,
            endless_intermediate_best: endlessIntermediateBest,
            endless_advanced_best: endlessAdvancedBest,
            world_battle_wins: worldBattleWins,
            achievement_count: achievementCount,
            updated_at: updatedAt,
          })
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO friend_codes')) {
          const [playerId, code, _createdAt] = boundValues as [string, string, number]
          if (codesByPlayer.has(playerId) || playerByCode.has(code)) {
            throw new Error('UNIQUE constraint failed: friend_codes')
          }
          codesByPlayer.set(playerId, code)
          playerByCode.set(code, playerId)
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO friend_requests')) {
          const [id, fromPlayerId, toPlayerId, createdAt] = boundValues as [string, string, string, number]
          requests.push({ id, from_player_id: fromPlayerId, to_player_id: toPlayerId, status: 'pending', created_at: createdAt, responded_at: null })
          return { success: true, meta: {} }
        }
        if (query.startsWith('UPDATE friend_requests SET status = ')) {
          const isAccept = query.includes("'accepted'")
          const [respondedAt, id] = boundValues as [number, string]
          const row = requests.find((r) => r.id === id)
          if (row) {
            row.status = isAccept ? 'accepted' : 'rejected'
            row.responded_at = respondedAt
          }
          return { success: true, meta: {} }
        }
        if (query.startsWith('INSERT INTO friendships')) {
          const [a, b, createdAt] = boundValues as [string, string, number]
          const key = friendshipKey(a, b)
          if (!friendships.has(key)) friendships.set(key, createdAt)
          return { success: true, meta: {} }
        }
        if (query.startsWith('DELETE FROM friendships WHERE player_a_id = ? AND player_b_id = ?')) {
          const [a, b] = boundValues as [string, string]
          friendships.delete(friendshipKey(a, b))
          return { success: true, meta: {} }
        }
        throw new Error(`friends fake D1: unsupported run() query: ${query}`)
      },
      async first<T>() {
        if (query.startsWith('SELECT * FROM player_public_profiles WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          return (profiles.get(playerId) as T | undefined) ?? null
        }
        if (query.startsWith('SELECT code FROM friend_codes WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          const code = codesByPlayer.get(playerId)
          return (code ? { code } : null) as T | null
        }
        if (query.startsWith('SELECT player_id FROM friend_codes WHERE code = ?')) {
          const [code] = boundValues as [string]
          const playerId = playerByCode.get(code)
          return (playerId ? { player_id: playerId } : null) as T | null
        }
        if (query.startsWith('SELECT 1 FROM friendships WHERE player_a_id = ? AND player_b_id = ?')) {
          const [a, b] = boundValues as [string, string]
          return (friendships.has(friendshipKey(a, b)) ? ({ '1': 1 } as unknown as T) : null)
        }
        if (query.startsWith('SELECT id FROM friend_requests WHERE from_player_id = ? AND to_player_id = ? AND status = ')) {
          const [fromPlayerId, toPlayerId] = boundValues as [string, string]
          const row = requests.find((r) => r.from_player_id === fromPlayerId && r.to_player_id === toPlayerId && r.status === 'pending')
          return (row ? { id: row.id } : null) as T | null
        }
        if (query.startsWith('SELECT from_player_id, to_player_id FROM friend_requests WHERE id = ?')) {
          const [id] = boundValues as [string]
          const row = requests.find((r) => r.id === id && r.status === 'pending')
          return (row ? { from_player_id: row.from_player_id, to_player_id: row.to_player_id } : null) as T | null
        }
        if (query.startsWith('SELECT device_secret_hash, token_version FROM device_credentials WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          return (deviceCredentials.get(playerId) as T | undefined) ?? null
        }
        if (query.startsWith('SELECT token_version FROM device_credentials WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          const row = deviceCredentials.get(playerId)
          return (row ? ({ token_version: row.token_version } as unknown as T) : null)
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
        // [称号3つ表示ラウンド] handleUpsertPublicProfileがgetPassState()を呼ぶようになった
        // (subTitleIdsの偽装防止検証のため)。このテストファイルのプレイヤーは誰もDOPA PASSを
        // 持たないため、常にnull(未所有)を返せば既存のFRIENDSルートテストの挙動は変わらない。
        if (
          query.startsWith(`SELECT granted_at, metadata_json FROM device_entitlements WHERE player_id = ? AND entitlement_key = 'DOPA_PASS'`) ||
          query.startsWith(`SELECT granted_at, metadata_json FROM account_entitlements WHERE account_id = ? AND entitlement_key = 'DOPA_PASS'`)
        ) {
          return null
        }
        throw new Error(`friends fake D1: unsupported first() query: ${query}`)
      },
      async all<T>() {
        if (query.includes('FROM friend_requests r') && query.includes('LEFT JOIN player_public_profiles')) {
          const [playerId] = boundValues as [string]
          const pending = requests
            .filter((r) => r.to_player_id === playerId && r.status === 'pending')
            .sort((a, b) => b.created_at - a.created_at)
          const results = pending.map((r) => {
            const profile = profiles.get(r.from_player_id)
            return {
              request_id: r.id,
              from_player_id: r.from_player_id,
              created_at: r.created_at,
              ...(profile ?? { nickname: null }),
            }
          })
          return { results: results as T[], success: true, meta: {} }
        }
        if (query.startsWith('SELECT player_a_id, player_b_id, created_at FROM friendships')) {
          const [playerId] = boundValues as [string]
          const results: { player_a_id: string; player_b_id: string; created_at: number }[] = []
          for (const [key, createdAt] of friendships) {
            const [a, b] = key.split('|')
            if (a === playerId || b === playerId) results.push({ player_a_id: a, player_b_id: b, created_at: createdAt })
          }
          return { results: results as T[], success: true, meta: {} }
        }
        throw new Error(`friends fake D1: unsupported all() query: ${query}`)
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
    _profiles: profiles,
    _requests: requests,
    _friendships: friendships,
    /** Phase 9 item 3: テストのセットアップ専用——/api/auth/device-tokenで本物のトークンを発行できるようにする近道。 */
    _seedDevice(playerId: string, deviceSecretHash: string, tokenVersion = 1) {
      deviceCredentials.set(playerId, { device_secret_hash: deviceSecretHash, token_version: tokenVersion })
    },
  }
}
