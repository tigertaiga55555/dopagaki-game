import { useState } from 'react'
import { resolveAvatarEmoji } from '../config/profileConfig'
import { buildChallengeUrl } from '../challenge/url'
import { BASE_DOPA_PERCENT_NOTE, formatAccuracyPercent } from '../challenge/formatPerformance'
import { SHARE_HASHTAG } from '../config/messagesV4'
import { ENDLESS_DIFFICULTY_LABEL } from '../config/endlessConfig'
import { ENDLESS_THEME } from '../config/endlessTheme'
import { AchievementUnlockBanner } from '../components/AchievementUnlockBanner'
import { NavBar } from '../components/NavBar'
import { useT } from '../i18n/LocaleContext'
import { checkChallengeCreatedAchievement } from '../utils/achievementStorage'
import { sfx } from '../utils/sound'
import type { ChallengeRecord } from '../challenge/types'
import type { EndlessDifficulty } from '../types'

interface Props {
  challenge: ChallengeRecord
  onDone: () => void
  /**
   * 次フェーズ（ゲーム機能クローズラウンド、item 113）: 「← 戻る」。結果画面→挑戦状を
   * 送る→この完成画面、まで進むと元の結果画面（DOPA RUSH/ENDLESS）へ戻れなかった
   * 問題を修正——App.tsx側でこの画面をpushScreen（replaceScreenではなく）するように
   * 変更したため、常にスタックを1つ戻るだけのNavBar.onBack（popScreen）で、Challenge
   * 自体を削除・再生成することなく、直前の結果画面へ戻れる。
   */
  onBack: () => void
}

/**
 * Ver.6 Phase 5.2（Challenge機能完成）: 「挑戦状が完成！」画面。
 * Challenge URLのコピー・共有（Web Share APIがあれば共有シート、無ければコピーへ
 * フォールバック）の両方を用意する。見た目は既存の結果画面・Profile系画面と同じ
 * ダーク＋フクシアのトーンに揃え、ここだけ派手にしすぎない。
 */
export function ChallengeSentScreen({ challenge, onDone, onBack }: Props) {
  const t = useT()
  const [copied, setCopied] = useState(false)
  const url = buildChallengeUrl(challenge.id)
  // Ver.6 Phase 10（実績拡張ラウンド）: このRPC画面に到達した時点で、サーバーへの
  // Challenge作成は既に成功している（通常・ENDLESS問わず）。「挑戦状、投函」は
  // unlockAchievement自体が冪等なため、毎回呼んでも2回目以降は何も起きない。
  const [newlyUnlocked] = useState(() => checkChallengeCreatedAchievement())
  const isEndless = challenge.mode === 'endless'
  const endlessDifficulty = challenge.conditions.endlessDifficulty as EndlessDifficulty | undefined
  const endlessTheme = endlessDifficulty ? ENDLESS_THEME[endlessDifficulty] : null

  async function handleShare() {
    // Ver.6 Phase 8（ENDLESS Challenge）: ENDLESSは％ではなくSTREAK数を煽り文に使う。
    // 次フェーズ: 結果共有（share/shareResult.ts buildXShareText）と同じ規約で、
    // 文面の末尾に必ずSHARE_HASHTAGを1個だけ付与する（DOPA RUSH系・ENDLESS系いずれも）。
    const text =
      isEndless && endlessDifficulty
        ? `${t.challengeLetter.sent.shareTextEndless(challenge.creatorNickname, ENDLESS_DIFFICULTY_LABEL[endlessDifficulty], challenge.creatorScore)}\n${SHARE_HASHTAG}`
        : `${t.challengeLetter.sent.shareTextPercent(challenge.creatorNickname, t.challengeLetter.modeLabel[challenge.mode], challenge.creatorScore)}\n${SHARE_HASHTAG}`
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        // 次フェーズ: iOSのWeb Share APIは、textと別にurlも渡すと共有先アプリ（X等）が
        // urlだけを採用してtextを丸ごと無視することがある既知の不安定な挙動がある
        // （utils/share.tsのshareImageOnIOS等、既存コードの知見と同じ）。urlをtextへ
        // 直接埋め込み、urlフィールドは渡さないことで、どの共有先でも文面が欠落しないようにする。
        await navigator.share({ title: t.challengeLetter.sent.shareDialogTitle, text: `${text}\n${url}` })
        return
      } catch (e) {
        if ((e as Error)?.name === 'AbortError') return
        // 共有に失敗した環境はコピーへフォールバックする。
      }
    }
    await handleCopy()
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // クリップボードAPIが使えない環境でも画面上にURLを表示しているため、手動コピーは可能。
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-black">
      <NavBar onBack={onBack} />
      {/* [post-QA統合ラウンド P1-6] 実機で画面内に収まらずスクロールが必要になっていた
          問題への対応: 余白を縮小(情報は一切削らない)。 */}
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-5 text-center">
        <AchievementUnlockBanner newlyUnlocked={newlyUnlocked} />
        <p className="anim-pop text-2xl font-black tracking-widest text-amber-300">{t.challengeLetter.sent.heading}</p>

      <div className="flex w-full max-w-xs flex-col items-center gap-1.5 rounded-3xl border border-amber-300/25 bg-amber-400/10 px-6 py-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-300/50 bg-amber-500/10 text-3xl">
          {resolveAvatarEmoji(challenge.creatorIcon)}
        </div>
        <p className="text-lg font-black text-white">{challenge.creatorNickname}</p>
        {isEndless && endlessDifficulty && endlessTheme ? (
          <>
            <p className="text-xs font-bold tracking-widest text-amber-200/80">
              ENDLESS ・ {ENDLESS_DIFFICULTY_LABEL[endlessDifficulty]} ・ {endlessTheme.mood}
            </p>
            <p className={`text-3xl font-black tabular-nums ${endlessTheme.textClass}`}>{t.challengeLetter.shared.streakCount(challenge.creatorScore)}</p>
          </>
        ) : (
          <>
            <p className="text-xs font-bold tracking-widest text-amber-200/80">{t.challengeLetter.modeLabel[challenge.mode]}</p>
            <p className="text-3xl font-black tabular-nums text-amber-300">{t.challengeLetter.shared.percentValue(challenge.creatorScore)}</p>
          </>
        )}
      </div>

      {challenge.performance && (
        <div className="w-full max-w-xs space-y-1 rounded-2xl bg-white/5 px-4 py-3 text-sm">
          <p className="mb-1 text-center text-[10px] font-black tracking-widest text-amber-200/80">
            {t.challengeLetter.sent.performanceCaption}
          </p>
          <PerformanceRow label={t.challengeLetter.sent.perfLabelFinalDopaPercent} value={`${challenge.performance.finalDopaPercent}%`} />
          <PerformanceRow label={t.challengeLetter.sent.perfLabelBaseDopaPercent} value={`${challenge.performance.baseDopaPercent}%`} />
          <PerformanceRow label={t.challengeLetter.sent.perfLabelAccuracy} value={formatAccuracyPercent(challenge.performance.accuracy)} />
          <PerformanceRow label={t.challengeLetter.sent.perfLabelMaxCombo} value={`${challenge.performance.maxCombo}`} />
          <p className="pt-0.5 text-center text-[9px] text-white/30">{BASE_DOPA_PERCENT_NOTE}</p>
        </div>
      )}

      <p className="w-full max-w-xs break-all rounded-2xl bg-white/5 px-4 py-2.5 text-[11px] text-white/50">{url}</p>

      <div className="flex w-full max-w-xs flex-col gap-2">
        <button
          onClick={() => {
            sfx.uiTap()
            handleShare()
          }}
          className="w-full rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 py-3.5 text-base font-black text-[#2a1200] shadow-[0_6px_0_0_rgba(154,52,18,0.8)] transition-transform active:translate-y-1 active:shadow-[0_2px_0_0_rgba(154,52,18,0.8)]"
        >
          {t.challengeLetter.sent.shareButton}
        </button>
        <button
          onClick={() => {
            sfx.uiTap()
            handleCopy()
          }}
          className="w-full rounded-2xl bg-white/10 py-2.5 text-sm font-bold text-white active:scale-95"
        >
          {copied ? t.challengeLetter.sent.copiedButton : t.challengeLetter.sent.copyButton}
        </button>
        <button
          onClick={() => {
            sfx.navHome()
            onDone()
          }}
          className="w-full rounded-2xl bg-transparent py-2 text-sm font-bold text-white/50 active:scale-95"
        >
          {t.challengeLetter.shared.backToHomeButton}
        </button>
      </div>
      </div>
    </div>
  )
}

function PerformanceRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-white/60">{label}</span>
      <span className="font-bold tabular-nums text-white">{value}</span>
    </div>
  )
}
