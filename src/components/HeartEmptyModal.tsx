import { Capacitor } from '@capacitor/core'
import { useEffect, useState } from 'react'
import { showRewardedAdForHeart } from '../ads/adMobClient'
import { REWARDED_AD_FOR_HEART_UI_ENABLED } from '../config/adPolicyConfig'
import { formatMmSs } from '../utils/formatTime'
import { localHeartRepository } from '../utils/heartRepository'
import { canWatchRewardedAd, getRewardedAdViewsRemainingToday, recordRewardedAdViewed, recordRewardedAdViewedWithoutGrant } from '../utils/rewardedAdStorage'
import { MockRewardedAd } from './MockRewardedAd'
import { sfx } from '../utils/sound'
import { useT } from '../i18n/LocaleContext'

interface Props {
  /** 次の1回復までの残りミリ秒（既に0以上へ回復していた場合に備え、呼び出し元が開く直前の最新値を渡す）。 */
  initialEtaMs: number
  onClose: () => void
  /** 次フェーズ（DOPA PASS基盤ラウンド）: Heartを消費した本人が無料ユーザーかどうか（PASS所有者はこのモーダル自体に到達しないため、呼び出し元が判定した結果だけを受け取る）。 */
  canUseRewardedAd?: boolean
  /** [post-QA統合ラウンド P2-10] HEARTが尽きて最も購入動機が高いこの画面から、DOPA PASS購入画面への導線。省略可能。 */
  onOpenPassPaywall?: () => void
}

/**
 * 次フェーズ（DOPA HEART本実装、item 12）: Heart 0でDOPA RUSH/ENDLESSを開始しようとした
 * 際に表示するモーダル。「ハートがありません」「次の回復まで XX:XX」の最小表示に加え、
 * 次フェーズ（DOPA PASS基盤ラウンド）で、無料ユーザー向けに「動画を見て+1」ボタン
 * （1日3回まで、utils/rewardedAdStorage.ts）を追加した。
 */
export function HeartEmptyModal({ initialEtaMs, onClose, canUseRewardedAd = true, onOpenPassPaywall }: Props) {
  const t = useT()
  const [etaMs, setEtaMs] = useState(initialEtaMs)
  const [watchingAd, setWatchingAd] = useState(false)
  const [granted, setGranted] = useState(false)

  useEffect(() => {
    const interval = setInterval(() => {
      setEtaMs((prev) => Math.max(0, prev - 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  const canWatch = REWARDED_AD_FOR_HEART_UI_ENABLED && canUseRewardedAd && canWatchRewardedAd() && !granted

  async function handleWatchAd() {
    sfx.uiTap()
    if (Capacitor.getPlatform() === 'ios') {
      setWatchingAd(true)
      const result = await showRewardedAdForHeart()
      setWatchingAd(false)
      if (result.ok) {
        recordRewardedAdViewedWithoutGrant()
        setGranted(true)
        setEtaMs(localHeartRepository.getNextRecoveryEtaMs() ?? 0)
      }
      return
    }
    setWatchingAd(true)
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 px-6">
      <div className="anim-pop w-full max-w-xs rounded-3xl border border-rose-400/30 bg-[#1a0e2e] p-6 text-center shadow-2xl">
        <p className="mb-2 text-3xl" aria-hidden="true">
          💔
        </p>
        <h2 className="mb-1 text-lg font-black text-white">{t.heart.emptyTitle}</h2>
        <p className="mb-5 text-xs font-bold text-white/50">
          {t.heart.emptyNextRegenLabel}
          <br />
          <span className="text-2xl font-black tabular-nums text-rose-300">{formatMmSs(etaMs)}</span>
        </p>
        {granted ? (
          <p className="mb-3 text-sm font-black text-emerald-300">{t.heart.heartGranted}</p>
        ) : canWatch ? (
          <button
            onClick={() => void handleWatchAd()}
            disabled={watchingAd}
            className="mb-3 w-full rounded-2xl bg-amber-500/90 py-3 text-sm font-black text-black active:scale-95 disabled:opacity-60"
          >
            {t.heart.watchAdButton(getRewardedAdViewsRemainingToday())}
          </button>
        ) : null}
        {/* [post-QA統合ラウンド P2-10] HEARTが尽きて最も購入動機が高いこの画面にも、
            DOPA PASS購入への導線を常設する(CEO指示: 購入funnel全体の監査対象)。 */}
        {onOpenPassPaywall && (
          <button
            onClick={() => {
              sfx.uiTap()
              onOpenPassPaywall()
            }}
            className="mb-3 w-full rounded-2xl bg-gradient-to-b from-fuchsia-500 to-purple-600 py-3 text-sm font-black text-white active:scale-95"
          >
            {t.heart.passUpsellButton}
          </button>
        )}
        <button
          onClick={() => {
            sfx.uiTap()
            onClose()
          }}
          className="w-full rounded-2xl bg-white/10 py-3 text-sm font-black text-white active:scale-95"
        >
          {t.heart.closeButton}
        </button>
      </div>
      {watchingAd && Capacitor.getPlatform() !== 'ios' && (
        <MockRewardedAd
          onCancel={() => setWatchingAd(false)}
          onComplete={() => {
            recordRewardedAdViewed()
            setWatchingAd(false)
            setGranted(true)
            setEtaMs(localHeartRepository.getNextRecoveryEtaMs() ?? 0)
          }}
        />
      )}
    </div>
  )
}
