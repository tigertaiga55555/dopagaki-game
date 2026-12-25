import { afterEach, describe, expect, it } from 'vitest'
import {
  getAppleWebRedirectUri,
  getAppleWebServiceId,
  getGoogleWebClientId,
  isAppleNativeSignInConfigured,
  isAppleWebSignInConfigured,
  isGoogleNativeSignInConfigured,
  isGoogleWebSignInConfigured,
} from './signInConfig'

/**
 * [Phase9続き] Google/Apple Sign-In実装ラウンド: CEOがまだ本物のクライアントID等を
 * 発行していない間、これらのgetter/is*Configured()は常にnot_configured扱いになり、
 * サインインボタン自体を出さないことで既存のゲストプレイ体験を一切変えない
 * ——その「未設定=安全側」の挙動を直接検証する。
 */
const ENV_KEYS = ['VITE_GOOGLE_WEB_CLIENT_ID', 'VITE_APPLE_WEB_SERVICE_ID', 'VITE_APPLE_WEB_REDIRECT_URI'] as const

function setEnv(key: (typeof ENV_KEYS)[number], value: string): void {
  (import.meta.env as Record<string, string | undefined>)[key] = value
}

function clearEnv(): void {
  for (const key of ENV_KEYS) delete (import.meta.env as Record<string, string | undefined>)[key]
}

describe('signInConfig (未設定時は常にnot_configured扱い)', () => {
  afterEach(() => {
    clearEnv()
  })

  it('全て未設定: 全てのgetterがundefined、is*Configured()は全てfalse（Apple nativeを除く）', () => {
    clearEnv()
    expect(getGoogleWebClientId()).toBeUndefined()
    expect(getAppleWebServiceId()).toBeUndefined()
    expect(getAppleWebRedirectUri()).toBeUndefined()
    expect(isGoogleWebSignInConfigured()).toBe(false)
    expect(isGoogleNativeSignInConfigured()).toBe(false)
    expect(isAppleWebSignInConfigured()).toBe(false)
  })

  it('[post-QA統合ラウンド P0-3] Google native: initialize()はWebクライアントIDを使うため、VITE_GOOGLE_WEB_CLIENT_IDだけでisGoogleNativeSignInConfigured()がtrueになる', () => {
    setEnv('VITE_GOOGLE_WEB_CLIENT_ID', 'abc123.apps.googleusercontent.com')
    expect(isGoogleNativeSignInConfigured()).toBe(true)
  })

  it('Apple nativeはBundle ID自体がaudienceのため、追加設定が無くても常にtrue', () => {
    expect(isAppleNativeSignInConfigured()).toBe(true)
  })

  it('空文字・空白のみは未設定として扱う', () => {
    setEnv('VITE_GOOGLE_WEB_CLIENT_ID', '   ')
    expect(getGoogleWebClientId()).toBeUndefined()
    expect(isGoogleWebSignInConfigured()).toBe(false)
  })

  it('Google Web: クライアントIDが設定されるとisConfigured()がtrueになり、前後空白はtrimされる', () => {
    setEnv('VITE_GOOGLE_WEB_CLIENT_ID', '  abc123.apps.googleusercontent.com  ')
    expect(getGoogleWebClientId()).toBe('abc123.apps.googleusercontent.com')
    expect(isGoogleWebSignInConfigured()).toBe(true)
  })

  it('Apple Web: Service IDとredirectURIの両方が揃うまでisConfigured()はfalse', () => {
    setEnv('VITE_APPLE_WEB_SERVICE_ID', 'com.example.service')
    expect(isAppleWebSignInConfigured()).toBe(false)

    setEnv('VITE_APPLE_WEB_REDIRECT_URI', 'https://example.com/apple-redirect')
    expect(isAppleWebSignInConfigured()).toBe(true)
  })
})
