import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import {
  DOPA_PASS_PRODUCT_ID,
  deriveAppAccountToken,
  expectedAppAccountTokenIdentity,
  fetchTransactionInfo,
  revokePassForOriginalTransaction,
  verifyAndGrantPurchase,
  type AppleIapEnv,
} from './appleIap'
import { getPassState } from './entitlementsRepository'
import { createAuthFakeD1Database } from './authTestFakeD1'
import type { AuthContext } from './auth'

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** appleIap.tsのdecodeJwsPayload()は署名検証をしないため、テストでは中身（payload segment）だけが正しければよい。 */
function buildFakeJws(payload: unknown): string {
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)))
  return `fake-header.${body}.fake-signature`
}

let testEnv: AppleIapEnv

beforeAll(async () => {
  // テスト専用のECDSA P-256キーペアをその場で生成し、.p8 PEM相当の文字列を組み立てる
  // （本番のAPPLE_IAP_KEY_CONTENTと同じ「PEM全体をBase64エンコードした文字列」という形）。
  const keyPair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const pkcs8 = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey)
  let binary = ''
  for (const byte of new Uint8Array(pkcs8)) binary += String.fromCharCode(byte)
  const standardBase64 = btoa(binary)
  const pem = `-----BEGIN PRIVATE KEY-----\n${standardBase64}\n-----END PRIVATE KEY-----`
  testEnv = {
    APPLE_IAP_KEY_ID: 'test-key-id',
    APPLE_IAP_ISSUER_ID: 'test-issuer-id',
    APPLE_IAP_KEY_CONTENT: btoa(pem),
    APPLE_BUNDLE_ID: 'com.yugonakai.dopagakigame',
  }
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const deviceAuth = (playerId: string): AuthContext => ({ playerId, accountId: null })

describe('deriveAppAccountToken / expectedAppAccountTokenIdentity', () => {
  it('is deterministic: the same identity always yields the same UUID', async () => {
    const a = await deriveAppAccountToken('device:pid-1')
    const b = await deriveAppAccountToken('device:pid-1')
    expect(a).toBe(b)
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })

  it('different identities yield different tokens', async () => {
    const a = await deriveAppAccountToken('device:pid-1')
    const b = await deriveAppAccountToken('device:pid-2')
    expect(a).not.toBe(b)
  })

  it('prefers accountId over playerId once linked', () => {
    expect(expectedAppAccountTokenIdentity({ playerId: 'pid-1', accountId: 'account-1' })).toBe('account:account-1')
    expect(expectedAppAccountTokenIdentity({ playerId: 'pid-1', accountId: null })).toBe('device:pid-1')
  })
})

describe('fetchTransactionInfo', () => {
  it('returns null when Apple IAP credentials are not configured', async () => {
    const result = await fetchTransactionInfo({}, 'txn-1', Date.now())
    expect(result).toBeNull()
  })

  it('decodes the transaction info from a successful production response', async () => {
    const fakeFetch = vi.fn(async (url: string) => {
      expect(url).toContain('api.storekit.itunes.apple.com')
      return new Response(
        JSON.stringify({
          signedTransactionInfo: buildFakeJws({
            transactionId: 'txn-1',
            originalTransactionId: 'txn-1',
            bundleId: 'com.yugonakai.dopagakigame',
            productId: DOPA_PASS_PRODUCT_ID,
            appAccountToken: 'some-uuid',
            purchaseDate: 1000,
            environment: 'Production',
          }),
        }),
        { status: 200 },
      )
    })
    vi.stubGlobal('fetch', fakeFetch)

    const result = await fetchTransactionInfo(testEnv, 'txn-1', Date.now())
    expect(result?.productId).toBe(DOPA_PASS_PRODUCT_ID)
    expect(result?.revocationDate).toBeNull()
  })

  it('falls back to sandbox when production returns non-ok', async () => {
    const fakeFetch = vi.fn(async (url: string) => {
      if (url.includes('api.storekit.itunes.apple.com')) return new Response('not found', { status: 404 })
      return new Response(
        JSON.stringify({
          signedTransactionInfo: buildFakeJws({
            transactionId: 'txn-sandbox-1',
            originalTransactionId: 'txn-sandbox-1',
            bundleId: 'com.yugonakai.dopagakigame',
            productId: DOPA_PASS_PRODUCT_ID,
            appAccountToken: 'some-uuid',
            purchaseDate: 1000,
            environment: 'Sandbox',
          }),
        }),
        { status: 200 },
      )
    })
    vi.stubGlobal('fetch', fakeFetch)

    const result = await fetchTransactionInfo(testEnv, 'txn-sandbox-1', Date.now())
    expect(result?.environment).toBe('Sandbox')
  })
})

describe('verifyAndGrantPurchase', () => {
  it('grants DOPA_PASS when the transaction matches the expected product/bundle/appAccountToken', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const expectedToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(auth))

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-1',
              originalTransactionId: 'txn-1',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: expectedToken,
              purchaseDate: 1000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        ),
      ),
    )

    const result = await verifyAndGrantPurchase(db as never, testEnv, auth, 'txn-1', Date.now())
    expect(result).toEqual({ ok: true, alreadyProcessed: false })
    const pass = await getPassState(db as never, auth)
    expect(pass.owned).toBe(true)
  })

  it('rejects a transaction whose appAccountToken belongs to a different identity (anti-impersonation)', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const someoneElsesToken = await deriveAppAccountToken('device:someone-else')

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-stolen',
              originalTransactionId: 'txn-stolen',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: someoneElsesToken,
              purchaseDate: 1000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        ),
      ),
    )

    const result = await verifyAndGrantPurchase(db as never, testEnv, auth, 'txn-stolen', Date.now())
    expect(result).toEqual({ ok: false, reason: 'token_mismatch' })
    const pass = await getPassState(db as never, auth)
    expect(pass.owned).toBe(false)
  })

  it('rejects a transaction for a different product id', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const expectedToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(auth))

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-wrong-product',
              originalTransactionId: 'txn-wrong-product',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: 'com.yugonakai.dopagakigame.something_else',
              appAccountToken: expectedToken,
              purchaseDate: 1000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        ),
      ),
    )

    const result = await verifyAndGrantPurchase(db as never, testEnv, auth, 'txn-wrong-product', Date.now())
    expect(result).toEqual({ ok: false, reason: 'wrong_product' })
  })

  it('rejects a revoked (refunded) transaction without granting anything', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const expectedToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(auth))

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-revoked',
              originalTransactionId: 'txn-revoked',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: expectedToken,
              purchaseDate: 1000,
              revocationDate: 2000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        ),
      ),
    )

    const result = await verifyAndGrantPurchase(db as never, testEnv, auth, 'txn-revoked', Date.now())
    expect(result).toEqual({ ok: false, reason: 'revoked' })
    const pass = await getPassState(db as never, auth)
    expect(pass.owned).toBe(false)
  })

  it('is idempotent: re-verifying the same already-processed transaction does not double-grant or error', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const expectedToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(auth))

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-repeat',
              originalTransactionId: 'txn-repeat',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: expectedToken,
              purchaseDate: 1000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        ),
      ),
    )

    const first = await verifyAndGrantPurchase(db as never, testEnv, auth, 'txn-repeat', Date.now())
    const second = await verifyAndGrantPurchase(db as never, testEnv, auth, 'txn-repeat', Date.now())
    expect(first).toEqual({ ok: true, alreadyProcessed: false })
    expect(second).toEqual({ ok: true, alreadyProcessed: true })
  })
})

describe('revokePassForOriginalTransaction', () => {
  it('revokes the DOPA_PASS entitlement of whoever owned the refunded original transaction', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const expectedToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(auth))

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-to-refund',
              originalTransactionId: 'orig-txn-1',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: expectedToken,
              purchaseDate: 1000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        ),
      ),
    )
    await verifyAndGrantPurchase(db as never, testEnv, auth, 'txn-to-refund', Date.now())
    expect((await getPassState(db as never, auth)).owned).toBe(true)

    await revokePassForOriginalTransaction(db as never, 'orig-txn-1', Date.now())
    expect((await getPassState(db as never, auth)).owned).toBe(false)
  })

  it('does nothing when no transaction matches the given originalTransactionId', async () => {
    const db = createAuthFakeD1Database()
    await expect(revokePassForOriginalTransaction(db as never, 'unknown-orig-txn', Date.now())).resolves.toBeUndefined()
  })
})
