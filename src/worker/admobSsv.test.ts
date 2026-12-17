import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRewardSession, getRewardSessionStatus, processSsvCallback, verifyGoogleSsvSignature } from './admobSsv'
import { createAuthFakeD1Database } from './authTestFakeD1'
import type { AuthContext } from './auth'
import { deleteDevice } from './accountDeletion'

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function toStandardBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

/** derEcdsaSignatureToRaw()のテスト用、逆方向（raw r||s → DER）のエンコーダ。 */
function rawEcdsaSignatureToDer(raw: Uint8Array): Uint8Array {
  const r = raw.slice(0, 32)
  const s = raw.slice(32, 64)

  function encodeInteger(value: Uint8Array): Uint8Array {
    let trimmed = value
    let i = 0
    while (i < trimmed.length - 1 && trimmed[i] === 0x00 && (trimmed[i + 1] & 0x80) === 0) i++
    trimmed = trimmed.slice(i)
    const needsPadding = (trimmed[0] & 0x80) !== 0
    const body = needsPadding ? new Uint8Array([0x00, ...trimmed]) : trimmed
    return new Uint8Array([0x02, body.length, ...body])
  }

  const rDer = encodeInteger(r)
  const sDer = encodeInteger(s)
  const body = new Uint8Array([...rDer, ...sDer])
  return new Uint8Array([0x30, body.length, ...body])
}

interface FakeSignedCallback {
  url: string
  keyId: number
  base64PublicKey: string
}

async function buildSignedCallback(params: Record<string, string>): Promise<FakeSignedCallback> {
  const keyPair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const spki = await crypto.subtle.exportKey('spki', keyPair.publicKey)
  const base64PublicKey = toStandardBase64(new Uint8Array(spki))
  const keyId = 1234

  // AdMobの実際の仕様: パラメータはアルファベット順。signature/key_idはクエリの末尾。
  const sortedKeys = Object.keys(params).sort()
  const signedContent = sortedKeys.map((key) => `${key}=${params[key]}`).join('&')

  const rawSignature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, keyPair.privateKey, new TextEncoder().encode(signedContent))
  const derSignature = rawEcdsaSignatureToDer(new Uint8Array(rawSignature))
  const signatureParam = toBase64Url(derSignature)

  const url = `https://example.com/api/ads/ssv-callback?${signedContent}&signature=${signatureParam}&key_id=${keyId}`
  return { url, keyId, base64PublicKey }
}

function stubKeyServer(entries: { keyId: number; base64: string }[]): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify({ keys: entries.map((e) => ({ keyId: e.keyId, pem: '', base64: e.base64 })) }), { status: 200 })),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('verifyGoogleSsvSignature', () => {
  it('accepts a correctly signed callback whose key_id matches a published key', async () => {
    const { url, keyId, base64PublicKey } = await buildSignedCallback({
      ad_network: '5450213213286189855',
      ad_unit: 'test-unit',
      reward_amount: '1',
      reward_item: 'heart',
      transaction_id: 'txn-ssv-1',
      custom_data: 'session-abc',
    })
    stubKeyServer([{ keyId, base64: base64PublicKey }])
    expect(await verifyGoogleSsvSignature(new URL(url))).toBe(true)
  })

  it('rejects a callback whose signature does not match (tampered reward_amount)', async () => {
    const { url, keyId, base64PublicKey } = await buildSignedCallback({
      ad_network: '5450213213286189855',
      reward_amount: '1',
      transaction_id: 'txn-ssv-2',
      custom_data: 'session-abc',
    })
    stubKeyServer([{ keyId, base64: base64PublicKey }])
    const tamperedUrl = url.replace('reward_amount=1', 'reward_amount=999')
    expect(await verifyGoogleSsvSignature(new URL(tamperedUrl))).toBe(false)
  })

  it('rejects when no key_id in the published key list matches', async () => {
    const { url } = await buildSignedCallback({ reward_amount: '1', transaction_id: 'txn-ssv-3', custom_data: 'session-abc' })
    stubKeyServer([{ keyId: 9999999, base64: 'irrelevant' }])
    expect(await verifyGoogleSsvSignature(new URL(url))).toBe(false)
  })

  it('rejects a callback missing the signature parameter entirely', async () => {
    stubKeyServer([])
    expect(await verifyGoogleSsvSignature(new URL('https://example.com/api/ads/ssv-callback?reward_amount=1'))).toBe(false)
  })
})

/**
 * 本番ではprocessSsvCallbackのgrantHeart直前に追加したidentityStillExistsチェックが、
 * createRewardSession時点で既に存在していたdevice_credentials/accounts行を見る
 * （セッション作成はauthenticateRequest済みのリクエストからしか呼ばれない）。
 * ここでは実際にfake D1へその行を用意しておく。
 */
function deviceAuth(db: ReturnType<typeof createAuthFakeD1Database>, playerId: string): AuthContext {
  db._seedDevice(playerId, 'fake-hash', 1)
  return { playerId, accountId: null }
}

describe('processSsvCallback (end to end)', () => {
  it('grants +1 heart when everything checks out, bound to the session recipient (not the callback body)', async () => {
    const db = createAuthFakeD1Database()
    db._seedDeviceHeart('pid-1', 2, Date.now())
    const sessionId = await createRewardSession(db as never, deviceAuth(db, 'pid-1'), Date.now())

    const { url, keyId, base64PublicKey } = await buildSignedCallback({
      ad_network: '5450213213286189855',
      reward_amount: '1',
      transaction_id: 'txn-grant-1',
      custom_data: sessionId,
    })
    stubKeyServer([{ keyId, base64: base64PublicKey }])

    const result = await processSsvCallback(db as never, new URL(url), Date.now())
    expect(result).toEqual({ ok: true, remaining: 3 })
  })

  it('rejects when the signature is invalid, regardless of a valid session', async () => {
    const db = createAuthFakeD1Database()
    const sessionId = await createRewardSession(db as never, deviceAuth(db, 'pid-1'), Date.now())
    stubKeyServer([{ keyId: 1, base64: 'irrelevant' }])

    const result = await processSsvCallback(db as never, new URL(`https://example.com/api/ads/ssv-callback?custom_data=${sessionId}&signature=bad&key_id=1`), Date.now())
    expect(result).toEqual({ ok: false, reason: 'invalid_signature' })
  })

  it('rejects an unknown session_id even with a validly signed callback (no fallback recipient)', async () => {
    const db = createAuthFakeD1Database()
    const { url, keyId, base64PublicKey } = await buildSignedCallback({ reward_amount: '1', transaction_id: 'txn-unknown', custom_data: 'never-created-session' })
    stubKeyServer([{ keyId, base64: base64PublicKey }])

    const result = await processSsvCallback(db as never, new URL(url), Date.now())
    expect(result).toEqual({ ok: false, reason: 'unknown_session' })
  })

  it('prevents replaying the same transaction_id into a second grant', async () => {
    const db = createAuthFakeD1Database()
    db._seedDeviceHeart('pid-1', 2, Date.now())
    const session1 = await createRewardSession(db as never, deviceAuth(db, 'pid-1'), Date.now())
    const first = await buildSignedCallback({ reward_amount: '1', transaction_id: 'txn-replay', custom_data: session1 })
    stubKeyServer([{ keyId: first.keyId, base64: first.base64PublicKey }])
    const firstResult = await processSsvCallback(db as never, new URL(first.url), Date.now())
    expect(firstResult.ok).toBe(true)

    // 同じtransaction_idで、別のsession（別の受取人）を名乗って再送しても、reward_idの
    // 重複チェックで弾かれる(二重付与にならない)。
    const session2 = await createRewardSession(db as never, deviceAuth(db, 'pid-2'), Date.now())
    const second = await buildSignedCallback({ reward_amount: '1', transaction_id: 'txn-replay', custom_data: session2 })
    stubKeyServer([{ keyId: second.keyId, base64: second.base64PublicKey }])
    const secondResult = await processSsvCallback(db as never, new URL(second.url), Date.now())
    expect(secondResult).toEqual({ ok: false, reason: 'already_granted' })
  })

  it('rejects reusing the same session_id for a second callback', async () => {
    const db = createAuthFakeD1Database()
    db._seedDeviceHeart('pid-1', 2, Date.now())
    const sessionId = await createRewardSession(db as never, deviceAuth(db, 'pid-1'), Date.now())

    const first = await buildSignedCallback({ reward_amount: '1', transaction_id: 'txn-a', custom_data: sessionId })
    stubKeyServer([{ keyId: first.keyId, base64: first.base64PublicKey }])
    expect((await processSsvCallback(db as never, new URL(first.url), Date.now())).ok).toBe(true)

    const second = await buildSignedCallback({ reward_amount: '1', transaction_id: 'txn-b', custom_data: sessionId })
    stubKeyServer([{ keyId: second.keyId, base64: second.base64PublicKey }])
    const secondResult = await processSsvCallback(db as never, new URL(second.url), Date.now())
    expect(secondResult).toEqual({ ok: false, reason: 'session_already_consumed' })
  })

  it('enforces the daily cap (REWARDED_AD_DAILY_CAP = 3) and rejects the 4th grant of the day', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    db._seedDeviceHeart('pid-1', 5, now)

    for (let i = 0; i < 3; i++) {
      const sessionId = await createRewardSession(db as never, deviceAuth(db, 'pid-1'), now)
      const signed = await buildSignedCallback({ reward_amount: '1', transaction_id: `txn-cap-${i}`, custom_data: sessionId })
      stubKeyServer([{ keyId: signed.keyId, base64: signed.base64PublicKey }])
      const result = await processSsvCallback(db as never, new URL(signed.url), now)
      expect(result.ok).toBe(true)
    }

    const fourthSession = await createRewardSession(db as never, deviceAuth(db, 'pid-1'), now)
    const fourth = await buildSignedCallback({ reward_amount: '1', transaction_id: 'txn-cap-3', custom_data: fourthSession })
    stubKeyServer([{ keyId: fourth.keyId, base64: fourth.base64PublicKey }])
    const fourthResult = await processSsvCallback(db as never, new URL(fourth.url), now)
    expect(fourthResult).toEqual({ ok: false, reason: 'daily_cap_reached' })
  })

  it('Phase7 (Phase5+6): if the recipient deletes their own device while verifyGoogleSsvSignature\'s key-server round-trip is in flight, the grant is rejected instead of resurrecting a deleted identity\'s heart row', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth(db, 'pid-deleted-mid-flight')
    db._seedDeviceHeart(auth.playerId, 2, Date.now())
    const sessionId = await createRewardSession(db as never, auth, Date.now())

    const { url, keyId, base64PublicKey } = await buildSignedCallback({
      ad_network: '5450213213286189855',
      reward_amount: '1',
      transaction_id: 'txn-ssv-deleted-mid-flight',
      custom_data: sessionId,
    })

    // verifyGoogleSsvSignature()がGoogleの鍵配布サーバーへネットワーク往復している間に、
    // 別のリクエスト（DELETE /api/device）がこのidentityの行を削除し終える、という
    // レースを再現する: 鍵取得のfetchモック自体の中で削除を実行してから鍵を返す。
    vi.stubGlobal('fetch', vi.fn(async () => {
      await deleteDevice(db as never, auth.playerId)
      return new Response(JSON.stringify({ keys: [{ keyId, pem: '', base64: base64PublicKey }] }), { status: 200 })
    }))

    const result = await processSsvCallback(db as never, new URL(url), Date.now())
    expect(result).toEqual({ ok: false, reason: 'identity_deleted' })
    // 削除されたはずのplayer_idへ向けて、device_heartsの行が復活していないこと。
    expect(db._getDeviceHeart(auth.playerId)).toBeUndefined()
  })
})

describe('getRewardSessionStatus', () => {
  it('returns pending for a session that has not been consumed by an SSV callback yet', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth(db, 'pid-pending')
    const sessionId = await createRewardSession(db as never, auth, Date.now())

    const status = await getRewardSessionStatus(db as never, auth, sessionId)
    expect(status).toBe('pending')
  })

  it('returns granted once processSsvCallback has consumed the session, even long after it was created', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth(db, 'pid-delayed-ssv')
    db._seedDeviceHeart(auth.playerId, 5, Date.now())
    const sessionId = await createRewardSession(db as never, auth, Date.now())

    const { url, keyId, base64PublicKey } = await buildSignedCallback({ reward_amount: '1', transaction_id: 'txn-delayed', custom_data: sessionId })
    stubKeyServer([{ keyId, base64: base64PublicKey }])
    // SSVコールバック自体が、ポーリング終了後の遅延到着を模す（タイマー自体は検証対象ではない
    // ——processSsvCallbackがいつ呼ばれても、その結果がgetRewardSessionStatusへ正しく
    // 反映されることだけを確認する）。
    const callbackResult = await processSsvCallback(db as never, new URL(url), Date.now())
    expect(callbackResult.ok).toBe(true)

    const status = await getRewardSessionStatus(db as never, auth, sessionId)
    expect(status).toBe('granted')
  })

  it('returns not_found for a session_id that was never created', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth(db, 'pid-unknown')
    const status = await getRewardSessionStatus(db as never, auth, 'never-created-session')
    expect(status).toBe('not_found')
  })

  it('returns not_found when asked about another identity\'s session (no cross-user leak)', async () => {
    const db = createAuthFakeD1Database()
    const owner = deviceAuth(db, 'pid-owner')
    const intruder = deviceAuth(db, 'pid-intruder')
    const sessionId = await createRewardSession(db as never, owner, Date.now())

    const status = await getRewardSessionStatus(db as never, intruder, sessionId)
    expect(status).toBe('not_found')
  })
})
