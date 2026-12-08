import { afterEach, describe, expect, it, vi } from 'vitest'

const isNativePlatformMock = vi.fn(() => false)
vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => isNativePlatformMock(),
  },
}))

const APP_STORE_URL_ENV_KEY = 'VITE_APP_STORE_URL'

function setAppStoreUrlEnv(value: string): void {
  ;(import.meta.env as Record<string, string | undefined>)[APP_STORE_URL_ENV_KEY] = value
}

function clearAppStoreUrlEnv(): void {
  delete (import.meta.env as Record<string, string | undefined>)[APP_STORE_URL_ENV_KEY]
}

function setUserAgent(ua: string): void {
  Object.defineProperty(globalThis.navigator, 'userAgent', { value: ua, configurable: true })
}

/**
 * [第2回post-QA統合ラウンド P1-9] resolveShareLandingDestination()の分岐を検証する。
 * config/dopaPassConfig.test.tsのVITE_DOPA_PASS_RELEASE_AT_ISOと同じ、
 * importメタ環境変数の直接代入によるテストパターンを踏襲する。
 */
describe('resultShareLanding / resolveShareLandingDestination', () => {
  afterEach(() => {
    clearAppStoreUrlEnv()
    isNativePlatformMock.mockReturnValue(false)
  })

  it('VITE_APP_STORE_URL未設定: iOSであっても常にkind:webを返す(App Store未公開の安全な既定値)', async () => {
    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15')
    const { resolveShareLandingDestination } = await import('./resultShareLanding')
    expect(resolveShareLandingDestination()).toEqual({ kind: 'web' })
  })

  it('VITE_APP_STORE_URL設定済み + iOS: kind:ios-app-or-web-choiceとそのURLを返す', async () => {
    setAppStoreUrlEnv('https://apps.apple.com/jp/app/id0000000000')
    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15')
    const { resolveShareLandingDestination } = await import('./resultShareLanding')
    expect(resolveShareLandingDestination()).toEqual({
      kind: 'ios-app-or-web-choice',
      appStoreUrl: 'https://apps.apple.com/jp/app/id0000000000',
    })
  })

  it('VITE_APP_STORE_URL設定済み + Android: 他ストアフロント/プラットフォームの価格を勝手に案内しないよう、kind:webのまま', async () => {
    setAppStoreUrlEnv('https://apps.apple.com/jp/app/id0000000000')
    setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36')
    const { resolveShareLandingDestination } = await import('./resultShareLanding')
    expect(resolveShareLandingDestination()).toEqual({ kind: 'web' })
  })

  it('VITE_APP_STORE_URL設定済み + PC(デスクトップUA): kind:webのまま', async () => {
    setAppStoreUrlEnv('https://apps.apple.com/jp/app/id0000000000')
    setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36')
    const { resolveShareLandingDestination } = await import('./resultShareLanding')
    expect(resolveShareLandingDestination()).toEqual({ kind: 'web' })
  })

  it('[第2回post-QA統合ラウンド #223横断監査で発見・修正] VITE_APP_STORE_URL設定済み + iOS + ネイティブアプリ内(Universal Linksでの遷移等): 既にアプリの中にいるのでkind:webのまま——「アプリで開きますか？」を二重に聞かない', async () => {
    isNativePlatformMock.mockReturnValue(true)
    setAppStoreUrlEnv('https://apps.apple.com/jp/app/id0000000000')
    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15')
    const { resolveShareLandingDestination } = await import('./resultShareLanding')
    expect(resolveShareLandingDestination()).toEqual({ kind: 'web' })
  })
})
