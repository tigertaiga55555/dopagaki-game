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
import { getPassState, promoteDeviceToAccount } from './entitlementsRepository'
import { createAuthFakeD1Database } from './authTestFakeD1'
import type { AuthContext } from './auth'
import { deleteAccount, deleteDevice } from './accountDeletion'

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

/**
 * 本番ではverifyAndGrantPurchaseが呼ばれる時点でauthenticateRequest()が既に
 * device_credentials/accountsの行の存在を確認済み（＝identityStillExistsが
 * 真になるのは当然の前提）。ユニットテストではauthenticateRequestを経由せず
 * AuthContextを直接組み立てるため、Phase7で追加したidentityStillExistsチェックに
 * 対応して、ここでも実際にfake D1へdevice_credentials行を用意しておく。
 */
function deviceAuth(db: ReturnType<typeof createAuthFakeD1Database>, playerId: string): AuthContext {
  db._seedDevice(playerId, 'fake-hash', 1)
  return { playerId, accountId: null }
}

/**
 * Phase9（セキュリティ強化ラウンド、item 5）: サインイン済み（accountIdを持つ）identity用。
 * deviceAuthと同じくidentityStillExists用の裏付けとして、accountsにも行を用意する。
 */
function accountAuth(db: ReturnType<typeof createAuthFakeD1Database>, playerId: string, accountId: string): AuthContext {
  db._seedDevice(playerId, 'fake-hash', 1)
  db._seedAccount(accountId, null)
  db._linkDeviceToAccount(playerId, accountId)
  return { playerId, accountId }
}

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
    const auth = deviceAuth(db, 'pid-1')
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

  it('grants DOPA_PASS when Apple echoes the appAccountToken back in uppercase (real-device token_mismatch regression, Swift UUID.uuidString is uppercase)', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth(db, 'pid-uppercase')
    const expectedToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(auth))
    expect(expectedToken).toBe(expectedToken.toLowerCase()) // サーバー導出は常に小文字

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-uppercase-1',
              originalTransactionId: 'txn-uppercase-1',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: expectedToken.toUpperCase(), // AppleがSwiftのUUID.uuidString表現で返すケース
              purchaseDate: 1000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        ),
      ),
    )

    const result = await verifyAndGrantPurchase(db as never, testEnv, auth, 'txn-uppercase-1', Date.now())
    expect(result).toEqual({ ok: true, alreadyProcessed: false })
    const pass = await getPassState(db as never, auth)
    expect(pass.owned).toBe(true)
  })

  it('rejects a transaction whose appAccountToken belongs to a different identity (anti-impersonation, signed-in caller)', async () => {
    const db = createAuthFakeD1Database()
    const auth = accountAuth(db, 'pid-1', 'account-1')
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

  it('Phase9 item5: a pure unlinked guest (no signed-in account) hitting a token mismatch is rejected with sign_in_required, even before any restore-record lookup', async () => {
    const db = createAuthFakeD1Database()
    const guestAuth = deviceAuth(db, 'pid-guest-no-account')
    const someoneElsesToken = await deriveAppAccountToken('device:someone-else-2')

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-guest-mismatch',
              originalTransactionId: 'txn-guest-mismatch',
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

    const result = await verifyAndGrantPurchase(db as never, testEnv, guestAuth, 'txn-guest-mismatch', Date.now())
    expect(result).toEqual({ ok: false, reason: 'sign_in_required' })
    const pass = await getPassState(db as never, guestAuth)
    expect(pass.owned).toBe(false)
  })

  describe('[無料オファーコード解放不備 根本修正] appAccountTokenがnullの取引(Apple公式の引き換えURL・設定アプリでのコード入力など、アプリのpurchaseProduct()を経由しない全ての購入)', () => {
    it('ゲスト(未サインイン)でも、誰も一度も検証していない新規のnull-token取引はサインイン不要で直接付与される', async () => {
      const db = createAuthFakeD1Database()
      const guestAuth = deviceAuth(db, 'pid-offercode-guest')

      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          new Response(
            JSON.stringify({
              signedTransactionInfo: buildFakeJws({
                transactionId: 'txn-offercode-1',
                originalTransactionId: 'txn-offercode-1',
                bundleId: 'com.yugonakai.dopagakigame',
                productId: DOPA_PASS_PRODUCT_ID,
                appAccountToken: null,
                purchaseDate: 1000,
                environment: 'Production',
              }),
            }),
            { status: 200 },
          ),
        ),
      )

      const result = await verifyAndGrantPurchase(db as never, testEnv, guestAuth, 'txn-offercode-1', Date.now())
      expect(result).toEqual({ ok: true, alreadyProcessed: false })
      const pass = await getPassState(db as never, guestAuth)
      expect(pass.owned).toBe(true)
    })

    it('同一identityが同じnull-token取引を再度verifyしても(起動時の自動復元の再実行等)サインイン不要・冪等にalreadyProcessed:trueを返す', async () => {
      const db = createAuthFakeD1Database()
      const guestAuth = deviceAuth(db, 'pid-offercode-idempotent')

      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          new Response(
            JSON.stringify({
              signedTransactionInfo: buildFakeJws({
                transactionId: 'txn-offercode-2',
                originalTransactionId: 'txn-offercode-2',
                bundleId: 'com.yugonakai.dopagakigame',
                productId: DOPA_PASS_PRODUCT_ID,
                appAccountToken: null,
                purchaseDate: 1000,
                environment: 'Production',
              }),
            }),
            { status: 200 },
          ),
        ),
      )

      const first = await verifyAndGrantPurchase(db as never, testEnv, guestAuth, 'txn-offercode-2', Date.now())
      expect(first).toEqual({ ok: true, alreadyProcessed: false })

      const second = await verifyAndGrantPurchase(db as never, testEnv, guestAuth, 'txn-offercode-2', Date.now())
      expect(second).toEqual({ ok: true, alreadyProcessed: true })
    })

    it('別のidentityが既に付与済みのnull-token取引を claim しようとした場合は、通常の機種変更救済パス(サインイン必須・救済数上限あり)にそのまま委ねられる', async () => {
      const db = createAuthFakeD1Database()
      const firstGuest = deviceAuth(db, 'pid-offercode-original')

      vi.stubGlobal(
        'fetch',
        vi.fn(async () =>
          new Response(
            JSON.stringify({
              signedTransactionInfo: buildFakeJws({
                transactionId: 'txn-offercode-3',
                originalTransactionId: 'txn-offercode-3',
                bundleId: 'com.yugonakai.dopagakigame',
                productId: DOPA_PASS_PRODUCT_ID,
                appAccountToken: null,
                purchaseDate: 1000,
                environment: 'Production',
              }),
            }),
            { status: 200 },
          ),
        ),
      )

      const first = await verifyAndGrantPurchase(db as never, testEnv, firstGuest, 'txn-offercode-3', Date.now())
      expect(first).toEqual({ ok: true, alreadyProcessed: false })

      // 別デバイスの未サインインゲストが同じtransactionIdを知って呼んだ場合: サインインが必要
      const secondGuest = deviceAuth(db, 'pid-offercode-second-guest')
      const rejectedAsGuest = await verifyAndGrantPurchase(db as never, testEnv, secondGuest, 'txn-offercode-3', Date.now())
      expect(rejectedAsGuest).toEqual({ ok: false, reason: 'sign_in_required' })

      // サインイン済みなら、既存のhandleRestoreOnTokenMismatch(機種変更救済)が成立する
      const secondAccount = accountAuth(db, 'pid-offercode-second-account', 'account-offercode-second')
      const rescued = await verifyAndGrantPurchase(db as never, testEnv, secondAccount, 'txn-offercode-3', Date.now())
      expect(rescued).toEqual({ ok: true, alreadyProcessed: false })
      const rescuedPass = await getPassState(db as never, secondAccount)
      expect(rescuedPass.owned).toBe(true)
    })
  })

  it('Phase 9 item 6: rejects a Sandbox transaction when APPLE_IAP_ALLOW_SANDBOX is not set (production default)', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth(db, 'pid-1')
    const expectedToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(auth))

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-sandbox-reject',
              originalTransactionId: 'txn-sandbox-reject',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: expectedToken,
              purchaseDate: 1000,
              environment: 'Sandbox',
            }),
          }),
          { status: 200 },
        ),
      ),
    )

    // testEnvにはAPPLE_IAP_ALLOW_SANDBOXが無い（本番相当）。
    const result = await verifyAndGrantPurchase(db as never, testEnv, auth, 'txn-sandbox-reject', Date.now())
    expect(result).toEqual({ ok: false, reason: 'sandbox_not_allowed' })
    const pass = await getPassState(db as never, auth)
    expect(pass.owned).toBe(false)
  })

  it('Phase 9 item 6: accepts a Sandbox transaction when APPLE_IAP_ALLOW_SANDBOX=true (Preview/QA)', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth(db, 'pid-1')
    const expectedToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(auth))

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-sandbox-ok',
              originalTransactionId: 'txn-sandbox-ok',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: expectedToken,
              purchaseDate: 1000,
              environment: 'Sandbox',
            }),
          }),
          { status: 200 },
        ),
      ),
    )

    const result = await verifyAndGrantPurchase(db as never, { ...testEnv, APPLE_IAP_ALLOW_SANDBOX: 'true' }, auth, 'txn-sandbox-ok', Date.now())
    expect(result).toEqual({ ok: true, alreadyProcessed: false })
    const pass = await getPassState(db as never, auth)
    expect(pass.owned).toBe(true)
  })

  it('restore-after-device-change: a signed-in user who already verified this transaction under an old device identity can re-verify it under a brand-new signed-in device identity and still get granted (Phase9 item5: restore requires sign-in)', async () => {
    const db = createAuthFakeD1Database()
    const oldDeviceAuth = deviceAuth(db, 'pid-old-device')
    const oldToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(oldDeviceAuth))

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-restore-1',
              originalTransactionId: 'orig-restore-1',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: oldToken,
              purchaseDate: 1000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        ),
      ),
    )

    // 1回目: 元のデバイスで正規に購入・検証済み。
    const original = await verifyAndGrantPurchase(db as never, testEnv, oldDeviceAuth, 'txn-restore-1', Date.now())
    expect(original).toEqual({ ok: true, alreadyProcessed: false })

    // 2回目: 機種変更した新しいデバイス（全く別のplayerId、appAccountTokenは当然不一致）が、
    // StoreKitのrestoreで同じtransactionIdを取得し、同じtransactionIdで検証を試みる——
    // Phase9からは、restore救済はサインイン済みidentityのみが対象になる。
    const newDeviceAuth = accountAuth(db, 'pid-new-device-after-upgrade', 'account-restore-1')
    const restored = await verifyAndGrantPurchase(db as never, testEnv, newDeviceAuth, 'txn-restore-1', Date.now())
    expect(restored).toEqual({ ok: true, alreadyProcessed: false })

    const oldPass = await getPassState(db as never, oldDeviceAuth)
    const newPass = await getPassState(db as never, newDeviceAuth)
    expect(oldPass.owned).toBe(true)
    expect(newPass.owned).toBe(true)

    // 同じ新デバイスからの再送（アプリの再起動時にrestoreを毎回呼ぶ等）は、二重付与にはならない。
    const restoredAgain = await verifyAndGrantPurchase(db as never, testEnv, newDeviceAuth, 'txn-restore-1', Date.now())
    expect(restoredAgain).toEqual({ ok: true, alreadyProcessed: true })
  })

  it('Phase9 item5: a pure unlinked guest cannot use the same restore flow to get PASS, even with a legitimately-verified transactionId (must sign in first)', async () => {
    const db = createAuthFakeD1Database()
    const oldDeviceAuth = deviceAuth(db, 'pid-old-device-guest-block')
    const oldToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(oldDeviceAuth))

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-restore-guest-block',
              originalTransactionId: 'orig-restore-guest-block',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: oldToken,
              purchaseDate: 1000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        ),
      ),
    )

    await verifyAndGrantPurchase(db as never, testEnv, oldDeviceAuth, 'txn-restore-guest-block', Date.now())

    // 誰か(第三者)がこのtransactionIdを知っていたとしても、サインインしていないゲストである限り
    // 絶対にPASSを得られない——「transactionIdを知っているだけ」は購入者である証明にならない。
    const strangerAuth = deviceAuth(db, 'pid-stranger-no-account')
    const result = await verifyAndGrantPurchase(db as never, testEnv, strangerAuth, 'txn-restore-guest-block', Date.now())
    expect(result).toEqual({ ok: false, reason: 'sign_in_required' })
    expect((await getPassState(db as never, strangerAuth)).owned).toBe(false)
  })

  it('restore-after-device-change path does not grant for a transactionId that was never verified by anyone (true impersonation, not restore; signed-in attacker)', async () => {
    const db = createAuthFakeD1Database()
    const attackerAuth = accountAuth(db, 'pid-attacker', 'account-attacker')
    const victimToken = await deriveAppAccountToken('device:pid-real-victim')

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-never-seen-before',
              originalTransactionId: 'orig-never-seen-before',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: victimToken,
              purchaseDate: 1000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        ),
      ),
    )

    // このtransactionIdはこのテストの中で一度もverifyAndGrantPurchaseを通っていない
    // （=本来StoreKitがこのattacker側の端末に絶対に返さないはずの取引を、攻撃者が
    // 何らかの経路で知ってしまった、という想定）。iap_transactionsに記録が無いため、
    // restore救済の対象にならずtoken_mismatchのまま拒否される。
    const result = await verifyAndGrantPurchase(db as never, testEnv, attackerAuth, 'txn-never-seen-before', Date.now())
    expect(result).toEqual({ ok: false, reason: 'token_mismatch' })
    expect((await getPassState(db as never, attackerAuth)).owned).toBe(false)
  })

  it('a refund on the original purchase also revokes the pass from every identity that restored it', async () => {
    const db = createAuthFakeD1Database()
    const oldDeviceAuth = deviceAuth(db, 'pid-old-device-2')
    const oldToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(oldDeviceAuth))

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-restore-refund',
              originalTransactionId: 'orig-restore-refund',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: oldToken,
              purchaseDate: 1000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        ),
      ),
    )

    await verifyAndGrantPurchase(db as never, testEnv, oldDeviceAuth, 'txn-restore-refund', Date.now())
    const newDeviceAuth = accountAuth(db, 'pid-new-device-2', 'account-restore-refund')
    await verifyAndGrantPurchase(db as never, testEnv, newDeviceAuth, 'txn-restore-refund', Date.now())
    expect((await getPassState(db as never, oldDeviceAuth)).owned).toBe(true)
    expect((await getPassState(db as never, newDeviceAuth)).owned).toBe(true)

    await revokePassForOriginalTransaction(db as never, 'orig-restore-refund', Date.now())

    expect((await getPassState(db as never, oldDeviceAuth)).owned).toBe(false)
    expect((await getPassState(db as never, newDeviceAuth)).owned).toBe(false)
  })

  it('rejects a transaction for a different product id', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth(db, 'pid-1')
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
    const auth = deviceAuth(db, 'pid-1')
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
    const auth = deviceAuth(db, 'pid-1')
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

  it('Phase7 (Phase4+6): if the caller deletes their own device while Apple\'s API round-trip is in flight, the grant is rejected instead of resurrecting a deleted identity\'s entitlement row', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth(db, 'pid-deleted-mid-flight')
    const expectedToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(auth))

    // fetchTransactionInfo()のApple App Store Server APIへのネットワーク往復中に、
    // 別のリクエスト（DELETE /api/device）がこのidentityの行を削除し終える、という
    // レースを再現する: fetchのモック自体の中で削除を実行してから応答を返す。
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        await deleteDevice(db as never, auth.playerId)
        return new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-deleted-mid-flight',
              originalTransactionId: 'txn-deleted-mid-flight',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: expectedToken,
              purchaseDate: 1000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        )
      }),
    )

    const result = await verifyAndGrantPurchase(db as never, testEnv, auth, 'txn-deleted-mid-flight', Date.now())
    expect(result).toEqual({ ok: false, reason: 'identity_deleted' })
    // 削除されたはずのplayer_idへ向けて、device_entitlementsの行が復活していないこと。
    expect((await getPassState(db as never, auth)).owned).toBe(false)
  })

  it('Phase7 (Phase4+6): the restore-after-device-change rescue path also rejects a grant if the restoring identity is deleted mid-flight', async () => {
    const db = createAuthFakeD1Database()
    const oldDeviceAuth = deviceAuth(db, 'pid-old-device-3')
    const oldToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(oldDeviceAuth))

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-restore-deleted',
              originalTransactionId: 'orig-restore-deleted',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: oldToken,
              purchaseDate: 1000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        ),
      ),
    )
    // 1回目: 元のデバイスで正規に購入・検証済み（restore救済の対象になる記録を作る）。
    await verifyAndGrantPurchase(db as never, testEnv, oldDeviceAuth, 'txn-restore-deleted', Date.now())

    // 2回目: 機種変更した新しいデバイス(サインイン済み)がrestoreを試みるが、Apple API往復の
    // 最中に当のアカウント自身がDELETE /api/accountで削除される（Phase9からrestore救済は
    // サインイン済みidentity限定のため、ここで消すのはdeviceではなくaccount）。
    const newDeviceAuth = accountAuth(db, 'pid-new-device-3', 'account-restore-deleted')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        await deleteAccount(db as never, newDeviceAuth.accountId!)
        return new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-restore-deleted',
              originalTransactionId: 'orig-restore-deleted',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: oldToken,
              purchaseDate: 1000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        )
      }),
    )

    const restored = await verifyAndGrantPurchase(db as never, testEnv, newDeviceAuth, 'txn-restore-deleted', Date.now())
    expect(restored).toEqual({ ok: false, reason: 'identity_deleted' })
    expect((await getPassState(db as never, newDeviceAuth)).owned).toBe(false)
    // 元のデバイス側の正規の付与自体は無関係に残っている。
    expect((await getPassState(db as never, oldDeviceAuth)).owned).toBe(true)
  })

  /**
   * 独立レビューで発見された問題への対応(item 3): leaked transactionIdによる無制限fan-outの
   * 再現。1つのtransactionIdが一度正規に検証されれば、restore救済パスは「このtransactionId
   * を知っている」ことだけを根拠に、いくら新しいゲストidentityを作ってもDOPA PASSを
   * 付与してしまっていた。MAX_RESTORE_BENEFICIARIES_PER_TRANSACTION（5）を超える
   * 救済先には'restore_limit_reached'で拒否されることを確認する。
   */
  it('restore-after-device-change: caps the number of distinct identities that can be rescued per original transaction (anti leaked-transactionId fan-out)', async () => {
    const db = createAuthFakeD1Database()
    const originalDeviceAuth = deviceAuth(db, 'pid-fanout-original')
    const originalToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(originalDeviceAuth))

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-fanout',
              originalTransactionId: 'orig-fanout',
              bundleId: 'com.yugonakai.dopagakigame',
              productId: DOPA_PASS_PRODUCT_ID,
              appAccountToken: originalToken,
              purchaseDate: 1000,
              environment: 'Production',
            }),
          }),
          { status: 200 },
        ),
      ),
    )
    // 元のデバイスでの正規購入。
    await verifyAndGrantPurchase(db as never, testEnv, originalDeviceAuth, 'txn-fanout', Date.now())

    // leaked transactionIdを知った攻撃者が、5つの異なるサインイン済みidentityでrestoreを試みる
    // ——全て成功する（これ自体は正当な範囲内の救済として許容する。Phase9からは各攻撃者も
    // サインイン済みでなければそもそもここへ到達できない——サインインの事実自体は防げないため、
    // fan-out上限は引き続き必要）。
    for (let i = 0; i < 5; i++) {
      const attackerAuth = accountAuth(db, `pid-fanout-attacker-${i}`, `account-fanout-attacker-${i}`)
      const result = await verifyAndGrantPurchase(db as never, testEnv, attackerAuth, 'txn-fanout', Date.now())
      expect(result).toEqual({ ok: true, alreadyProcessed: false })
    }

    // 6個目のidentityは上限超過で拒否され、DOPA PASSは付与されない。
    const sixthAuth = accountAuth(db, 'pid-fanout-attacker-6th', 'account-fanout-attacker-6th')
    const sixthResult = await verifyAndGrantPurchase(db as never, testEnv, sixthAuth, 'txn-fanout', Date.now())
    expect(sixthResult).toEqual({ ok: false, reason: 'restore_limit_reached' })
    expect((await getPassState(db as never, sixthAuth)).owned).toBe(false)

    // 一方、既に救済済みのidentityが再度restoreを呼ぶ(アプリ再起動時の毎回のrestore等)のは
    // 新規のfan-outではないため、上限に関係なく常に成功する(alreadyProcessed: true)。
    const firstAttackerAuth = accountAuth(db, 'pid-fanout-attacker-0', 'account-fanout-attacker-0')
    const repeatResult = await verifyAndGrantPurchase(db as never, testEnv, firstAttackerAuth, 'txn-fanout', Date.now())
    expect(repeatResult).toEqual({ ok: true, alreadyProcessed: true })
  })
})

describe('revokePassForOriginalTransaction', () => {
  it('revokes the DOPA_PASS entitlement of whoever owned the refunded original transaction', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth(db, 'pid-1')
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

  /**
   * 独立レビューで発見された問題への対応(item 4): 「ゲストとしてApple IAP購入→
   * アカウント連携(promoteDeviceToAccount)→Appleでリファンド」という順序を踏んだ場合、
   * promoteDeviceToAccountがaccount_entitlementsへ直接grantPassするだけで
   * iap_transactionsに何の記録も残さなかったため、revokePassForOriginalTransactionが
   * account側のコピーを見つけられず、device側だけ剥奪されてaccount側のPASSが
   * 永久に残ってしまっていた。promoteDeviceToAccountが`:promoted:`の追跡行を
   * iap_transactionsへ追加するようになったことで、リファンドがaccount側のコピーも
   * 正しく見つけて剥奪できることを確認する。
   */
  it('a refund also revokes the PASS that was copied into a linked account via promoteDeviceToAccount', async () => {
    const db = createAuthFakeD1Database()
    const guestAuth = deviceAuth(db, 'pid-guest-promoted')
    const expectedToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity(guestAuth))

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            signedTransactionInfo: buildFakeJws({
              transactionId: 'txn-promoted-refund',
              originalTransactionId: 'orig-promoted-refund',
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
    // ゲストとして正規に購入。
    await verifyAndGrantPurchase(db as never, testEnv, guestAuth, 'txn-promoted-refund', Date.now())
    expect((await getPassState(db as never, guestAuth)).owned).toBe(true)

    // その後アカウントへ連携し、PASSがaccount側へコピーされる。
    const accountId = 'account-promoted-refund'
    await promoteDeviceToAccount(db as never, guestAuth.playerId, accountId, Date.now())
    const accountAuth = { playerId: guestAuth.playerId, accountId }
    expect((await getPassState(db as never, accountAuth)).owned).toBe(true)

    // Appleで元の購入がリファンドされる。account側のコピーも、device側と同じく
    // 正しく剥奪されなければならない。
    await revokePassForOriginalTransaction(db as never, 'orig-promoted-refund', Date.now())
    expect((await getPassState(db as never, guestAuth)).owned).toBe(false)
    expect((await getPassState(db as never, accountAuth)).owned).toBe(false)
  })

  it('does nothing when no transaction matches the given originalTransactionId', async () => {
    const db = createAuthFakeD1Database()
    await expect(revokePassForOriginalTransaction(db as never, 'unknown-orig-txn', Date.now())).resolves.toBeUndefined()
  })
})
