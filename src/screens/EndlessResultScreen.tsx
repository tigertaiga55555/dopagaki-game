import { useRef, useState } from 'react'
import { AchievementUnlockBanner } from '../components/AchievementUnlockBanner'
import { ChallengeInfoModal } from '../components/ChallengeInfoModal'
import { ENDLESS_THEME } from '../config/endlessTheme'
import { buildCreateEndlessChallengeInput } from '../challenge/endlessChallenge'
import { remoteChallengeDataSource } from '../challenge/remoteChallengeDataSource'
import { useLocale } from '../i18n/LocaleContext'
import { qaLocalEntitlementRepository } from '../payment/entitlementRepository'
import { buildResultShareUrl } from '../share/resultShareUrl'
import { grantShareRewardIfEligible, localShareRewardRepository, SHARE_REWARD_DAILY_CAP } from '../share/shareRewardRepository'
import { shareResult, shareResultViaWebShare } from '../share/shareResult'
import { trackChallengeCreated, trackShareClick, trackXShareClick, trackXShareRewardGranted } from '../utils/analytics'
import { getProfile } from '../utils/profileStorage'
import { sfx } from '../utils/sound'
import type { ChallengeProblemSetItem, ChallengeRecord } from '../challenge/types'
import type { AchievementId, EndlessDifficulty } from '../types'

interface Props {
  difficulty: EndlessDifficulty
  score: number
  best: number
  isNewBest: boolean
  newlyUnlockedAchievements: AchievementId[]
  onRetry: () => void
  onChangeDifficulty: () => void
  onHome: () => void
  /** Ver.6 Phase 8（ENDLESS Challenge）: このプレイで実際に出題された問題列（挑戦状のproblemSetに使う）。 */
  recordedProblemSet: ChallengeProblemSetItem[]
  /** Ver.6 Phase 8: 「挑戦状を送る」が成功した際に呼ばれる（既存ResultScreen.tsxと同じ契約）。 */
  onChallengeSent?: (challenge: ChallengeRecord) => void
  /** 次フェーズ（ゲーム機能クローズラウンド、item 61-66）: ResultScreen.tsxと同じ契約のresultId。 */
  resultId: string
}

/**
 * Ver.6 Phase 4.1（難易度再設計）: Endless結果画面。最低限（ENDLESS RESULT／難易度／
 * 今回のスコア／自己ベスト）のみを表示し、既存の結果画面（ResultScreen.tsx）の
 * FinalResultV4・Canvas共有は一切流用しない（Endlessにはシェア機能の要求がないため、
 * スコープ外の機能を持ち込まない）。難易度ラベル・スコア数値・「もう一度」ボタンに
 * config/endlessTheme.tsのアクセントカラーを適用し、どの難易度で終えたかを結果画面でも
 * 一目で分かるようにする（NEW BESTバッジだけは「達成」を表す共通色としてamberのまま据え置く）。
 */
export function EndlessResultScreen({
  difficulty,
  score,
  best,
  isNewBest,
  newlyUnlockedAchievements,
  onRetry,
  onChangeDifficulty,
  onHome,
  recordedProblemSet,
  onChallengeSent,
  resultId,
}: Props) {
  const { t, locale } = useLocale()
  const theme = ENDLESS_THEME[difficulty]
  const [challengeBusy, setChallengeBusy] = useState(false)
  const [challengeError, setChallengeError] = useState(false)
  const [showChallengeInfo, setShowChallengeInfo] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const profile = getProfile()
  const hasPass = qaLocalEntitlementRepository.hasEntitlement('UNLIMITED_HEART')
  const [, setShareRewardRevision] = useState(0)
  const canRewardThisShare = !hasPass && localShareRewardRepository.canRewardResult(resultId)
  const shareRewardRemainingToday = SHARE_REWARD_DAILY_CAP - localShareRewardRepository.getDailyShareRewardCount()
  const challengeInput = buildCreateEndlessChallengeInput(
    {
      playerId: profile.playerId,
      nickname: profile.nickname,
      icon: profile.avatar,
      equippedTitleId: profile.equippedTitleId,
      // 次フェーズ（item 157-159）: creatorEquippedTitleと同じスナップショット方式。
      subTitleIds: profile.subTitleIds,
      hasPass: qaLocalEntitlementRepository.hasEntitlement('DOPA_PASS'),
      // [国・地域設定ラウンド拡張] creatorEquippedTitleと同じスナップショット方式。
      countryCode: profile.countryCode,
    },
    difficulty,
    score,
    { version: 1, items: recordedProblemSet },
    locale,
  )

  /**
   * Ver.6 Phase 8（ENDLESS Challenge）: 「この記録で挑戦状を送る」。既存ResultScreen.tsxの
   * handleSendChallengeと同じ流れ（サーバーが実際に保存した正規のChallengeRecordを
   * 受け取ってからonChallengeSentを呼ぶ）。
   * Ver.6 Phase 10（実績拡張ラウンド）: 最低STREAK条件は完全撤廃したため、0 STREAKでも
   * 必ずこのボタンが表示される（buildCreateEndlessChallengeInput参照）。
   */
  async function handleSendChallenge() {
    if (challengeBusy || !onChallengeSent) return
    setChallengeBusy(true)
    setChallengeError(false)
    try {
      const res = await remoteChallengeDataSource.createChallenge(challengeInput)
      if (res.ok) {
        trackChallengeCreated(challengeInput.mode)
        onChallengeSent(res.value)
      } else {
        setChallengeError(true)
      }
    } catch {
      setChallengeError(true)
    } finally {
      setChallengeBusy(false)
    }
  }

  /** 次フェーズ（item 61-66）: ResultScreen.tsxのhandleShareToXと同じ契約・同じ独立性。 */
  function handleShareToX() {
    trackXShareClick('endless')
    const shareUrl = buildResultShareUrl(resultId)
    shareResult({ mode: 'endless', difficulty, streak: score, resultId, shareUrl, locale })
    const outcome = grantShareRewardIfEligible(hasPass, resultId)
    if (outcome.granted) trackXShareRewardGranted('endless')
    setShareRewardRevision((r) => r + 1)
  }

  function showToast(message: string) {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast(message)
    toastTimerRef.current = setTimeout(() => setToast(null), 3200)
  }

  /**
   * 次フェーズ（ゲーム機能クローズラウンド、item 97-99）: 「結果を共有」。
   * ResultScreen.tsxのhandleShareResultと同じ契約（Share reward・X Web Intentには
   * 一切関与しない、OSの共有シートへ結果テキスト＋/s/:id共有URLを渡すだけ）。
   */
  async function handleShareResult() {
    trackShareClick()
    const shareUrl = buildResultShareUrl(resultId)
    const outcome = await shareResultViaWebShare({ mode: 'endless', difficulty, streak: score, resultId, shareUrl, locale })
    if (outcome === 'copied') showToast(t.resultShare.webShareUnsupportedCopiedToast)
    else if (outcome === 'failed') showToast(t.resultShare.webShareFailedToast)
  }

  return (
    // [post-QA統合ラウンド P1-6] 実機で画面内に収まらずスクロールが必要になっていた
    // 問題への対応: gap-8/py-10という大きすぎる余白を縮小(情報は一切削らない)。
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 py-6 text-center">
      <AchievementUnlockBanner newlyUnlocked={newlyUnlockedAchievements} />

      <div className="flex flex-col items-center gap-1">
        <p className="text-xs font-black tracking-[0.3em] text-white/40">ENDLESS RESULT</p>
        <p className={`text-lg font-black ${theme.textClass}`}>
          {t.endlessPlay.difficultyLabels[difficulty]} <span className="text-xs font-black tracking-[0.2em] opacity-80">{theme.mood}</span>
        </p>
      </div>

      <div className="flex flex-col items-center gap-2">
        <p className={`text-6xl font-black tabular-nums leading-none text-white ${theme.glowClass}`}>
          {score}
          <span className="ml-2 text-2xl align-middle text-white/60">STREAK</span>
        </p>
        {isNewBest && (
          <p className="anim-pop text-sm font-black tracking-[0.25em] text-amber-300 drop-shadow-[0_0_14px_rgba(250,204,21,0.8)]">
            NEW BEST
          </p>
        )}
        <p className="text-xs font-bold tabular-nums text-white/50">BEST {best}</p>
      </div>

      {/*
        次フェーズ（ゲーム機能クローズラウンド、item 97-99）: 共有エリアを
        ①挑戦状を送る→②𝕏 結果をシェア→③結果を共有、の順に統一した
        （ResultScreen.tsxと同じ順序）。「𝕏 結果をシェア」は文言・ロジックとも現状維持。
      */}
      {onChallengeSent && (
        <div className="flex w-full max-w-xs flex-col items-center gap-2">
          <p className={`text-sm font-black tracking-widest ${theme.textClass}`}>{t.endlessPlay.surpassStreakLabel(score)}</p>
          <div className="relative w-full">
            <button
              onClick={() => {
                sfx.uiTap()
                handleSendChallenge()
              }}
              disabled={challengeBusy}
              className="w-full rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 py-3 text-sm font-black text-[#2a1200] shadow-[0_5px_0_0_rgba(154,52,18,0.8)] transition-transform active:translate-y-1 active:shadow-[0_1px_0_0_rgba(154,52,18,0.8)] disabled:opacity-60"
            >
              {challengeBusy ? t.resultShare.challengeCreatingLabel : t.endlessPlay.challengeThisRecordButton}
            </button>
            {/* item 100: ボタン本体の押下範囲と干渉しない位置（右上の外側）に、ごく小さな？アイコン。 */}
            <button
              onClick={() => {
                sfx.uiTap()
                setShowChallengeInfo(true)
              }}
              aria-label={t.resultShare.challengeInfoAriaLabel}
              className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-[#1a0e2e] text-[11px] font-black text-white/70 active:scale-90"
            >
              ？
            </button>
          </div>
          {challengeError && <p className="text-[10px] font-bold text-white/50">{t.resultShare.challengeCreateFailedToast}</p>}
        </div>
      )}

      {/* 次フェーズ（item 61-66）: 「挑戦状を送る」（amber、対戦の誘い）とは別の見た目
          （黒地＝Xのブランドカラー）にして混同を避ける。ボタン自体は常に活性のまま。 */}
      <div className="flex w-full max-w-xs flex-col items-center gap-1.5">
        <button
          onClick={() => {
            sfx.uiTap()
            handleShareToX()
          }}
          className="w-full rounded-2xl bg-black py-3 text-sm font-black text-white transition-transform active:scale-[0.98]"
        >
          {t.resultShare.xShareButton}{!hasPass && canRewardThisShare && ' ❤️+1'}
        </button>
        {!hasPass && (
          <p className="text-[10px] font-bold text-white/40">
            {canRewardThisShare ? t.resultShare.shareRewardRemainingLabel(Math.max(0, shareRewardRemainingToday)) : t.resultShare.shareRewardClaimedLabel}
          </p>
        )}
      </div>

      <div className="flex w-full max-w-xs flex-col items-center gap-1.5">
        <button
          onClick={() => {
            sfx.uiTap()
            handleShareResult()
          }}
          className="w-full rounded-2xl bg-white/10 py-3 text-sm font-bold text-white transition-transform active:scale-[0.98]"
        >
          {t.resultShare.webShareButton}
        </button>
        {toast && <p className="anim-pop text-center text-xs font-bold text-amber-200/90">{toast}</p>}
      </div>

      <div className="flex w-full max-w-xs flex-col gap-2">
        <button
          onClick={() => {
            sfx.uiTap()
            onRetry()
          }}
          className={`w-full rounded-2xl py-3.5 text-lg font-black tracking-widest text-white transition-transform active:translate-y-1 ${theme.buttonGradientClass} ${theme.buttonShadowClass}`}
        >
          {t.endlessPlay.retryButton}
        </button>
        <button
          onClick={() => {
            sfx.uiTap()
            onChangeDifficulty()
          }}
          className="w-full rounded-2xl bg-white/10 py-2.5 text-base font-bold text-white active:scale-95"
        >
          {t.endlessPlay.changeDifficultyButton}
        </button>
        <button
          onClick={() => {
            sfx.navHome()
            onHome()
          }}
          className="w-full rounded-2xl bg-transparent py-2 text-sm font-bold text-white/50 active:scale-95"
        >
          {t.navChrome.homeAriaLabel}
        </button>
      </div>

      {showChallengeInfo && <ChallengeInfoModal onClose={() => setShowChallengeInfo(false)} />}
    </div>
  )
}
