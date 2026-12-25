import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * [post-QA統合ラウンド P0-2] 実機で「Appleでサインインをタップしても何も起きない」問題の
 * 対応検証。以前はnativeAppleSignIn/nativeGoogleSignInがどんな失敗もnullへ握りつぶして
 * おり、キャンセルと本当の失敗を呼び出し元が一切区別できなかった。この区別
 * （payment/applePaymentAdapter.test.tsのcancelled/error区別と同じ方針）を検証する。
 */

const getPlatformMock = vi.fn(() => 'ios')
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => getPlatformMock() },
}))

const requestSignInNonceMock = vi.fn(async () => null as string | null)
vi.mock('./providerSignIn', () => ({
  requestSignInNonce: () => requestSignInNonceMock(),
}))

const appleSignInMock = vi.fn()
vi.mock('@capawesome/capacitor-apple-sign-in', () => ({
  AppleSignIn: { signIn: (...args: unknown[]) => appleSignInMock(...args) },
  SignInScope: { Email: 'email' },
}))

const googleInitializeMock = vi.fn()
const googleSignInMock = vi.fn()
vi.mock('@capawesome/capacitor-google-sign-in', () => ({
  GoogleSignIn: {
    initialize: (...args: unknown[]) => googleInitializeMock(...args),
    signIn: (...args: unknown[]) => googleSignInMock(...args),
  },
}))

vi.mock('./signInConfig', () => ({
  getGoogleWebClientId: () => 'web-client-id',
}))

describe('nativeSignIn (post-QA統合ラウンド P0-2: キャンセルと本当の失敗の区別)', () => {
  beforeEach(() => {
    getPlatformMock.mockReturnValue('ios')
    requestSignInNonceMock.mockResolvedValue(null)
    appleSignInMock.mockReset()
    googleInitializeMock.mockReset()
    googleSignInMock.mockReset()
  })

  afterEach(() => {
    vi.resetModules()
  })

  it('nativeAppleSignIn: 成功時はidTokenを返す', async () => {
    appleSignInMock.mockResolvedValue({ idToken: 'id-token-1' })
    const { nativeAppleSignIn } = await import('./nativeSignIn')
    const result = await nativeAppleSignIn()
    expect(result).toEqual({ ok: true, idToken: 'id-token-1' })
  })

  it('nativeAppleSignIn: プラグインがSIGN_IN_CANCELEDコード付きで失敗した場合はcancelledを返す', async () => {
    const error = Object.assign(new Error('Sign in was canceled.'), { code: 'SIGN_IN_CANCELED' })
    appleSignInMock.mockRejectedValue(error)
    const { nativeAppleSignIn } = await import('./nativeSignIn')
    const result = await nativeAppleSignIn()
    expect(result).toEqual({ ok: false, reason: 'cancelled' })
  })

  it('nativeAppleSignIn: それ以外の失敗(例: Capability未設定)はerrorを返す', async () => {
    appleSignInMock.mockRejectedValue(new Error('The operation couldn’t be completed.'))
    const { nativeAppleSignIn } = await import('./nativeSignIn')
    const result = await nativeAppleSignIn()
    expect(result).toEqual({ ok: false, reason: 'error' })
  })

  it('nativeGoogleSignIn: 成功時はidTokenを返す', async () => {
    googleSignInMock.mockResolvedValue({ idToken: 'id-token-2' })
    const { nativeGoogleSignIn } = await import('./nativeSignIn')
    const result = await nativeGoogleSignIn()
    expect(result).toEqual({ ok: true, idToken: 'id-token-2' })
    expect(googleInitializeMock).toHaveBeenCalledWith({ clientId: 'web-client-id' })
  })

  it('nativeGoogleSignIn: メッセージにcancelを含む失敗はcancelledを返す', async () => {
    googleSignInMock.mockRejectedValue(new Error('User canceled the sign-in flow'))
    const { nativeGoogleSignIn } = await import('./nativeSignIn')
    const result = await nativeGoogleSignIn()
    expect(result).toEqual({ ok: false, reason: 'cancelled' })
  })

  it('nativeGoogleSignIn: それ以外の失敗はerrorを返す', async () => {
    googleSignInMock.mockRejectedValue(new Error('network unavailable'))
    const { nativeGoogleSignIn } = await import('./nativeSignIn')
    const result = await nativeGoogleSignIn()
    expect(result).toEqual({ ok: false, reason: 'error' })
  })

  it('iOSネイティブでない場合はerrorを返す(Web版には一切影響しない前提の防御的分岐)', async () => {
    getPlatformMock.mockReturnValue('web')
    const { nativeAppleSignIn, nativeGoogleSignIn } = await import('./nativeSignIn')
    expect(await nativeAppleSignIn()).toEqual({ ok: false, reason: 'error' })
    expect(await nativeGoogleSignIn()).toEqual({ ok: false, reason: 'error' })
    expect(appleSignInMock).not.toHaveBeenCalled()
    expect(googleSignInMock).not.toHaveBeenCalled()
  })
})
