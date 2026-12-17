import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * 次フェーズ（iOS化ラウンド、作業B-2）: config/apiOrigin.tsのユニットテスト。
 * Capacitor.isNativePlatform()はvi.mockで差し替える（実際のCapacitorブリッジは
 * テスト環境に存在しない——未モック時は常にfalseを返すことを別途確認済み）。
 */
function setLocation(origin: string) {
  ;(globalThis as unknown as { window: { location: { origin: string } } }).window = {
    location: { origin },
  }
}

const isNativePlatformMock = vi.fn(() => false)
vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => isNativePlatformMock(),
  },
}))

describe('config/apiOrigin（iOS化ラウンド: Web/ネイティブでAPI接続先を安全に切り替える）', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    isNativePlatformMock.mockReturnValue(false)
    setLocation('/')
  })

  it('Web（isNativePlatform=false）: window.location.originをそのまま使う（既存挙動を変えない）', async () => {
    isNativePlatformMock.mockReturnValue(false)
    setLocation('https://ver6-dopagaki-game.tiger-taiga-55555.workers.dev')
    const { getApiOrigin } = await import('./apiOrigin')
    expect(getApiOrigin()).toBe('https://ver6-dopagaki-game.tiger-taiga-55555.workers.dev')
  })

  it('ネイティブ（isNativePlatform=true）: VITE_NATIVE_API_ORIGIN未指定ならPreview Workerの既定値を使う', async () => {
    isNativePlatformMock.mockReturnValue(true)
    setLocation('capacitor://localhost')
    const { getApiOrigin } = await import('./apiOrigin')
    expect(getApiOrigin()).toBe('https://ver6-dopagaki-game.tiger-taiga-55555.workers.dev')
  })

  it('ネイティブ: VITE_NATIVE_API_ORIGINが指定されていればそちらを使う（本番切り替えを1つの環境変数だけで行える設計）', async () => {
    isNativePlatformMock.mockReturnValue(true)
    vi.stubEnv('VITE_NATIVE_API_ORIGIN', 'https://dopagakigame.com')
    const { getApiOrigin } = await import('./apiOrigin')
    expect(getApiOrigin()).toBe('https://dopagakigame.com')
  })

  it('getWsOrigin: Webではhttp(s)をws(s)へ変換する', async () => {
    isNativePlatformMock.mockReturnValue(false)
    setLocation('https://ver6-dopagaki-game.tiger-taiga-55555.workers.dev')
    const { getWsOrigin } = await import('./apiOrigin')
    expect(getWsOrigin()).toBe('wss://ver6-dopagaki-game.tiger-taiga-55555.workers.dev')
  })

  it('getWsOrigin: ネイティブでも同じく固定オリジンをws(s)へ変換する', async () => {
    isNativePlatformMock.mockReturnValue(true)
    setLocation('capacitor://localhost')
    const { getWsOrigin } = await import('./apiOrigin')
    expect(getWsOrigin()).toBe('wss://ver6-dopagaki-game.tiger-taiga-55555.workers.dev')
  })
})
