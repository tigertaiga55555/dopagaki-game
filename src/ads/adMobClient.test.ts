import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * [Phase11] 実AdMob SDK導入ラウンド: ads/adMobClient.tsのクライアント側オーケストレーション
 * を検証する。worker/admobSsv.ts（サーバー側の実際の検証・Heart付与ロジック）は
 * 変更していないため、ここではそのエンドポイント群をfetchモックで模擬するだけで十分。
 * @capgo/capacitor-admobもvi.mockで差し替える。
 */

const getPlatformMock = vi.fn(() => 'web')
vi.mock('@capacitor/core', () => ({
  Capacitor: {
    getPlatform: () => getPlatformMock(),
    isNativePlatform: () => getPlatformMock() !== 'web',
  },
}))

const startMock = vi.fn(async () => {})
const configRequestMock = vi.fn(async (_requestConfig: { testDeviceIds?: string[] }) => {})
const requestConsentInfoMock = vi.fn()
const showConsentFormMock = vi.fn()
const trackingAuthorizationStatusMock = vi.fn(async () => ({ status: 0 }))
const requestTrackingAuthorizationMock = vi.fn(async () => ({ status: 3 }))
const registeredCallbacks = new Map<string, (payload: { adId: number }) => void>()
const addListenerMock = vi.fn((eventName: string, callback: (payload: { adId: number }) => void) => {
  registeredCallbacks.set(eventName, callback)
  return Promise.resolve({ remove: vi.fn() })
})

let onInterstitialShow: (adId: number) => void = (adId) => registeredCallbacks.get('interstitial.dismiss')?.({ adId })
let onRewardedShow: (adId: number) => void = (adId) => {
  registeredCallbacks.get('rewarded.reward')?.({ adId })
  registeredCallbacks.get('rewarded.dismiss')?.({ adId })
}

let nextAdId = 1
const constructedAdOpts = new Map<number, { serverSideVerification?: { customData?: string } }>()
class FakeMobileAd {
  readonly id: number
  readonly opts: { serverSideVerification?: { customData?: string } }
  constructor(opts: { serverSideVerification?: { customData?: string } }) {
    this.opts = opts
    this.id = nextAdId++
    constructedAdOpts.set(this.id, opts)
  }
}
class FakeBannerAd extends FakeMobileAd {
  async load() {}
  async show() {}
  async hide() {}
}
class FakeInterstitialAd extends FakeMobileAd {
  async load() {}
  async show() {
    onInterstitialShow(this.id)
  }
}
class FakeRewardedAd extends FakeMobileAd {
  async load() {}
  async show() {
    onRewardedShow(this.id)
  }
}

vi.mock('@capgo/capacitor-admob', () => ({
  AdMob: {
    start: () => startMock(),
    configRequest: (requestConfig: { testDeviceIds?: string[] }) => configRequestMock(requestConfig),
    requestConsentInfo: () => requestConsentInfoMock(),
    showConsentForm: () => showConsentFormMock(),
    trackingAuthorizationStatus: () => trackingAuthorizationStatusMock(),
    requestTrackingAuthorization: () => requestTrackingAuthorizationMock(),
    addListener: (...args: [string, (payload: { adId: number }) => void]) => addListenerMock(...args),
  },
  AdmobConsentStatus: { NOT_REQUIRED: 'NOT_REQUIRED', OBTAINED: 'OBTAINED', REQUIRED: 'REQUIRED', UNKNOWN: 'UNKNOWN' },
  TrackingAuthorizationStatus: { notDetermined: 0, restricted: 1, denied: 2, authorized: 3 },
  PrivacyOptionsRequirementStatus: { NOT_REQUIRED: 'NOT_REQUIRED', REQUIRED: 'REQUIRED', UNKNOWN: 'UNKNOWN' },
  AdMobPlusEvents: {
    InterstitialDismiss: 'interstitial.dismiss',
    RewardedReward: 'rewarded.reward',
    RewardedDismiss: 'rewarded.dismiss',
  },
  BannerAd: FakeBannerAd,
  InterstitialAd: FakeInterstitialAd,
  RewardedAd: FakeRewardedAd,
}))

function installFakeLocalStorage(): void {
  const store = new Map<string, string>()
  globalThis.localStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value))
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => store.clear(),
    key: (index: number) => [...store.keys()][index] ?? null,
    get length() {
      return store.size
    },
  }
}

function installFakeWindow(): void {
  ;(globalThis as unknown as { window: unknown }).window = { location: { origin: 'https://example.com' } }
}

function jsonResponse(status: number, body: unknown): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as unknown as Response
}

describe('adMobClient (実AdMob SDK: 同意/ATT→広告表示→(リワードのみ)サーバーSSV結果の取り込み)', () => {
  let fetchImpl: (url: string, init?: RequestInit) => Promise<Response>

  beforeEach(() => {
    installFakeLocalStorage()
    installFakeWindow()
    getPlatformMock.mockReturnValue('ios')
    startMock.mockClear()
    configRequestMock.mockClear()
    delete (import.meta.env as Record<string, string | undefined>).VITE_ADMOB_TEST_DEVICE_IDS
    requestConsentInfoMock.mockReset().mockResolvedValue({ status: 'OBTAINED', canRequestAds: true, privacyOptionsRequirementStatus: 'NOT_REQUIRED' })
    showConsentFormMock.mockReset()
    trackingAuthorizationStatusMock.mockReset().mockResolvedValue({ status: 3 })
    requestTrackingAuthorizationMock.mockReset()
    addListenerMock.mockClear()
    registeredCallbacks.clear()
    onInterstitialShow = (adId) => registeredCallbacks.get('interstitial.dismiss')?.({ adId })
    onRewardedShow = (adId) => {
      registeredCallbacks.get('rewarded.reward')?.({ adId })
      registeredCallbacks.get('rewarded.dismiss')?.({ adId })
    }
    fetchImpl = async () => jsonResponse(503, { ok: false, error: 'not_configured' })
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => fetchImpl(url, init))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('Web/非iOSではconsent/広告プラグインに一切触れない', async () => {
    getPlatformMock.mockReturnValue('web')
    const { showInterstitialAd, showRewardedAdForHeart, showBannerAd } = await import('./adMobClient')
    await showInterstitialAd()
    const rewardResult = await showRewardedAdForHeart()
    await showBannerAd()
    expect(rewardResult).toEqual({ ok: false })
    expect(startMock).not.toHaveBeenCalled()
  })

  it('UMP同意が得られない(canRequestAds:false)場合は広告を一切ロード/表示しない', async () => {
    requestConsentInfoMock.mockResolvedValue({ status: 'UNKNOWN', isConsentFormAvailable: false, canRequestAds: false, privacyOptionsRequirementStatus: 'UNKNOWN' })
    const { showInterstitialAd } = await import('./adMobClient')
    await showInterstitialAd()
    expect(showConsentFormMock).not.toHaveBeenCalled()
    expect(addListenerMock).not.toHaveBeenCalled()
  })

  it('同意フォームが必要な場合はshowConsentForm()を呼んでからcanRequestAdsを再評価する', async () => {
    requestConsentInfoMock.mockResolvedValue({ status: 'REQUIRED', isConsentFormAvailable: true, canRequestAds: false, privacyOptionsRequirementStatus: 'REQUIRED' })
    showConsentFormMock.mockResolvedValue({ status: 'OBTAINED', canRequestAds: true, privacyOptionsRequirementStatus: 'NOT_REQUIRED' })
    const { showInterstitialAd } = await import('./adMobClient')
    await showInterstitialAd()
    expect(showConsentFormMock).toHaveBeenCalled()
    expect(addListenerMock).toHaveBeenCalled()
  })

  it('ATT未決定(notDetermined)の場合はrequestTrackingAuthorization()を呼ぶ', async () => {
    trackingAuthorizationStatusMock.mockResolvedValue({ status: 0 })
    const { showInterstitialAd } = await import('./adMobClient')
    await showInterstitialAd()
    expect(requestTrackingAuthorizationMock).toHaveBeenCalled()
  })

  it('showInterstitialAd: 読み込み→表示→dismissイベントまで待つ', async () => {
    const { showInterstitialAd } = await import('./adMobClient')
    await showInterstitialAd()
    expect(addListenerMock).toHaveBeenCalledWith('interstitial.dismiss', expect.any(Function))
  })

  it('[Phase12] VITE_ADMOB_TEST_DEVICE_IDS未設定時: configRequestへ空配列を渡す(無害・挙動は変わらない)', async () => {
    const { showInterstitialAd } = await import('./adMobClient')
    await showInterstitialAd()
    expect(configRequestMock).toHaveBeenCalledWith({ testDeviceIds: [] })
  })

  it('[Phase12] VITE_ADMOB_TEST_DEVICE_IDSが設定されている場合: カンマ区切りで配列へ分解してconfigRequestへ渡す', async () => {
    ;(import.meta.env as Record<string, string | undefined>).VITE_ADMOB_TEST_DEVICE_IDS = 'device-aaa, device-bbb,device-ccc'
    const { showInterstitialAd } = await import('./adMobClient')
    await showInterstitialAd()
    expect(configRequestMock).toHaveBeenCalledWith({ testDeviceIds: ['device-aaa', 'device-bbb', 'device-ccc'] })
  })

  it('showRewardedAdForHeart: セッション取得に失敗した場合は広告を一切ロードせずerrorを返す', async () => {
    fetchImpl = async (url) => {
      if (url.includes('/api/ads/reward-session')) return jsonResponse(401, { ok: false, error: 'unauthorized' })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    const { showRewardedAdForHeart } = await import('./adMobClient')
    const result = await showRewardedAdForHeart()
    expect(result).toEqual({ ok: false })
    expect(addListenerMock).not.toHaveBeenCalled()
  })

  /**
   * [第2回post-QA統合ラウンド P0-5] 旧実装は/api/me/stateの絶対値でローカルHeartを
   * 丸ごと上書きしていた——ゲームプレイ消費を知らないサーバー側カウンタの値で上書きすると、
   * 「+1ではなく満タン回復したように見える」不具合があった。新実装は「視聴前のベースラインより
   * 実際に増えたか」だけをサーバーに確認し、増えていたらローカルへ+1だけを適用する
   * (ads/adMobClient.ts fetchServerHeartCount/pollForConfirmedHeartGrant参照)。
   */
  it('showRewardedAdForHeart: 視聴完了(reward+dismiss)後、サーバー側Heart数が実際に増えたことを確認してからローカルへ+1だけを適用する(サーバーの絶対値では上書きしない)', async () => {
    // pollForConfirmedHeartGrant()は1500/2000/2500msの実待機を挟むため、デフォルトの5000msでは不足する。
    let meStateCallCount = 0
    fetchImpl = async (url) => {
      if (url.includes('/api/ads/reward-session')) return jsonResponse(200, { ok: true, sessionId: 'session-abc' })
      if (url.includes('/api/me/state')) {
        meStateCallCount += 1
        // 1回目(視聴前のベースライン)はまだ4のまま。2回目以降(視聴後のポーリング)で
        // SSVが到着し5へ増えたことを表す。
        const count = meStateCallCount === 1 ? 4 : 5
        return jsonResponse(200, { ok: true, pass: { owned: false, grantedAt: null, isLaunchCampaignPurchaser: false }, heart: { count, lastUpdateAt: 123 } })
      }
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }

    const { showRewardedAdForHeart } = await import('./adMobClient')
    const { localHeartRepository } = await import('../utils/heartRepository')

    const result = await showRewardedAdForHeart()

    const lastAdId = Math.max(...constructedAdOpts.keys())
    expect(constructedAdOpts.get(lastAdId)?.serverSideVerification?.customData).toBe('session-abc')
    expect(result).toEqual({ ok: true })
    // ローカルの初期値(HEART_INITIAL_COUNT=5)に対してちょうど+1(=6)。サーバーが返した
    // 絶対値(4→5)ではないことを確認する——もし旧実装のままなら5になってしまうはずの値。
    expect(localHeartRepository.getHeartCount(123)).toBe(6)
  }, 10000)

  it('showRewardedAdForHeart: サーバー側Heart数が視聴前のベースラインより増えなかった場合はok:falseを返し、ローカルへは何も付与しない——ただし後で安全に尋ね直せるようsession_idを端末内に残す', async () => {
    fetchImpl = async (url) => {
      if (url.includes('/api/ads/reward-session')) return jsonResponse(200, { ok: true, sessionId: 'session-stale' })
      // ベースラインも視聴後のポーリングも、常に同じ4のまま(=6秒以内にSSVが到着しなかった、
      // ただし後で届く可能性は残っているケースを想定)。
      if (url.includes('/api/me/state')) return jsonResponse(200, { ok: true, pass: { owned: false, grantedAt: null, isLaunchCampaignPurchaser: false }, heart: { count: 4, lastUpdateAt: 123 } })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }

    const { showRewardedAdForHeart } = await import('./adMobClient')
    const { localHeartRepository } = await import('../utils/heartRepository')
    const { getPendingAdRewardSessionIds } = await import('./pendingAdRewardSessions')

    const result = await showRewardedAdForHeart()
    expect(result).toEqual({ ok: false })
    expect(localHeartRepository.getHeartCount(123)).toBe(5) // HEART_INITIAL_COUNT、何も変化していない
    expect(getPendingAdRewardSessionIds()).toEqual(['session-stale'])
  }, 10000)

  it('showRewardedAdForHeart: dismissしたがreward(視聴完了)イベントが来なかった場合はok:falseを返し、視聴前のベースライン取得1回だけで以降のポーリングは行わない', async () => {
    const meStateCalls: string[] = []
    fetchImpl = async (url) => {
      if (url.includes('/api/ads/reward-session')) return jsonResponse(200, { ok: true, sessionId: 'session-xyz' })
      if (url.includes('/api/me/state')) {
        meStateCalls.push(url)
        return jsonResponse(200, { ok: true, pass: { owned: false, grantedAt: null, isLaunchCampaignPurchaser: false }, heart: { count: 99, lastUpdateAt: 1 } })
      }
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    onRewardedShow = (adId) => registeredCallbacks.get('rewarded.dismiss')?.({ adId }) // rewardは発火させない(途中キャンセル相当)

    const { showRewardedAdForHeart } = await import('./adMobClient')
    const result = await showRewardedAdForHeart()
    expect(result).toEqual({ ok: false })
    // 視聴前のベースライン取得の1回だけ(reward未発火のため、視聴後のポーリングには進まない)。
    expect(meStateCalls).toHaveLength(1)
  })

  /**
   * [最終ビルド準備ラウンド] CEO実機確認を受けての対応——showRewardedAdForHeart()の約6秒
   * ポーリングで確認できなかった(=上の「サーバー側Heart数が...増えなかった場合」テストの
   * ケース)session_idを、reconcilePendingAdRewardSessions()が後から安全に(重複なく)
   * 尋ね直せることを検証する。
   */
  describe('reconcilePendingAdRewardSessions', () => {
    it('statusがgrantedのsession_idはローカルへ+1を適用し、本日の視聴回数も1消費してから保留リストから外す', async () => {
      const { addPendingAdRewardSession, getPendingAdRewardSessionIds } = await import('./pendingAdRewardSessions')
      addPendingAdRewardSession('session-delayed')
      fetchImpl = async (url) => {
        if (url.includes('/api/ads/reward-session-status')) return jsonResponse(200, { ok: true, status: 'granted' })
        return jsonResponse(503, { ok: false, error: 'not_configured' })
      }

      const { reconcilePendingAdRewardSessions } = await import('./adMobClient')
      const { localHeartRepository } = await import('../utils/heartRepository')
      const { getRewardedAdViewsRemainingToday } = await import('../utils/rewardedAdStorage')

      await reconcilePendingAdRewardSessions()

      expect(localHeartRepository.getHeartCount(123)).toBe(6) // HEART_INITIAL_COUNT(5) + 1
      expect(getRewardedAdViewsRemainingToday()).toBe(2) // 3日次上限から1消費
      expect(getPendingAdRewardSessionIds()).toEqual([])
    })

    it('statusがpendingのままのsession_idは保留リストに残し、次回また尋ね直せるようにする', async () => {
      const { addPendingAdRewardSession, getPendingAdRewardSessionIds } = await import('./pendingAdRewardSessions')
      addPendingAdRewardSession('session-still-pending')
      fetchImpl = async (url) => {
        if (url.includes('/api/ads/reward-session-status')) return jsonResponse(200, { ok: true, status: 'pending' })
        return jsonResponse(503, { ok: false, error: 'not_configured' })
      }

      const { reconcilePendingAdRewardSessions } = await import('./adMobClient')
      const { localHeartRepository } = await import('../utils/heartRepository')

      await reconcilePendingAdRewardSessions()

      expect(localHeartRepository.getHeartCount(123)).toBe(5) // 何も変化していない
      expect(getPendingAdRewardSessionIds()).toEqual(['session-still-pending'])
    })

    it('statusがnot_foundのsession_idは何も付与せず保留リストから外す', async () => {
      const { addPendingAdRewardSession, getPendingAdRewardSessionIds } = await import('./pendingAdRewardSessions')
      addPendingAdRewardSession('session-expired-or-foreign')
      fetchImpl = async (url) => {
        if (url.includes('/api/ads/reward-session-status')) return jsonResponse(200, { ok: true, status: 'not_found' })
        return jsonResponse(503, { ok: false, error: 'not_configured' })
      }

      const { reconcilePendingAdRewardSessions } = await import('./adMobClient')
      const { localHeartRepository } = await import('../utils/heartRepository')

      await reconcilePendingAdRewardSessions()

      expect(localHeartRepository.getHeartCount(123)).toBe(5)
      expect(getPendingAdRewardSessionIds()).toEqual([])
    })

    it('Web/非iOSでは何もしない(問い合わせ自体を行わない)', async () => {
      getPlatformMock.mockReturnValue('web')
      const { addPendingAdRewardSession, getPendingAdRewardSessionIds } = await import('./pendingAdRewardSessions')
      addPendingAdRewardSession('session-web')
      let statusCalled = false
      fetchImpl = async (url) => {
        if (url.includes('/api/ads/reward-session-status')) {
          statusCalled = true
          return jsonResponse(200, { ok: true, status: 'granted' })
        }
        return jsonResponse(503, { ok: false, error: 'not_configured' })
      }

      const { reconcilePendingAdRewardSessions } = await import('./adMobClient')
      await reconcilePendingAdRewardSessions()

      expect(statusCalled).toBe(false)
      expect(getPendingAdRewardSessionIds()).toEqual(['session-web']) // 変更されない
    })

    it('1件の通信失敗で他のsession_idの確認を止めない', async () => {
      const { addPendingAdRewardSession, getPendingAdRewardSessionIds } = await import('./pendingAdRewardSessions')
      addPendingAdRewardSession('session-fails')
      addPendingAdRewardSession('session-succeeds')
      fetchImpl = async (url) => {
        if (url.includes('session-fails')) throw new Error('network down')
        if (url.includes('/api/ads/reward-session-status')) return jsonResponse(200, { ok: true, status: 'granted' })
        return jsonResponse(503, { ok: false, error: 'not_configured' })
      }

      const { reconcilePendingAdRewardSessions } = await import('./adMobClient')
      const { localHeartRepository } = await import('../utils/heartRepository')

      await reconcilePendingAdRewardSessions()

      expect(localHeartRepository.getHeartCount(123)).toBe(6)
      expect(getPendingAdRewardSessionIds()).toEqual(['session-fails']) // 失敗した分だけ次回のために残る
    })
  })
})
