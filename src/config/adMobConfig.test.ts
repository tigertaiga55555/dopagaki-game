import { afterEach, describe, expect, it } from 'vitest'
import { getBannerAdUnitId, getInterstitialAdUnitId, getRewardedAdUnitId, isUsingRealAdUnits } from './adMobConfig'

/**
 * [Phase11] CEOが本番の広告ユニットIDを発行していない間、常にGoogle公式のテスト広告
 * ユニットIDへ安全にフォールバックすることを検証する。
 */
const ENV_KEYS = ['VITE_ADMOB_BANNER_AD_UNIT_ID', 'VITE_ADMOB_INTERSTITIAL_AD_UNIT_ID', 'VITE_ADMOB_REWARDED_AD_UNIT_ID'] as const

function setEnv(key: (typeof ENV_KEYS)[number], value: string): void {
  (import.meta.env as Record<string, string | undefined>)[key] = value
}

function clearEnv(): void {
  for (const key of ENV_KEYS) delete (import.meta.env as Record<string, string | undefined>)[key]
}

describe('adMobConfig (未設定時は常にGoogle公式テスト広告ユニットIDへフォールバック)', () => {
  afterEach(() => {
    clearEnv()
  })

  it('全て未設定: 3種ともGoogle公式のテストID(ca-app-pub-3940256099942544/...)を返し、isUsingRealAdUnits()はfalse', () => {
    clearEnv()
    expect(getBannerAdUnitId()).toMatch(/^ca-app-pub-3940256099942544\//)
    expect(getInterstitialAdUnitId()).toMatch(/^ca-app-pub-3940256099942544\//)
    expect(getRewardedAdUnitId()).toMatch(/^ca-app-pub-3940256099942544\//)
    expect(isUsingRealAdUnits()).toBe(false)
  })

  it('3種とも異なるテストIDを返す(同じIDを使い回していない)', () => {
    const ids = new Set([getBannerAdUnitId(), getInterstitialAdUnitId(), getRewardedAdUnitId()])
    expect(ids.size).toBe(3)
  })

  it('本番の広告ユニットIDが設定されていればそちらを使う', () => {
    setEnv('VITE_ADMOB_BANNER_AD_UNIT_ID', 'ca-app-pub-REAL/banner')
    setEnv('VITE_ADMOB_INTERSTITIAL_AD_UNIT_ID', 'ca-app-pub-REAL/interstitial')
    setEnv('VITE_ADMOB_REWARDED_AD_UNIT_ID', 'ca-app-pub-REAL/rewarded')
    expect(getBannerAdUnitId()).toBe('ca-app-pub-REAL/banner')
    expect(getInterstitialAdUnitId()).toBe('ca-app-pub-REAL/interstitial')
    expect(getRewardedAdUnitId()).toBe('ca-app-pub-REAL/rewarded')
    expect(isUsingRealAdUnits()).toBe(true)
  })
})
