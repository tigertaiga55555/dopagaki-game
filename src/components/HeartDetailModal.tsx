import { Capacitor } from '@capacitor/core'
import { useEffect, useState } from 'react'
import { reconcilePendingAdRewardSessions, showRewardedAdForHeart } from '../ads/adMobClient'
import { REWARDED_AD_FOR_HEART_UI_ENABLED } from '../config/adPolicyConfig'
import { HEART_CAP, HEART_REGEN_MS, localHeartRepository } from '../utils/heartRepository'
import { formatMmSs } from '../utils/formatTime'
import { canWatchRewardedAd, getRewardedAdViewsRemainingToday, recordRewardedAdViewed, recordRewardedAdViewedWithoutGrant } from '../utils/rewardedAdStorage'
import { HeartIcon } from './HeartIcon'
import { MockRewardedAd } from './MockRewardedAd'
import { sfx } from '../utils/sound'
import { useT } from '../i18n/LocaleContext'

interface Props {
  onClose: () => void
  /** 次フェーズ（DOPA PASS基盤ラウンド）: PASS所有者は無制限のため、所持数表示・リワード広告ボタンの両方を隠す。 */
  unlimited?: boolean
  /**
   * [post-QA統合ラウンド P2-10] このHEART詳細モーダルからDOPA PASS購入画面へ遷移する
   * ための導線。unlimited=trueの間は呼び出し元がそもそもこのpropを渡さない想定でも、
   * 念のためunlimitedの分岐内では使わないようにしてある。省略可能
   * （既存の呼び出し元との後方互換のため——渡されなければボタン自体を出さない）。
   */
  onOpenPassPaywall?: () => void
}

const REGEN_MINUTES = HEART_REGEN_MS / (60 * 1000)

/**
 * 次フェーズ（Profile/Heart UI強化ラウンド、item 5）: Heart表示をタップした際に開く
 * 詳細モーダル。所持数・自然回復上限・回復レート・次回回復までの残り時間を表示する。
 * 次フェーズ（DOPA PASS基盤ラウンド）で、無料ユーザー向けのリワード広告ボタンと、
 * PASS所有者向けの「無制限」表示を追加した。
 */
export function HeartDetailModal({ onClose, unlimited = false, onOpenPassPaywall }: Props) {
  const t = useT()
  const [count, setCount] = useState(() => localHeartRepository.getHeartCount())
  const [etaMs, setEtaMs] = useState(() => localHeartRepository.getNextRecoveryEtaMs())
  const [watchingAd, setWatchingAd] = useState(false)
  const [granted, setGranted] = useState(false)

  useEffect(() => {
    const interval = setInterval(() => {
      setCount(localHeartRepository.getHeartCount())
      setEtaMs(localHeartRepository.getNextRecoveryEtaMs())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  // [最終ビルド準備ラウンド] このモーダルを開くたびに、以前の広告視聴で届いていなかった
  // 遅延SSVの付与を静かに尋ね直す——成功すればlocalHeartRepository側が+1されるため、
  // 上の1秒おきのintervalが次のtickで自然に反映する(ここで明示的にsetCountし直す必要はない)。
  useEffect(() => {
    void reconcilePendingAdRewardSessions()
  }, [])

  const canWatch = REWARDED_AD_FOR_HEART_UI_ENABLED && !unlimited && canWatchRewardedAd() && !granted

  async function handleWatchAd() {
    sfx.uiTap()
    if (Capacitor.getPlatform() === 'ios') {
      // [Phase11] 実AdMob SDK導入: モーダル（MockRewardedAd）は出さない——ネイティブの
      // 広告自体が既に全画面UIのため。失敗/キャンセル時は何も変化させない。
      setWatchingAd(true)
      const result = await showRewardedAdForHeart()
      setWatchingAd(false)
      if (result.ok) {
        recordRewardedAdViewedWithoutGrant()
        setGranted(true)
        setCount(localHeartRepository.getHeartCount())
        setEtaMs(localHeartRepository.getNextRecoveryEtaMs())
      }
      return
    }
    setWatchingAd(true)
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 px-6" onClick={onClose}>
      <div
        className="anim-pop relative w-full max-w-xs rounded-3xl border border-rose-400/30 bg-[#1a0e2e] p-6 text-center shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* [post-QA統合ラウンド P2-10] 閉じる操作を画面右上の×アイコンへ統一
            （既存の下部フル幅「閉じる」ボタンから変更）。 */}
        <button
          onClick={() => {
            sfx.uiTap()
            onClose()
          }}
          aria-label={t.heart.closeAriaLabel}
          className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-sm font-black leading-none text-white/60 active:scale-90"
        >
          ×
        </button>
        <div className="mb-3 flex items-center justify-center gap-1">
          <HeartIcon filled size={28} tone={!unlimited && count > HEART_CAP ? 'overflow' : 'normal'} />
          {unlimited ? (
            <span className="text-2xl font-black text-amber-300">{t.heart.unlimitedLabel}</span>
          ) : (
            <span className={`text-2xl font-black tabular-nums ${count > HEART_CAP ? 'text-fuchsia-300' : 'text-white'}`}>
              {count} <span className="text-sm font-bold text-white/40">/ {HEART_CAP}</span>
            </span>
          )}
        </div>

        {!unlimited && (
          <div className="mb-5 space-y-1.5 rounded-2xl bg-white/5 p-3 text-left text-xs font-bold text-white/60">
            <p>{t.heart.regenCapLabel(HEART_CAP)}</p>
            <p>
              {t.heart.regenRateLabel(REGEN_MINUTES)}
            </p>
            <p>
              {t.heart.nextRegenLabel}
              <span className="ml-1 font-black tabular-nums text-rose-300">{etaMs === null ? t.heart.nextRegenMax : formatMmSs(etaMs)}</span>
            </p>
          </div>
        )}

        {granted && <p className="mb-3 text-sm font-black text-emerald-300">{t.heart.heartGranted}</p>}
        {canWatch && (
          <button
            onClick={() => void handleWatchAd()}
            disabled={watchingAd}
            className="mb-3 w-full rounded-2xl bg-amber-500/90 py-3 text-sm font-black text-black active:scale-95 disabled:opacity-60"
          >
            {t.heart.watchAdButton(getRewardedAdViewsRemainingToday())}
          </button>
        )}

        {/* [post-QA統合ラウンド P2-10] 所持数に関わらず常に出す(「今すぐ1個」の広告導線とは
            別に、「そもそも気にしなくてよくなる」DOPA PASS導線を常設する、というCEO指示)。 */}
        {!unlimited && onOpenPassPaywall && (
          <button
            onClick={() => {
              sfx.uiTap()
              onOpenPassPaywall()
            }}
            className="w-full rounded-2xl bg-gradient-to-b from-fuchsia-500 to-purple-600 py-3 text-sm font-black text-white active:scale-95"
          >
            {t.heart.passUpsellButton}
          </button>
        )}
      </div>
      {watchingAd && Capacitor.getPlatform() !== 'ios' && (
        <MockRewardedAd
          onCancel={() => setWatchingAd(false)}
          onComplete={() => {
            recordRewardedAdViewed()
            setWatchingAd(false)
            setGranted(true)
            setCount(localHeartRepository.getHeartCount())
            setEtaMs(localHeartRepository.getNextRecoveryEtaMs())
          }}
        />
      )}
    </div>
  )
}
