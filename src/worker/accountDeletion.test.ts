import { describe, expect, it } from 'vitest'
import { deleteAccount, deleteDevice } from './accountDeletion'
import { createAuthFakeD1Database } from './authTestFakeD1'

describe('deleteDevice', () => {
  it('removes device credentials, entitlements, hearts, profile, and friend data for this playerId only', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    db._seedDevice('pid-1', 'hash-1')
    db._seedDeviceEntitlement('pid-1', now)
    db._seedDeviceHeart('pid-1', 3, now)
    db._seedPublicProfile('pid-1')
    db._seedFriendCode('pid-1')
    db._seedFriendship('pid-1', 'pid-2')
    db._seedFriendRequestInvolving('pid-1')

    // 無関係な別デバイスのデータは残ることを確認するための対照データ。
    db._seedDevice('pid-2', 'hash-2')
    db._seedPublicProfile('pid-2')

    await deleteDevice(db as never, 'pid-1')

    expect(db._hasDeviceCredential('pid-1')).toBe(false)
    expect(db._getDeviceHeart('pid-1')).toBeUndefined()
    expect(db._hasPublicProfile('pid-1')).toBe(false)
    expect(db._hasFriendCode('pid-1')).toBe(false)
    expect(db._hasFriendship('pid-1', 'pid-2')).toBe(false)
    expect(db._hasFriendRequestInvolving('pid-1')).toBe(false)

    // 無関係な別デバイスには一切影響しない。
    expect(db._hasDeviceCredential('pid-2')).toBe(true)
    expect(db._hasPublicProfile('pid-2')).toBe(true)
  })

  it('when the device was linked to an account, unlinks it but leaves the account and its entitlements untouched', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    db._seedDevice('pid-1', 'hash-1')
    db._seedAccount('account-1', 'user@example.com')
    db._linkDeviceToAccount('pid-1', 'account-1')
    db._seedAccountHeart('account-1', 5, now)

    await deleteDevice(db as never, 'pid-1')

    expect(db._hasDeviceCredential('pid-1')).toBe(false)
    expect(db._hasAccount('account-1')).toBe(true)
    expect(db._getAccountHeart('account-1')?.count).toBe(5)
    expect(db._getAccountDevices('account-1')).toEqual([])
  })
})

describe('deleteAccount', () => {
  it('cascades deleteDevice to every linked device, then removes the account itself', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    db._seedAccount('account-1', 'user@example.com')
    db._seedAccountEntitlement('account-1', now)
    db._seedAccountHeart('account-1', 5, now)

    db._seedDevice('pid-1', 'hash-1')
    db._linkDeviceToAccount('pid-1', 'account-1')
    db._seedPublicProfile('pid-1')

    db._seedDevice('pid-2', 'hash-2')
    db._linkDeviceToAccount('pid-2', 'account-1')
    db._seedPublicProfile('pid-2')

    // 無関係な別アカウント・別デバイスの対照データ。
    db._seedAccount('account-2', 'other@example.com')
    db._seedAccountHeart('account-2', 2, now)
    db._seedDevice('pid-3', 'hash-3')
    db._linkDeviceToAccount('pid-3', 'account-2')

    await deleteAccount(db as never, 'account-1')

    expect(db._hasAccount('account-1')).toBe(false)
    expect(db._hasDeviceCredential('pid-1')).toBe(false)
    expect(db._hasDeviceCredential('pid-2')).toBe(false)
    expect(db._hasPublicProfile('pid-1')).toBe(false)
    expect(db._hasPublicProfile('pid-2')).toBe(false)

    // 無関係な別アカウント・そのデバイスには一切影響しない。
    expect(db._hasAccount('account-2')).toBe(true)
    expect(db._getAccountHeart('account-2')?.count).toBe(2)
    expect(db._hasDeviceCredential('pid-3')).toBe(true)
  })
})
