import { Capacitor } from '@capacitor/core'
import { authFetch } from '../auth/deviceAuthClient'
import { getApiOrigin } from '../config/apiOrigin'
import { getBannerAdUnitId, getInterstitialAdUnitId, getRewardedAdUnitId, getTestDeviceIds } from '../config/adMobConfig'
import { applyServerHeartState } from '../utils/heartRepository'

/**
 * [Phase11] 実AdMob SDK導入ラウンド: @capgo/capacitor-admob（CEO承認済み、Capacitor 9
 * SPM構成）のネイティブ(iOS)専用ラッパー。このプロジェクトのネイティブターゲットは
 * iOSのみ（auth/nativeSignIn.ts・payment/applePaymentAdapter.tsと同じ理由）。
 *
 * サーバー側（worker/admobSsv.ts、Phase5で実装・テスト済み、ここでは一切変更しない）の
 * 既存契約をそのまま使う:
 * - GET /api/ads/reward-session → { sessionId }（広告視聴**開始前**に取得）
 * - リワード広告のServerSideVerification.customDataへこのsessionIdを渡すと、
 *   Google自身がSSVコールバック（/api/ads/ssv-callback）へcustom_data=sessionIdを
 *   付けて届ける——そこでサーバー自身がgrantHeartを呼んで初めてHeart付与が確定する。
 *   クライアント側は視聴完了イベント（ad.reward）を受け取っても絶対に直接Heartを
 *   付与しない（grantRewardedHeart()は本番iOSでは呼ばない）——SSVが実際に届くまでの
 *   数秒を待ってからサーバーの本当の状態を取り込むだけ。
 */
function isIosNative(): boolean {
  return Capacitor.getPlatform() === 'ios'
}

let consentReadyPromise: Promise<boolean> | null = null

/**
 * UMP同意（EEA/UK向けGDPR同意）→ATT（App Tracking Transparency）の順で、広告読み込み前に
 * 一度だけ済ませておく。canRequestAdsがfalseの間は、呼び出し元は一切広告をロードしない
 * ——Googleの既存のUMPガイドラインどおり。セッション内では一度成功した判定をキャッシュする
 * （毎回の広告表示のたびにこの往復をやり直さない）。
 */
async function ensureConsentAndTrackingReady(): Promise<boolean> {
  if (!isIosNative()) return false
  if (!consentReadyPromise) {
    consentReadyPromise = (async () => {
      try {
        const { AdMob, AdmobConsentStatus, TrackingAuthorizationStatus } = await import('@capgo/capacitor-admob')
        await AdMob.start()

        // [Phase12] CEOの実機タップ/インプレッションがGoogleに無効トラフィックとして
        // 誤検知されないための対策。testDeviceIdsが空(CEOがまだ値を提供していない、または
        // Google公式テスト広告ユニットIDを使い続ける選択をした場合)の間は、configRequest自体が
        // 常に無害な呼び出しになる——挙動は一切変わらない。
        await AdMob.configRequest({ testDeviceIds: getTestDeviceIds() })

        let consentInfo = await AdMob.requestConsentInfo()
        if (consentInfo.isConsentFormAvailable && consentInfo.status === AdmobConsentStatus.REQUIRED) {
          consentInfo = await AdMob.showConsentForm()
        }
        if (!consentInfo.canRequestAds) return false

        const tracking = await AdMob.trackingAuthorizationStatus()
        if (tracking.status === TrackingAuthorizationStatus.notDetermined) {
          await AdMob.requestTrackingAuthorization()
        }
        return true
      } catch {
        return false
      }
    })()
  }
  return consentReadyPromise
}

/** 設定画面等から後で呼べるように、プライバシーオプションの再表示だけは独立した関数として公開する。 */
export async function showAdPrivacyOptionsIfRequired(): Promise<void> {
  if (!isIosNative()) return
  try {
    const { AdMob, PrivacyOptionsRequirementStatus } = await import('@capgo/capacitor-admob')
    const consentInfo = await AdMob.requestConsentInfo()
    if (consentInfo.privacyOptionsRequirementStatus === PrivacyOptionsRequirementStatus.REQUIRED) {
      await AdMob.showPrivacyOptionsForm()
    }
  } catch {
    // 致命的ではない。
  }
}

async function createAdRewardSession(): Promise<string | null> {
  try {
    const res = await authFetch(`${getApiOrigin()}/api/ads/reward-session`)
    if (!res.ok) return null
    const body = (await res.json()) as { ok: boolean; sessionId?: string }
    return body.ok && body.sessionId ? body.sessionId : null
  } catch {
    return null
  }
}

/** SSVがサーバー側のgrantHeartを完了するまでに数秒かかることがあるため、短い間隔で数回だけ再取得する。 */
async function pollServerHeartStateAfterReward(): Promise<boolean> {
  const delaysMs = [1500, 2000, 2500]
  let syncedOnce = false
  for (const delayMs of delaysMs) {
    await new Promise((resolve) => setTimeout(resolve, delayMs))
    try {
      const res = await authFetch(`${getApiOrigin()}/api/me/state`)
      if (!res.ok) continue
      const body = (await res.json()) as { ok: boolean; heart?: { count: number; lastUpdateAt: number } }
      if (body.ok && body.heart) {
        applyServerHeartState(body.heart)
        syncedOnce = true
      }
    } catch {
      // 次のリトライへ。
    }
  }
  return syncedOnce
}

/** 強制インタースティシャル。表示できない場合もゲーム進行は止めない(呼び出し元は結果を待たず進めてよい)。 */
export async function showInterstitialAd(): Promise<void> {
  const canRequestAds = await ensureConsentAndTrackingReady()
  if (!canRequestAds) return
  try {
    const { AdMob, AdMobPlusEvents, InterstitialAd } = await import('@capgo/capacitor-admob')
    const ad = new InterstitialAd({ adUnitId: getInterstitialAdUnitId() })
    await ad.load()

    const dismissed = new Promise<void>((resolve) => {
      const handlePromise = AdMob.addListener(AdMobPlusEvents.InterstitialDismiss, (payload: { adId: number }) => {
        if (payload.adId !== ad.id) return
        resolve()
        void handlePromise.then((handle) => handle.remove())
      })
    })

    await ad.show()
    await dismissed
  } catch {
    // 読み込み/表示に失敗しても、呼び出し元の遷移を止めない。
  }
}

/**
 * リワード広告。戻り値はHeartが実際に(サーバー権威で)付与されたと確認できたかどうか
 * ——呼び出し元はtrueの場合だけ「+1 Heart」のUI演出を出す。
 */
export async function showRewardedAdForHeart(): Promise<{ ok: boolean }> {
  const canRequestAds = await ensureConsentAndTrackingReady()
  if (!canRequestAds) return { ok: false }

  const sessionId = await createAdRewardSession()
  if (!sessionId) return { ok: false }

  try {
    const { AdMob, AdMobPlusEvents, RewardedAd } = await import('@capgo/capacitor-admob')
    const ad = new RewardedAd({ adUnitId: getRewardedAdUnitId(), serverSideVerification: { customData: sessionId } })
    await ad.load()

    let rewardEarned = false
    const rewardHandlePromise = AdMob.addListener(AdMobPlusEvents.RewardedReward, (payload: { adId: number }) => {
      if (payload.adId === ad.id) rewardEarned = true
    })
    const dismissed = new Promise<void>((resolve) => {
      const dismissHandlePromise = AdMob.addListener(AdMobPlusEvents.RewardedDismiss, (payload: { adId: number }) => {
        if (payload.adId !== ad.id) return
        resolve()
        void dismissHandlePromise.then((handle) => handle.remove())
      })
    })

    await ad.show()
    await dismissed
    void rewardHandlePromise.then((handle) => handle.remove())

    if (!rewardEarned) return { ok: false }
    const synced = await pollServerHeartStateAfterReward()
    return { ok: synced }
  } catch {
    return { ok: false }
  }
}

let activeBanner: { hide: () => Promise<void> } | null = null

/** 画面下部の常設バナー。AD_FREE所有者には絶対に呼ばない(呼び出し元の責務)。 */
export async function showBannerAd(): Promise<void> {
  const canRequestAds = await ensureConsentAndTrackingReady()
  if (!canRequestAds) return
  try {
    const { BannerAd } = await import('@capgo/capacitor-admob')
    const banner = new BannerAd({ adUnitId: getBannerAdUnitId(), position: 'bottom' })
    await banner.load()
    await banner.show()
    activeBanner = banner
  } catch {
    // 表示できなくても致命的ではない。
  }
}

export async function hideBannerAd(): Promise<void> {
  if (!activeBanner) return
  try {
    await activeBanner.hide()
  } catch {
    // 致命的ではない。
  } finally {
    activeBanner = null
  }
}
