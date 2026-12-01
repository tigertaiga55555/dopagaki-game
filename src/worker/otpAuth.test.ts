import { describe, expect, it } from 'vitest'
import { findOrCreateAccountByEmail, linkDeviceToAccount, requestOtp, verifyOtpCode } from './otpAuth'
import { registerDevice } from './auth'
import { createAuthFakeD1Database } from './authTestFakeD1'

describe('requestOtp', () => {
  it('rejects an obviously malformed email without sending anything', async () => {
    const db = createAuthFakeD1Database()
    const result = await requestOtp(db as never, { RESEND_API_KEY: 'key' }, 'not-an-email', Date.now())
    expect(result).toEqual({ ok: false, reason: 'invalid_email' })
  })

  it('fails gracefully (send_failed) when RESEND_API_KEY is not configured, without throwing', async () => {
    const db = createAuthFakeD1Database()
    const result = await requestOtp(db as never, {}, 'user@example.com', Date.now())
    expect(result).toEqual({ ok: false, reason: 'send_failed' })
  })

  it('rate-limits a second request for the same email within 60 seconds (spam防止)', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    db._seedOtp('user@example.com', 'irrelevant-hash', now + 10 * 60 * 1000, 0, now)
    const result = await requestOtp(db as never, {}, 'user@example.com', now + 5000)
    expect(result).toEqual({ ok: false, reason: 'rate_limited' })
  })
})

describe('verifyOtpCode', () => {
  it('returns not_found when no code was ever requested for this email', async () => {
    const db = createAuthFakeD1Database()
    const result = await verifyOtpCode(db as never, 'nobody@example.com', '123456', Date.now())
    expect(result).toEqual({ ok: false, reason: 'not_found' })
  })

  it('accepts the correct code and marks it consumed', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    const { sha256Hex } = await import('./auth')
    const hash = await sha256Hex('654321')
    db._seedOtp('user@example.com', hash, now + 10 * 60 * 1000, 0, now)
    const result = await verifyOtpCode(db as never, 'user@example.com', '654321', now)
    expect(result).toEqual({ ok: true })
    expect(db._getOtp('user@example.com')?.consumed).toBe(1)
  })

  it('rejects reuse of an already-consumed code (one-time use)', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    const { sha256Hex } = await import('./auth')
    const hash = await sha256Hex('654321')
    db._seedOtp('user@example.com', hash, now + 10 * 60 * 1000, 0, now, 1)
    const result = await verifyOtpCode(db as never, 'user@example.com', '654321', now)
    expect(result).toEqual({ ok: false, reason: 'already_consumed' })
  })

  it('rejects an expired code even if it is otherwise correct', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    const { sha256Hex } = await import('./auth')
    const hash = await sha256Hex('654321')
    db._seedOtp('user@example.com', hash, now - 1000, 0, now - 20 * 60 * 1000)
    const result = await verifyOtpCode(db as never, 'user@example.com', '654321', now)
    expect(result).toEqual({ ok: false, reason: 'expired' })
  })

  it('locks out further verification after 5 wrong attempts (brute-force防止), even with the right code afterwards', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    const { sha256Hex } = await import('./auth')
    const hash = await sha256Hex('654321')
    db._seedOtp('user@example.com', hash, now + 10 * 60 * 1000, 0, now)

    for (let i = 0; i < 5; i++) {
      const wrong = await verifyOtpCode(db as never, 'user@example.com', '000000', now)
      expect(wrong).toEqual({ ok: false, reason: 'wrong_code' })
    }

    // 6回目、正しいコードを入れても既にlockedになっている。
    const result = await verifyOtpCode(db as never, 'user@example.com', '654321', now)
    expect(result).toEqual({ ok: false, reason: 'locked' })
  })
})

describe('findOrCreateAccountByEmail', () => {
  it('creates a new account on first call and returns the same id on repeat calls', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    const first = await findOrCreateAccountByEmail(db as never, 'user@example.com', now)
    const second = await findOrCreateAccountByEmail(db as never, 'user@example.com', now)
    expect(first).toBe(second)
  })
})

describe('linkDeviceToAccount', () => {
  it('invalidates any token issued before the link/switch by bumping device_credentials.token_version', async () => {
    const db = createAuthFakeD1Database()
    const registered = await registerDevice(db as never, 'pid-1', Date.now())
    if (!registered.ok) throw new Error('setup failed')

    const now = Date.now()
    const accountId = await findOrCreateAccountByEmail(db as never, 'user@example.com', now)
    await linkDeviceToAccount(db as never, 'pid-1', accountId, now)

    // 1回目のリンクでtoken_versionが2まで進んでいるはず。
    const { issueDeviceToken } = await import('./auth')
    const issued = await issueDeviceToken(db as never, 'test-secret', 'pid-1', registered.deviceSecret, now)
    if (!issued.ok) throw new Error('setup failed')

    // 別のアカウントへ切り替える。
    const otherAccountId = await findOrCreateAccountByEmail(db as never, 'other@example.com', now)
    await linkDeviceToAccount(db as never, 'pid-1', otherAccountId, now)

    const { authenticateRequest } = await import('./auth')
    const result = await authenticateRequest(
      new Request('https://example.com/api/friends', { headers: { Authorization: `Bearer ${issued.token}` } }),
      { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' },
    )
    expect(result).toBeNull()
  })

  it('replaces a previous link rather than allowing a device to belong to two accounts at once', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    const accountA = await findOrCreateAccountByEmail(db as never, 'a@example.com', now)
    const accountB = await findOrCreateAccountByEmail(db as never, 'b@example.com', now)
    await linkDeviceToAccount(db as never, 'pid-1', accountA, now)
    await linkDeviceToAccount(db as never, 'pid-1', accountB, now)

    const { lookupLinkedAccountId } = await import('./auth')
    const linked = await lookupLinkedAccountId(db as never, 'pid-1')
    expect(linked).toBe(accountB)
  })
})
