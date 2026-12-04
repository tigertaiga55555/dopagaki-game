import { Capacitor } from '@capacitor/core'
import { authFetch } from '../auth/deviceAuthClient'
import { getApiOrigin } from '../config/apiOrigin'
import { getBannerAdUnitId, getInterstitialAdUnitId, getRewardedAdUnitId, getTestDeviceIds } from '../config/adMobConfig'
import { grantRewardedHeart } from '../utils/heartRepository'
import { recordRewardedAdViewedWithoutGrant } from '../utils/rewardedAdStorage'
import { addPendingAdRewardSession, getPendingAdRewardSessionIds, removePendingAdRewardSession } from './pendingAdRewardSessions'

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

/**
 * [第2回post-QA統合ラウンド P0-5] 実機で「リワード広告が+1ではなく満タン回復してしまう」
 * と報告されたバグの根本原因:
 *
 * このアプリのHeartは2つの独立したカウンタを持つ——(1) utils/heartRepository.ts の
 * ローカルカウンタ（DOPA RUSH/ENDLESSのゲームプレイ消費はこちらだけを減らす。
 * consumeHeart()はサーバーへ一切報告しない、純粋にローカルな実装）と、(2)
 * worker/entitlementsRepository.ts のサーバー側カウンタ（IAP・広告SSV・シェア報酬の
 * 付与だけがここを増やし、ゲームプレイ消費では一切減らない。自然回復も独立して進む）。
 * 以前のpollServerHeartStateAfterReward()は、広告視聴後に単に/api/me/stateが
 * 返した「サーバーの絶対値」でローカルカウンタを丸ごと上書き(applyServerHeartState)
 * していた——サーバー側カウンタはゲームプレイ消費を一切知らないため、プレイで
 * ローカルが減っている間にサーバー側は自然回復で満タン近くまで戻っていることが
 * ありうる。その状態で広告を1回見ると、ローカルの表示が(+1ではなく)サーバーの
 * 満タン近い絶対値へ一気に上書きされ、「1回見たら満タン回復した」ように見える。
 *
 * もう1つ、独立した不正確さもあった: 旧実装の「synced」判定は「/api/me/stateに
 * 到達できたか」だけを見ており、実際にSSV経由の付与がその時点までに処理済みかを
 * 確認していなかった——Google側のSSV到着には数秒以上かかることもあるため、
 * まだ付与されていない状態でも「成功」として扱ってしまう可能性があった。
 *
 * 修正方針: 広告視聴前にサーバー側カウンタの値を記録し、視聴後のポーリングでは
 * 「その値より実際に増えたか」だけを成功の条件にする(最小限の実証ベースの確認)。
 * 確認できたら、ローカルカウンタには(サーバーの絶対値で上書きするのではなく)
 * grantRewardedHeart()と同じ「+1だけ」を適用する——ゲームプレイ消費で既に減っている
 * ローカルの値を正しく基準にする。
 */
async function fetchServerHeartCount(): Promise<number | null> {
  try {
    const res = await authFetch(`${getApiOrigin()}/api/me/state`)
    if (!res.ok) return null
    const body = (await res.json()) as { ok: boolean; heart?: { count: number } }
    return body.ok && body.heart ? body.heart.count : null
  } catch {
    return null
  }
}

/** 広告視聴前のサーバー側Heart数(beforeCount)より実際に増えるまで、短い間隔で数回だけ再確認する。 */
async function pollForConfirmedHeartGrant(beforeCount: number): Promise<boolean> {
  const delaysMs = [1500, 2000, 2500]
  for (const delayMs of delaysMs) {
    await new Promise((resolve) => setTimeout(resolve, delayMs))
    const count = await fetchServerHeartCount()
    if (count !== null && count > beforeCount) return true
  }
  return false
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

  // [第2回post-QA統合ラウンド P0-5] 「サーバー側カウンタが実際に増えたか」で判定するため、
  // 広告視聴前のベースラインを先に確定させる。reward-sessionの作成が成功した直後なので
  // 通常ここは失敗しないが、取れない場合は実際に増えたかを判定できないため安全側でfalseを返す
  // (ユーザーは「動画を見て+1」をもう一度試せるだけで、ここで誤ってHeartを付与することはない)。
  const beforeCount = await fetchServerHeartCount()
  if (beforeCount === null) return { ok: false }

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
    const granted = await pollForConfirmedHeartGrant(beforeCount)
    // サーバー側で実際に新規付与が確認できた場合だけ、ローカルの表示カウンタへ+1を適用する
    // (サーバーの絶対値で上書きするのではない——ゲームプレイ消費で既に減っているローカルの
    // 値を正しく基準にするため。grantRewardedHeart()はWeb/QAのモック広告経路と全く同じ
    // 「+1だけ、5の自然回復上限を超えて持てる」関数を再利用する)。
    if (granted) {
      grantRewardedHeart()
    } else {
      // [最終ビルド準備ラウンド] 約6秒のポーリングで確認できなかっただけで、SSV自体が
      // 届かなかったとは限らない——到着が遅れただけの正当な報酬を、ユーザーに再視聴を
      // 要求せず後から安全に反映するため、session_idを端末内に残す
      // （reconcilePendingAdRewardSessions参照）。
      addPendingAdRewardSession(sessionId)
    }
    return { ok: granted }
  } catch {
    return { ok: false }
  }
}

/**
 * [最終ビルド準備ラウンド] CEO実機確認（HEART5個のまま広告視聴後も変化なし・本日視聴可能
 * 回数も減らない）を受けての対応。showRewardedAdForHeart()の約6秒ポーリングで確認できな
 * かったsession_idを後から安全に（重複なく）尋ね直す——GET /api/ads/reward-session-status
 * （admobSsv.ts getRewardSessionStatus）が返すのは、既にprocessSsvCallbackで確定済みの
 * 結果を読むだけで、ここからgrantHeartを呼び直すことは一切ない。
 *
 * 'granted'になっていたら、ここで初めてローカルへ+1を適用する（絶対値での上書きは
 * 一切行わない、showRewardedAdForHeart()と同じ+1だけの方式）。本日の視聴可能回数も、
 * この遅延確認が成功した時点でようやく1消費する——6秒以内に確認できた場合と同じ
 * タイミング（「確認できた瞬間に両方を進める」という既存の契約を維持する）。
 * 'not_found'（期限切れ・他端末での処理済み等）は保存対象から外して終える。
 * 'pending'（まだ本当に届いていない）はそのまま保持し、次回の呼び出しで再確認する
 * （pendingAdRewardSessions.ts側が48時間を超えたエントリを自動的に諦める）。
 *
 * 呼び出し元（App.tsx起動時・HeartDetailModalマウント時）は結果を待たずに呼べる
 * ——失敗しても画面に何も表示しない、完全にバックグラウンドの静かな処理。
 */
export async function reconcilePendingAdRewardSessions(): Promise<void> {
  if (!isIosNative()) return
  const sessionIds = getPendingAdRewardSessionIds()
  for (const sessionId of sessionIds) {
    try {
      const res = await authFetch(`${getApiOrigin()}/api/ads/reward-session-status?sessionId=${encodeURIComponent(sessionId)}`)
      if (!res.ok) continue
      const body = (await res.json()) as { ok: boolean; status?: 'pending' | 'granted' | 'not_found' }
      if (!body.ok || !body.status) continue

      if (body.status === 'granted') {
        grantRewardedHeart()
        recordRewardedAdViewedWithoutGrant()
        removePendingAdRewardSession(sessionId)
      } else if (body.status === 'not_found') {
        removePendingAdRewardSession(sessionId)
      }
      // 'pending'はそのまま保持し、次回の呼び出しで再確認する。
    } catch {
      // 1件の通信失敗で他のsession_idの確認を止めない。このエントリは次回また試す。
    }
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

/**
 * [第2回post-QA統合ラウンド P0-3] App.tsxの画面遷移useEffectが`void showBannerAd()`/
 * `void hideBannerAd()`を並行に(待たずに)呼び続けていたため、以下の実機再現可能な
 * レースが起きていた:
 *   1. PROFILE表示 → showBannerAd()開始(UMP同意確認→プラグインimport→load→showの
 *      非同期チェーンは数百ms〜数秒かかる)。
 *   2. その完了を待たずにDOPA PASS購入画面へ遷移 → hideBannerAd()が呼ばれるが、
 *      この時点ではまだ`activeBanner`がnull(1.のshowがまだbanner.show()に到達していない)
 *      ため、`if (!activeBanner) return`で即座に何もせず終わる。
 *   3. その後1.のshowBannerAd()が完了し、`activeBanner`がセットされてバナーが実際に
 *      画面上に表示される——しかし現在の画面はもうPASS購入画面であり、これ以降
 *      誰もhideを呼ばない(2.のhideはもう終わっている)ため、バナーが居残り続ける。
 * これが「result/challengeResult/passPaywall等、AD_SAFE_SCREENSに含まれない画面にも
 * バナーが出る」というCEO実機報告の残留(レース)系の原因。
 *
 * 修正方針: 「現在望まれている表示状態」を単一のモジュール変数(desiredBannerVisible)で
 * 管理し、実際のshow/hideのネイティブ呼び出しは直列キュー(bannerReconcileQueue)でしか
 * 実行しない。キューの各ステップは実行時点の最新のdesiredBannerVisibleを見るため、
 * 「show実行中に非表示が新たに望まれた」場合でも、そのshowが完了した直後に収束先の
 * 状態を再確認して必要ならすぐ隠す(上記2.のように古い呼び出しが無力化されたまま
 * 放置されることがない)。show/hide自体を中断する手段がネイティブ側に無いため、
 * 「完了を待ってから収束を再確認する」方式で安全側に倒す。
 */
let desiredBannerVisible = false
let bannerReconcileQueue: Promise<void> = Promise.resolve()

function isBannerCurrentlyVisible(): boolean {
  return activeBanner !== null
}

export function setBannerVisible(visible: boolean): void {
  desiredBannerVisible = visible
  bannerReconcileQueue = bannerReconcileQueue.then(async () => {
    if (desiredBannerVisible === isBannerCurrentlyVisible()) return
    if (desiredBannerVisible) {
      await showBannerAd()
      // showBannerAd()の非同期チェーン中に非表示へ切り替わっていた場合はここで即座に収束させる。
      if (!desiredBannerVisible && isBannerCurrentlyVisible()) await hideBannerAd()
    } else {
      await hideBannerAd()
    }
  })
}
