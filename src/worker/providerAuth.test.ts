import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  consumeAuthNonce,
  findOrCreateAccountByProviderIdentity,
  issueAuthNonce,
  linkProviderIdentityToAccount,
  resetJwksCacheForTests,
  verifyAppleIdToken,
  verifyGoogleIdToken,
} from './providerAuth'
import { createAuthFakeD1Database } from './authTestFakeD1'
import { sha256Hex } from './auth'

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

interface TestKeyPair {
  privateKey: CryptoKey
  jwk: { kty: string; n: string; e: string }
}

async function generateTestRsaKeyPair(): Promise<TestKeyPair> {
  const { privateKey, publicKey } = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )
  const jwk = (await crypto.subtle.exportKey('jwk', publicKey)) as { kty: string; n: string; e: string }
  return { privateKey, jwk }
}

async function signRs256Jwt(privateKey: CryptoKey, kid: string, payload: Record<string, unknown>): Promise<string> {
  const header = { alg: 'RS256', kid, typ: 'JWT' }
  const headerB64 = toBase64Url(new TextEncoder().encode(JSON.stringify(header)))
  const payloadB64 = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)))
  const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`)
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, signingInput)
  const sigB64 = toBase64Url(new Uint8Array(signature))
  return `${headerB64}.${payloadB64}.${sigB64}`
}

function stubJwksServer(kid: string, jwk: { kty: string; n: string; e: string }): void {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ keys: [{ kid, kty: jwk.kty, n: jwk.n, e: jwk.e }] }), { status: 200 })))
}

const KID = 'test-key-id'

beforeEach(() => {
  resetJwksCacheForTests()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('verifyGoogleIdToken', () => {
  it('returns not_configured when GOOGLE_CLIENT_IDS is unset', async () => {
    const result = await verifyGoogleIdToken({}, 'anything', Date.now())
    expect(result).toEqual({ ok: false, reason: 'not_configured' })
  })

  it('accepts a validly signed token with a matching iss/aud/exp', async () => {
    const { privateKey, jwk } = await generateTestRsaKeyPair()
    stubJwksServer(KID, jwk)
    const now = Date.now()
    const idToken = await signRs256Jwt(privateKey, KID, {
      iss: 'https://accounts.google.com',
      aud: 'web-client-id',
      sub: 'google-sub-1',
      email: 'user@example.com',
      exp: Math.floor(now / 1000) + 3600,
    })
    const result = await verifyGoogleIdToken({ GOOGLE_CLIENT_IDS: 'web-client-id,ios-client-id' }, idToken, now)
    expect(result).toEqual({ ok: true, identity: { subject: 'google-sub-1', email: 'user@example.com' } })
  })

  it('accepts the bare "accounts.google.com" issuer form too', async () => {
    const { privateKey, jwk } = await generateTestRsaKeyPair()
    stubJwksServer(KID, jwk)
    const now = Date.now()
    const idToken = await signRs256Jwt(privateKey, KID, {
      iss: 'accounts.google.com',
      aud: 'web-client-id',
      sub: 'google-sub-1',
      exp: Math.floor(now / 1000) + 3600,
    })
    const result = await verifyGoogleIdToken({ GOOGLE_CLIENT_IDS: 'web-client-id' }, idToken, now)
    expect(result.ok).toBe(true)
  })

  it('accepts either of the CEO\'s two client IDs (Web and iOS) as aud', async () => {
    const { privateKey, jwk } = await generateTestRsaKeyPair()
    stubJwksServer(KID, jwk)
    const now = Date.now()
    const idToken = await signRs256Jwt(privateKey, KID, {
      iss: 'https://accounts.google.com',
      aud: 'ios-client-id',
      sub: 'google-sub-ios',
      exp: Math.floor(now / 1000) + 3600,
    })
    const result = await verifyGoogleIdToken({ GOOGLE_CLIENT_IDS: 'web-client-id,ios-client-id' }, idToken, now)
    expect(result.ok).toBe(true)
  })

  it('rejects a token whose aud is not one of the configured client IDs', async () => {
    const { privateKey, jwk } = await generateTestRsaKeyPair()
    stubJwksServer(KID, jwk)
    const now = Date.now()
    const idToken = await signRs256Jwt(privateKey, KID, {
      iss: 'https://accounts.google.com',
      aud: 'someone-elses-client-id',
      sub: 'google-sub-1',
      exp: Math.floor(now / 1000) + 3600,
    })
    const result = await verifyGoogleIdToken({ GOOGLE_CLIENT_IDS: 'web-client-id' }, idToken, now)
    expect(result).toEqual({ ok: false, reason: 'wrong_audience' })
  })

  it('rejects a token with the wrong issuer (e.g. an Apple token replayed against the Google verifier)', async () => {
    const { privateKey, jwk } = await generateTestRsaKeyPair()
    stubJwksServer(KID, jwk)
    const now = Date.now()
    const idToken = await signRs256Jwt(privateKey, KID, {
      iss: 'https://appleid.apple.com',
      aud: 'web-client-id',
      sub: 'google-sub-1',
      exp: Math.floor(now / 1000) + 3600,
    })
    const result = await verifyGoogleIdToken({ GOOGLE_CLIENT_IDS: 'web-client-id' }, idToken, now)
    expect(result).toEqual({ ok: false, reason: 'wrong_issuer' })
  })

  it('rejects an expired token', async () => {
    const { privateKey, jwk } = await generateTestRsaKeyPair()
    stubJwksServer(KID, jwk)
    const now = Date.now()
    const idToken = await signRs256Jwt(privateKey, KID, {
      iss: 'https://accounts.google.com',
      aud: 'web-client-id',
      sub: 'google-sub-1',
      exp: Math.floor(now / 1000) - 10,
    })
    const result = await verifyGoogleIdToken({ GOOGLE_CLIENT_IDS: 'web-client-id' }, idToken, now)
    expect(result).toEqual({ ok: false, reason: 'expired' })
  })

  it('rejects a token whose signature was tampered with (payload modified after signing)', async () => {
    const { privateKey, jwk } = await generateTestRsaKeyPair()
    stubJwksServer(KID, jwk)
    const now = Date.now()
    const idToken = await signRs256Jwt(privateKey, KID, {
      iss: 'https://accounts.google.com',
      aud: 'web-client-id',
      sub: 'victim-sub',
      exp: Math.floor(now / 1000) + 3600,
    })
    const [headerB64, , sigB64] = idToken.split('.')
    const forgedPayloadB64 = toBase64Url(
      new TextEncoder().encode(
        JSON.stringify({ iss: 'https://accounts.google.com', aud: 'web-client-id', sub: 'attacker-sub', exp: Math.floor(now / 1000) + 3600 }),
      ),
    )
    const forgedToken = `${headerB64}.${forgedPayloadB64}.${sigB64}`
    const result = await verifyGoogleIdToken({ GOOGLE_CLIENT_IDS: 'web-client-id' }, forgedToken, now)
    expect(result).toEqual({ ok: false, reason: 'invalid_token' })
  })

  it('rejects a token signed by a key not present in the published JWKS', async () => {
    const { jwk } = await generateTestRsaKeyPair()
    const { privateKey: attackerKey } = await generateTestRsaKeyPair()
    stubJwksServer(KID, jwk) // サーバーは正規の鍵だけを公開
    const now = Date.now()
    // 攻撃者は自分だけが持つ別の鍵で署名したトークンを送る。
    const idToken = await signRs256Jwt(attackerKey, KID, {
      iss: 'https://accounts.google.com',
      aud: 'web-client-id',
      sub: 'attacker-sub',
      exp: Math.floor(now / 1000) + 3600,
    })
    const result = await verifyGoogleIdToken({ GOOGLE_CLIENT_IDS: 'web-client-id' }, idToken, now)
    expect(result).toEqual({ ok: false, reason: 'invalid_token' })
  })

  it('rejects a token with an unknown kid (key rotated, not in current JWKS)', async () => {
    const { privateKey, jwk } = await generateTestRsaKeyPair()
    stubJwksServer('a-different-kid', jwk)
    const now = Date.now()
    const idToken = await signRs256Jwt(privateKey, KID, {
      iss: 'https://accounts.google.com',
      aud: 'web-client-id',
      sub: 'google-sub-1',
      exp: Math.floor(now / 1000) + 3600,
    })
    const result = await verifyGoogleIdToken({ GOOGLE_CLIENT_IDS: 'web-client-id' }, idToken, now)
    expect(result).toEqual({ ok: false, reason: 'unknown_key' })
  })

  it('accepts when the raw nonce in the claim matches the expected nonce exactly', async () => {
    const { privateKey, jwk } = await generateTestRsaKeyPair()
    stubJwksServer(KID, jwk)
    const now = Date.now()
    const idToken = await signRs256Jwt(privateKey, KID, {
      iss: 'https://accounts.google.com',
      aud: 'web-client-id',
      sub: 'google-sub-1',
      nonce: 'raw-nonce-value',
      exp: Math.floor(now / 1000) + 3600,
    })
    const result = await verifyGoogleIdToken({ GOOGLE_CLIENT_IDS: 'web-client-id' }, idToken, now, 'raw-nonce-value')
    expect(result.ok).toBe(true)
  })

  it('accepts when the nonce in the claim is the SHA-256 hash of the expected nonce (some native SDKs pre-hash)', async () => {
    const { privateKey, jwk } = await generateTestRsaKeyPair()
    stubJwksServer(KID, jwk)
    const now = Date.now()
    const hashedNonce = await sha256Hex('raw-nonce-value')
    const idToken = await signRs256Jwt(privateKey, KID, {
      iss: 'https://accounts.google.com',
      aud: 'web-client-id',
      sub: 'google-sub-1',
      nonce: hashedNonce,
      exp: Math.floor(now / 1000) + 3600,
    })
    const result = await verifyGoogleIdToken({ GOOGLE_CLIENT_IDS: 'web-client-id' }, idToken, now, 'raw-nonce-value')
    expect(result.ok).toBe(true)
  })

  it('rejects when the nonce does not match the expected value at all (replay from a different flow)', async () => {
    const { privateKey, jwk } = await generateTestRsaKeyPair()
    stubJwksServer(KID, jwk)
    const now = Date.now()
    const idToken = await signRs256Jwt(privateKey, KID, {
      iss: 'https://accounts.google.com',
      aud: 'web-client-id',
      sub: 'google-sub-1',
      nonce: 'some-other-nonce',
      exp: Math.floor(now / 1000) + 3600,
    })
    const result = await verifyGoogleIdToken({ GOOGLE_CLIENT_IDS: 'web-client-id' }, idToken, now, 'raw-nonce-value')
    expect(result).toEqual({ ok: false, reason: 'nonce_mismatch' })
  })
})

describe('verifyAppleIdToken', () => {
  it('returns not_configured when APPLE_AUDIENCES is unset', async () => {
    const result = await verifyAppleIdToken({}, 'anything', Date.now())
    expect(result).toEqual({ ok: false, reason: 'not_configured' })
  })

  it('accepts a validly signed token whose aud is the iOS Bundle ID', async () => {
    const { privateKey, jwk } = await generateTestRsaKeyPair()
    stubJwksServer(KID, jwk)
    const now = Date.now()
    const idToken = await signRs256Jwt(privateKey, KID, {
      iss: 'https://appleid.apple.com',
      aud: 'com.yugonakai.dopagakigame',
      sub: 'apple-sub-1',
      email: 'user@example.com',
      exp: Math.floor(now / 1000) + 3600,
    })
    const result = await verifyAppleIdToken({ APPLE_AUDIENCES: 'com.yugonakai.dopagakigame,com.yugonakai.dopagakigame.signin' }, idToken, now)
    expect(result).toEqual({ ok: true, identity: { subject: 'apple-sub-1', email: 'user@example.com' } })
  })

  it('also accepts aud equal to the separate Web Services ID (coordinator correction: both must be valid)', async () => {
    const { privateKey, jwk } = await generateTestRsaKeyPair()
    stubJwksServer(KID, jwk)
    const now = Date.now()
    const idToken = await signRs256Jwt(privateKey, KID, {
      iss: 'https://appleid.apple.com',
      aud: 'com.yugonakai.dopagakigame.signin',
      sub: 'apple-sub-web',
      exp: Math.floor(now / 1000) + 3600,
    })
    const result = await verifyAppleIdToken({ APPLE_AUDIENCES: 'com.yugonakai.dopagakigame,com.yugonakai.dopagakigame.signin' }, idToken, now)
    expect(result.ok).toBe(true)
  })

  it('rejects a token whose aud matches neither configured audience', async () => {
    const { privateKey, jwk } = await generateTestRsaKeyPair()
    stubJwksServer(KID, jwk)
    const now = Date.now()
    const idToken = await signRs256Jwt(privateKey, KID, {
      iss: 'https://appleid.apple.com',
      aud: 'com.someone.else',
      sub: 'apple-sub-1',
      exp: Math.floor(now / 1000) + 3600,
    })
    const result = await verifyAppleIdToken({ APPLE_AUDIENCES: 'com.yugonakai.dopagakigame' }, idToken, now)
    expect(result).toEqual({ ok: false, reason: 'wrong_audience' })
  })
})

describe('issueAuthNonce / consumeAuthNonce', () => {
  it('a nonce issued for a player can be consumed exactly once', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    const nonce = await issueAuthNonce(db as never, 'pid-1', now)
    expect(typeof nonce).toBe('string')
    const consumed = await consumeAuthNonce(db as never, 'pid-1', now)
    expect(consumed).toBe(nonce)
    const second = await consumeAuthNonce(db as never, 'pid-1', now)
    expect(second).toBeNull()
  })

  it('an expired nonce is treated as absent', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    await issueAuthNonce(db as never, 'pid-1', now)
    const farFuture = now + 60 * 60 * 1000
    const consumed = await consumeAuthNonce(db as never, 'pid-1', farFuture)
    expect(consumed).toBeNull()
  })

  it('issuing a new nonce for the same player invalidates the previous one (single pending nonce per device)', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    const first = await issueAuthNonce(db as never, 'pid-1', now)
    const second = await issueAuthNonce(db as never, 'pid-1', now)
    expect(first).not.toBe(second)
    const consumed = await consumeAuthNonce(db as never, 'pid-1', now)
    expect(consumed).toBe(second)
  })
})

describe('findOrCreateAccountByProviderIdentity', () => {
  it('creates a new account for a never-seen (provider, subject) pair', async () => {
    const db = createAuthFakeD1Database()
    const accountId = await findOrCreateAccountByProviderIdentity(db as never, 'google', 'sub-1', 'user@example.com', Date.now())
    expect(typeof accountId).toBe('string')
    expect(db._hasAccountIdentity('google', 'sub-1')).toBe(true)
  })

  it('returns the same account for a repeat sign-in with the same (provider, subject)', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    const first = await findOrCreateAccountByProviderIdentity(db as never, 'google', 'sub-1', 'user@example.com', now)
    const second = await findOrCreateAccountByProviderIdentity(db as never, 'google', 'sub-1', 'user@example.com', now)
    expect(second).toBe(first)
  })

  /**
   * CEOの明示的な指示「メールアドレスの一致だけで別アカウントを自動統合しないでください」の
   * 直接的な検証: 同じemailでも、providerまたはsubjectが異なれば必ず別のaccountになる。
   */
  it('creates DISTINCT accounts for Google and Apple sign-ins that share the same email (no auto-merge by email)', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    const googleAccountId = await findOrCreateAccountByProviderIdentity(db as never, 'google', 'google-sub', 'shared@example.com', now)
    const appleAccountId = await findOrCreateAccountByProviderIdentity(db as never, 'apple', 'apple-sub', 'shared@example.com', now)
    expect(googleAccountId).not.toBe(appleAccountId)
  })
})

describe('linkProviderIdentityToAccount', () => {
  it('links a new provider identity to an already-signed-in account', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    const accountId = await findOrCreateAccountByProviderIdentity(db as never, 'google', 'sub-1', 'user@example.com', now)
    const result = await linkProviderIdentityToAccount(db as never, accountId, 'apple', 'apple-sub-1', 'user@example.com', now)
    expect(result).toEqual({ ok: true })
    expect(db._getAccountIdentityAccountId('apple', 'apple-sub-1')).toBe(accountId)
  })

  it('is idempotent when the identity is already linked to this same account', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    const accountId = await findOrCreateAccountByProviderIdentity(db as never, 'google', 'sub-1', 'user@example.com', now)
    await linkProviderIdentityToAccount(db as never, accountId, 'apple', 'apple-sub-1', 'user@example.com', now)
    const second = await linkProviderIdentityToAccount(db as never, accountId, 'apple', 'apple-sub-1', 'user@example.com', now)
    expect(second).toEqual({ ok: true })
  })

  it('rejects linking a provider identity that already belongs to a DIFFERENT account (no hijacking another account\'s identity)', async () => {
    const db = createAuthFakeD1Database()
    const now = Date.now()
    const ownerAccountId = await findOrCreateAccountByProviderIdentity(db as never, 'apple', 'apple-sub-victim', 'victim@example.com', now)
    const attackerAccountId = await findOrCreateAccountByProviderIdentity(db as never, 'google', 'attacker-sub', 'attacker@example.com', now)

    const result = await linkProviderIdentityToAccount(db as never, attackerAccountId, 'apple', 'apple-sub-victim', 'victim@example.com', now)
    expect(result).toEqual({ ok: false, reason: 'already_linked_elsewhere' })
    // 被害者のaccountはそのまま。
    expect(db._getAccountIdentityAccountId('apple', 'apple-sub-victim')).toBe(ownerAccountId)
  })
})
