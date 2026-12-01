import { describe, expect, it } from 'vitest'
import { consumeHeart, getEffectiveHeartState, getPassState, grantHeart, grantPass, promoteDeviceToAccount } from './entitlementsRepository'
import { createAuthFakeD1Database } from './authTestFakeD1'
import type { AuthContext } from './auth'

const deviceAuth = (playerId: string): AuthContext => ({ playerId, accountId: null })
const accountAuth = (playerId: string, accountId: string): AuthContext => ({ playerId, accountId })

describe('getPassState / grantPass', () => {
  it('a brand-new device does not own DOPA_PASS', async () => {
    const db = createAuthFakeD1Database()
    const state = await getPassState(db as never, deviceAuth('pid-1'))
    expect(state).toEqual({ owned: false, grantedAt: null, isLaunchCampaignPurchaser: false })
  })

  it('grantPass makes the device own it, with the launch-campaign flag preserved', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    await grantPass(db as never, deviceAuth('pid-1'), now, 'qa_dev', true)
    const state = await getPassState(db as never, deviceAuth('pid-1'))
    expect(state).toEqual({ owned: true, grantedAt: now, isLaunchCampaignPurchaser: true })
  })

  it('granting twice is idempotent (no double-grant, original grantedAt is preserved)', async () => {
    const db = createAuthFakeD1Database()
    const first = Date.now()
    await grantPass(db as never, deviceAuth('pid-1'), first, 'qa_dev', false)
    const second = first + 10_000
    await grantPass(db as never, deviceAuth('pid-1'), second, 'iap_apple', true)
    const state = await getPassState(db as never, deviceAuth('pid-1'))
    // 2回目の呼び出しはON CONFLICT DO NOTHINGで無視される——grantedAt/フラグは1回目のまま。
    expect(state).toEqual({ owned: true, grantedAt: first, isLaunchCampaignPurchaser: false })
  })

  it('an account-linked identity is scoped by accountId, independent of the device-only state', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    await grantPass(db as never, deviceAuth('pid-1'), now, 'qa_dev', false)
    const accountState = await getPassState(db as never, accountAuth('pid-1', 'account-1'))
    expect(accountState.owned).toBe(false)
  })
})

describe('getEffectiveHeartState', () => {
  it('initializes a brand-new identity to 5 hearts', async () => {
    const db = createAuthFakeD1Database()
    const state = await getEffectiveHeartState(db as never, deviceAuth('pid-1'), Date.now())
    expect(state.count).toBe(5)
  })

  it('applies natural regen after enough elapsed time, capped at 5', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    db._seedDeviceHeart('pid-1', 2, now - 25 * 60 * 1000) // 25分前、20分で1回復のはずなので+1
    const state = await getEffectiveHeartState(db as never, deviceAuth('pid-1'), now)
    expect(state.count).toBe(3)
  })
})

describe('consumeHeart', () => {
  it('DOPA PASS owners always succeed without touching the balance', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    await grantPass(db as never, deviceAuth('pid-1'), now, 'qa_dev', false)
    db._seedDeviceHeart('pid-1', 0, now)
    const result = await consumeHeart(db as never, deviceAuth('pid-1'), now)
    expect(result).toEqual({ ok: true, remaining: 0, bypassed: true })
  })

  it('a non-owner with hearts remaining can consume one', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    db._seedDeviceHeart('pid-1', 3, now)
    const result = await consumeHeart(db as never, deviceAuth('pid-1'), now)
    expect(result).toEqual({ ok: true, remaining: 2, bypassed: false })
  })

  it('a non-owner with zero hearts cannot consume', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    db._seedDeviceHeart('pid-1', 0, now)
    const result = await consumeHeart(db as never, deviceAuth('pid-1'), now)
    expect(result).toEqual({ ok: false, remaining: 0, reason: 'insufficient' })
  })

  it('prevents double-spend: with exactly 1 heart left, only one of two concurrent consume calls succeeds', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    db._seedDeviceHeart('pid-1', 1, now)
    const [first, second] = await Promise.all([consumeHeart(db as never, deviceAuth('pid-1'), now), consumeHeart(db as never, deviceAuth('pid-1'), now)])
    const successes = [first, second].filter((r) => r.ok)
    expect(successes).toHaveLength(1)
    expect(db._getDeviceHeart('pid-1')?.count).toBe(0)
  })
})

describe('grantHeart', () => {
  it('adds the given delta, allowing the balance to exceed HEART_CAP by design', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    db._seedDeviceHeart('pid-1', 5, now)
    const state = await grantHeart(db as never, deviceAuth('pid-1'), now, 1)
    expect(state.count).toBe(6)
  })
})

describe('promoteDeviceToAccount', () => {
  it('copies (not moves) the device PASS + hearts into a fresh account', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    await grantPass(db as never, deviceAuth('pid-1'), now, 'qa_dev', true)
    db._seedDeviceHeart('pid-1', 3, now)

    await promoteDeviceToAccount(db as never, 'pid-1', 'account-1', now)

    const accountPass = await getPassState(db as never, accountAuth('pid-1', 'account-1'))
    expect(accountPass).toEqual({ owned: true, grantedAt: now, isLaunchCampaignPurchaser: true })
    expect(db._getAccountHeart('account-1')?.count).toBe(3)

    // device側の記録は消えていない（移動ではなくコピー）。
    const devicePass = await getPassState(db as never, deviceAuth('pid-1'))
    expect(devicePass.owned).toBe(true)
    expect(db._getDeviceHeart('pid-1')?.count).toBe(3)
  })

  it('does not double-credit hearts when the account already has a heart balance', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    db._seedAccountHeart('account-1', 10, now)
    db._seedDeviceHeart('pid-2', 5, now)

    await promoteDeviceToAccount(db as never, 'pid-2', 'account-1', now)

    // すでにaccount側に実績があるため、device側の5個が追加で加算されない。
    expect(db._getAccountHeart('account-1')?.count).toBe(10)
  })

  it('does not overwrite an existing account PASS grant', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    const earlier = now - 100_000
    await grantPass(db as never, accountAuth('pid-1', 'account-1'), earlier, 'iap_apple', false)
    db._seedDeviceEntitlement('pid-2', now, JSON.stringify({ isLaunchCampaignPurchaser: true }))

    await promoteDeviceToAccount(db as never, 'pid-2', 'account-1', now)

    const accountPass = await getPassState(db as never, accountAuth('pid-1', 'account-1'))
    expect(accountPass).toEqual({ owned: true, grantedAt: earlier, isLaunchCampaignPurchaser: false })
  })
})
