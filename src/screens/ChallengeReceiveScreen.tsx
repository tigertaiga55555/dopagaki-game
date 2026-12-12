import { useEffect, useState } from 'react'
import { DopaPassBadge } from '../components/DopaPassBadge'
import { PassTitleBadge } from '../components/PassTitleBadge'
import { SubTitleBadge } from '../components/SubTitleBadge'
import { TitleBadge } from '../components/TitleBadge'
import { getAchievementDefById } from '../config/achievements'
import { PASS_TITLE_DEFS_BY_ID } from '../config/passTitles'
import { resolveAvatarEmoji } from '../config/profileConfig'
import { TITLE_DEFS_BY_ID } from '../config/titles'
import { composeCardFlourish, getSecretTheme, getTitleRarityTheme } from '../config/titleRarityTheme'
import { remoteChallengeDataSource } from '../challenge/remoteChallengeDataSource'
import { ENDLESS_DIFFICULTY_LABEL } from '../config/endlessConfig'
import { ENDLESS_THEME } from '../config/endlessTheme'
import { countryFlagEmoji } from '../i18n/countryCodes'
import { useT } from '../i18n/LocaleContext'
import { trackChallengeOpened } from '../utils/analytics'
import { sfx } from '../utils/sound'
import type { ChallengeApiError, ChallengeRecord } from '../challenge/types'
import type { EndlessDifficulty } from '../types'

interface Props {
  challengeId: string
  onAccept: (challenge: ChallengeRecord) => void
  onHome: () => void
  /** Ver.6 Phase 5.2: 作成者自身の挑戦履歴を見るための導線（作成者が自分のChallengeを開いた場合に表示）。 */
  onViewHistory: (challenge: ChallengeRecord) => void
}

type LoadState = { status: 'loading' } | { status: 'error'; error: ChallengeApiError } | { status: 'ready'; challenge: ChallengeRecord }

/**
 * Ver.6 Phase 5.2（Challenge機能完成）: Challenge URLを開いた瞬間に表示される受信画面。
 * 「○○からの挑戦状」「この記録を超えろ」という煽り文＋作成者情報＋作成者スコアを表示する。
 * 架空情報は一切使わず、必ずGET /api/challenges/:idで取得した実データだけを表示する
 * （取得できなければ素直にエラー表示する。フォールバックで偽のChallengeを作らない）。
 */
export function ChallengeReceiveScreen({ challengeId, onAccept, onHome, onViewHistory }: Props) {
  const t = useT()
  const [state, setState] = useState<LoadState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    remoteChallengeDataSource.getChallenge(challengeId).then((res) => {
      if (cancelled) return
      if (res.ok) {
        setState({ status: 'ready', challenge: res.value })
        trackChallengeOpened(res.value.mode)
      } else {
        setState({ status: 'error', error: res.error })
      }
    })
    return () => {
      cancelled = true
    }
  }, [challengeId])

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-sm font-bold text-white/50">{t.challengeLetter.receive.loadingLetter}</p>
      </div>
    )
  }

  if (state.status === 'error') {
    const message =
      state.error === 'not_found'
        ? t.challengeLetter.receive.errorNotFound
        : state.error === 'not_configured'
          ? t.challengeLetter.receive.errorNotConfigured
          : t.challengeLetter.receive.errorGeneric
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
        <p className="text-sm font-bold text-white/70">{message}</p>
        <button
          onClick={() => {
            sfx.navHome()
            onHome()
          }}
          className="rounded-2xl bg-white/10 px-6 py-3 text-sm font-bold text-white active:scale-95"
        >
          {t.challengeLetter.shared.backToHomeButton}
        </button>
      </div>
    )
  }

  const { challenge } = state
  /**
   * 次フェーズ（item 157-159、挑戦状受信画面のプロフィール表示を通常プロフィールと統一）:
   * ProfileScreen.tsxと全く同じ解決ロジック（PASS限定Title／通常Title／レアリティ／
   * SECRET判定／カード外枠の併存合成）を、相手（作成者）のスナップショットに対して行う。
   * 既存のequippedTitle（プレーン文字列表示）は廃止し、TitleBadge/PassTitleBadge/
   * SubTitleBadge/DopaPassBadgeを全てそのまま再利用する——ユーザー指示「今後デザインを
   * 変更した時に表示が分岐しない構造に」を満たすため、ProfileScreen.tsx側のロジックを
   * 複製せず、同じ共通コンポーネント・同じヘルパー関数を呼ぶだけにする。
   */
  const equippedPassTitle = challenge.creatorEquippedTitle ? PASS_TITLE_DEFS_BY_ID[challenge.creatorEquippedTitle] : null
  const equippedRegularTitle = !equippedPassTitle && challenge.creatorEquippedTitle ? TITLE_DEFS_BY_ID[challenge.creatorEquippedTitle] : null
  const equippedIsSecret = equippedRegularTitle ? getAchievementDefById(equippedRegularTitle.id)?.secret === true : false
  const titleFlourishClass = equippedPassTitle
    ? 'border-amber-400/60 shadow-[0_0_24px_rgba(251,191,36,0.3)]'
    : equippedRegularTitle
      ? equippedIsSecret
        ? getSecretTheme().profileRingClass
        : getTitleRarityTheme(equippedRegularTitle.rarity).profileRingClass
      : ''
  const titleRingBoxShadow = equippedRegularTitle
    ? equippedIsSecret
      ? getSecretTheme().profileRingBoxShadow
      : getTitleRarityTheme(equippedRegularTitle.rarity).profileRingBoxShadow
    : ''
  const titleRingPulseClass = equippedRegularTitle
    ? equippedIsSecret
      ? getSecretTheme().profileRingPulseClass
      : getTitleRarityTheme(equippedRegularTitle.rarity).profileRingPulseClass
    : ''
  // 実機検証で発覚した不具合の修正（item 159フォローアップ）: composeCardFlourish()の
  // 戻り値は実行時に動的合成される文字列のため、classNameへshadow-[...]として埋め込んで
  // もTailwindのJIT静的スキャンでは検出されずCSSが生成されない。style={{boxShadow}}の
  // インラインstyleとして適用する（titleRarityTheme.tsのcomposeCardFlourish()コメント
  // 参照）。pulseアニメーションクラス（anim-rarity-*-slow）は手書きCSS（Tailwind
  // ユーティリティではない）のため、classNameのままで問題ない。
  const cardFlourishClass = equippedPassTitle ? titleFlourishClass : titleRingPulseClass
  const cardFlourishBoxShadow = equippedPassTitle ? undefined : composeCardFlourish(titleRingBoxShadow, challenge.creatorHasPass) || undefined
  // サブ称号は「相手がPASS所有かつ少なくとも1枠設定しているか」で表示を分ける
  // （ProfileScreen.tsxのhasPass &&と同じ考え方——PASS非所有者はこの行自体を出さない）。
  const hasAnySubTitle = challenge.creatorSubTitleIds.some((id) => id !== null)
  const isEndless = challenge.mode === 'endless'
  const endlessDifficulty = challenge.conditions.endlessDifficulty as EndlessDifficulty | undefined
  const endlessTheme = endlessDifficulty ? ENDLESS_THEME[endlessDifficulty] : null

  /**
   * 次フェーズ（ゲーム機能クローズラウンド、item 101）: 「対象記録を大きく表示」。
   * nickname取得できる場合だけ主語にする（ChallengeRecord.creatorNicknameは必須項目
   * だが、念のため空文字のような実質未取得ケースでは無理に「のXXを超えろ」という
   * 不自然な文にせず、記録そのものだけを見せる）。
   */
  const targetLine =
    isEndless && endlessDifficulty
      ? t.challengeLetter.receive.targetLineEndless(
          challenge.creatorNickname || null,
          ENDLESS_DIFFICULTY_LABEL[endlessDifficulty],
          challenge.creatorScore,
        )
      : t.challengeLetter.receive.targetLinePercent(challenge.creatorNickname || null, challenge.creatorScore)

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 py-10 text-center">
      <p className="text-xl font-black text-white">{t.challengeLetter.receive.heading}</p>
      <p className="-mt-4 text-xs font-bold text-white/50">{t.challengeLetter.receive.subheading}</p>

      <div
        className={`relative flex w-full max-w-xs flex-col items-center gap-3 rounded-3xl border border-fuchsia-400/25 bg-gradient-to-b from-white/[0.06] to-white/[0.02] px-6 py-6 ${cardFlourishClass}`}
        style={cardFlourishBoxShadow ? { boxShadow: cardFlourishBoxShadow } : undefined}
      >
        {challenge.creatorHasPass && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#140a22] p-0.5">
            <DopaPassBadge compact />
          </div>
        )}

        <div
          className={`flex h-20 w-20 items-center justify-center rounded-full bg-fuchsia-500/10 text-4xl ${
            titleFlourishClass || 'border-2 border-fuchsia-400/50 shadow-[0_0_20px_rgba(217,70,239,0.3)]'
          }`}
        >
          {resolveAvatarEmoji(challenge.creatorIcon)}
        </div>
        <p className="flex items-center gap-1.5 text-lg font-black text-white">
          {challenge.creatorCountryCode && <span className="text-base leading-none">{countryFlagEmoji(challenge.creatorCountryCode)}</span>}
          {challenge.creatorNickname}
        </p>

        {equippedPassTitle ? (
          <PassTitleBadge title={equippedPassTitle} />
        ) : equippedRegularTitle ? (
          <TitleBadge title={equippedRegularTitle} />
        ) : (
          <p className="text-xs font-bold tracking-widest text-white/40">{t.profile.noTitleEquipped}</p>
        )}

        {challenge.creatorHasPass && hasAnySubTitle && (
          <div className="flex w-full items-center justify-center gap-2">
            {challenge.creatorSubTitleIds.map((id, index) => (
              <SubTitleBadge
                key={index}
                titleId={id}
                slotLabel={index === 0 ? t.profile.screen.subSlotLabel1 : t.profile.screen.subSlotLabel2}
              />
            ))}
          </div>
        )}

        {isEndless && endlessDifficulty && endlessTheme ? (
          <>
            <p className="text-[10px] font-black tracking-widest text-white/40">
              ENDLESS ・ {ENDLESS_DIFFICULTY_LABEL[endlessDifficulty]} ・{' '}
              <span className={endlessTheme.textClass}>{endlessTheme.mood}</span>
            </p>
            <p className="text-[10px] font-black tracking-widest text-white/40">TARGET</p>
            <p className={`text-4xl font-black tabular-nums ${endlessTheme.textClass}`}>{t.challengeLetter.shared.streakCount(challenge.creatorScore)}</p>
          </>
        ) : (
          <>
            <p className="text-[10px] font-black tracking-widest text-white/40">{t.challengeLetter.modeLabelWithRange[challenge.mode]}</p>
            <p className="text-4xl font-black tabular-nums text-amber-300">{t.challengeLetter.shared.percentValue(challenge.creatorScore)}</p>
          </>
        )}
      </div>

      <p className="w-full max-w-xs text-xl font-black leading-snug tracking-wide text-amber-300">{targetLine}</p>
      <p className="w-full max-w-xs text-[11px] font-bold leading-relaxed text-white/50">
        {t.challengeLetter.receive.beatRuleNote}
      </p>

      {isEndless ? (
        <p className="w-full max-w-xs text-[10px] font-bold leading-relaxed text-white/40">
          {t.challengeLetter.receive.endlessWinDrawRule(challenge.creatorScore)}
        </p>
      ) : (
        challenge.performance && (
          <p className="w-full max-w-xs text-[10px] font-bold leading-relaxed text-white/40">
            {t.challengeLetter.receive.tiebreakNote}
          </p>
        )
      )}

      <div className="flex w-full max-w-xs flex-col gap-3">
        <button
          onClick={() => {
            sfx.uiTap()
            onAccept(challenge)
          }}
          className="w-full rounded-2xl bg-gradient-to-b from-fuchsia-500 to-purple-600 py-5 text-lg font-black tracking-widest text-white shadow-[0_8px_0_0_rgba(126,34,206,0.8)] transition-transform active:translate-y-1 active:shadow-[0_2px_0_0_rgba(126,34,206,0.8)]"
        >
          {t.challengeLetter.receive.acceptButton}
        </button>
        <button
          onClick={() => {
            sfx.uiTap()
            onViewHistory(challenge)
          }}
          className="w-full rounded-2xl bg-white/10 py-3 text-sm font-bold text-white active:scale-95"
        >
          {t.challengeLetter.shared.viewHistoryButton}
        </button>
        <button
          onClick={() => {
            sfx.navHome()
            onHome()
          }}
          className="w-full rounded-2xl bg-transparent py-2 text-sm font-bold text-white/50 active:scale-95"
        >
          {t.challengeLetter.shared.backToHomeButton}
        </button>
      </div>
    </div>
  )
}
