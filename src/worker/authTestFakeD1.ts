/**
 * iOS化・認証基盤ラウンド（設計書§2,4,6）: auth.test.ts・otpAuth.test.ts専用の
 * 最小限D1フェイク（battleTestFakeD1.ts・friendsTestFakeD1.tsと同じ方針）。
 * auth.ts/otpAuth.tsが実際に発行するdevice_credentials/accounts/account_devices/
 * email_otp_codesへのクエリだけを認識する。
 *
 * device_credentials.player_idがPRIMARY KEYであることを、本物のD1と同じく
 * 「2回目のINSERTは例外を投げる」形で再現する——これが
 * 「他人が先に同じplayerIdを登録済みならalready_registeredになる」という
 * 設計上の保証を、フェイクD1レベルでも裏切らないようにするため。
 */
export function createAuthFakeD1Database() {
  const deviceCredentials = new Map<string, { device_secret_hash: string; token_version: number }>()
  const accounts = new Map<string, { email: string; token_version: number }>()
  const accountDevices = new Map<string, string>() // player_id -> account_id
  const otpCodes = new Map<string, { code_hash: string; expires_at: number; attempts: number; requested_at: number; consumed: number }>()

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
          const [accountId, email] = boundValues as [string, string]
          if (accounts.has(accountId)) throw new Error('UNIQUE constraint failed: accounts.account_id')
          for (const row of accounts.values()) {
            if (row.email === email) throw new Error('UNIQUE constraint failed: accounts.email')
          }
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
        if (query.startsWith('INSERT INTO email_otp_codes') && query.includes('ON CONFLICT')) {
          const [email, codeHash, expiresAt, requestedAt] = boundValues as [string, string, number, number]
          otpCodes.set(email, { code_hash: codeHash, expires_at: expiresAt, attempts: 0, requested_at: requestedAt, consumed: 0 })
          return { success: true, meta: {} }
        }
        if (query.startsWith('UPDATE email_otp_codes SET attempts = attempts + 1 WHERE email = ?')) {
          const [email] = boundValues as [string]
          const row = otpCodes.get(email)
          if (row) row.attempts += 1
          return { success: true, meta: {} }
        }
        if (query.startsWith('UPDATE email_otp_codes SET consumed = 1 WHERE email = ?')) {
          const [email] = boundValues as [string]
          const row = otpCodes.get(email)
          if (row) row.consumed = 1
          return { success: true, meta: {} }
        }
        throw new Error(`auth fake D1: unsupported run() query: ${query}`)
      },
      async first<T>() {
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
        if (query.startsWith('SELECT account_id FROM accounts WHERE email = ?')) {
          const [email] = boundValues as [string]
          for (const [accountId, row] of accounts) if (row.email === email) return { account_id: accountId } as unknown as T
          return null
        }
        if (query.startsWith('SELECT token_version FROM device_credentials WHERE player_id = ?')) {
          const [playerId] = boundValues as [string]
          const row = deviceCredentials.get(playerId)
          return (row ? ({ token_version: row.token_version } as unknown as T) : null)
        }
        if (query.startsWith('SELECT code_hash, expires_at, attempts, consumed FROM email_otp_codes WHERE email = ?')) {
          const [email] = boundValues as [string]
          return (otpCodes.get(email) as T | undefined) ?? null
        }
        if (query.startsWith('SELECT requested_at FROM email_otp_codes WHERE email = ?')) {
          const [email] = boundValues as [string]
          const row = otpCodes.get(email)
          return (row ? ({ requested_at: row.requested_at } as unknown as T) : null)
        }
        throw new Error(`auth fake D1: unsupported first() query: ${query}`)
      },
      async all() {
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
    _seedAccount(accountId: string, email: string, tokenVersion = 1) {
      accounts.set(accountId, { email, token_version: tokenVersion })
    },
    _linkDeviceToAccount(playerId: string, accountId: string) {
      accountDevices.set(playerId, accountId)
    },
    _seedOtp(email: string, codeHash: string, expiresAt: number, attempts = 0, requestedAt = 0, consumed = 0) {
      otpCodes.set(email, { code_hash: codeHash, expires_at: expiresAt, attempts, requested_at: requestedAt, consumed })
    },
    _getOtp(email: string) {
      return otpCodes.get(email)
    },
  }
}
