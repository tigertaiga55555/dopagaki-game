import { useEffect, useState } from 'react'
import { remoteChallengeDataSource } from '../challenge/remoteChallengeDataSource'
import { describeDecidedBy } from '../challenge/formatPerformance'
import { addParticipatedChallengeId } from '../challenge/participatedChallengesStorage'
import { AchievementUnlockBanner } from '../components/AchievementUnlockBanner'
import { PerformanceComparisonTable } from '../components/PerformanceComparisonTable'
import { trackChallengeWin } from '../utils/analytics'
import {
  checkChallengeBeatGodAchievement,
  checkChallengeParticipatedAchievement,
  checkChallengeWinAchievements,
  checkEndlessChallengeWinAchievement,
} from '../utils/achievementStorage'
import { recordChallengeAttemptResult } from '../utils/challengeStatsStorage'
import { useT } from '../i18n/LocaleContext'
import { getProfile } from '../utils/profileStorage'
import { sfx } from '../utils/sound'
import type { ChallengeApiError, ChallengeAttemptRecord, ChallengeRecord } from '../challenge/types'
import type { AchievementId, FinalResultV4 } from '../types'

interface Props {
  challenge: ChallengeRecord
  /** mode!=='endless'の場合は必須（DOPA%ベースのperformanceを含む）。 */
  myResult?: FinalResultV4
  /** Ver.6 Phase 8（ENDLESS Challenge）: mode==='endless'の場合は必須（記録したSTREAK数）。 */
  myEndlessStreak?: number
  onRetry: () => void
  onHome: () => void
  onViewHistory: () => void
}

type SubmitState =
  | { status: 'submitting' }
  | { status: 'error'; error: ChallengeApiError }
  | { status: 'done'; attempt: ChallengeAttemptRecord }

/**
 * Ver.6 Phase 5.2（Challenge機能完成）: Challenge挑戦の結果画面。
 * WIN/LOSEはクライアントでは一切判定せず、POST /api/challenges/:id/attemptsが
 * 返したサーバー確定のresultだけを表示する（クライアントが勝敗を自己申告できる
 * 余地を残さないユーザー指示を、画面側でも徹底する）。
 */
export function ChallengeResultScreen({ challenge, myResult, myEndlessStreak, onRetry, onHome, onViewHistory }: Props) {
  const t = useT()
  const [state, setState] = useState<SubmitState>({ status: 'submitting' })
  const [newlyUnlocked, setNewlyUnlocked] = useState<AchievementId[]>([])

  useEffect(() => {
    let cancelled = false

    async function submit() {
      setState({ status: 'submitting' })
      const profile = getProfile()

      // Ver.6 Phase 8（ENDLESS Challenge）: ENDLESSにはDOPA%ベースのperformance概念が
      // 存在しないため、記録したSTREAK数だけをscoreとして送る（performance=null）。
      if (challenge.mode === 'endless') {
        if (myEndlessStreak === undefined) {
          setState({ status: 'error', error: 'internal_error' })
          return
        }
        const res = await remoteChallengeDataSource.createAttempt(challenge.id, {
          challengeId: challenge.id,
          playerId: profile.playerId,
          nickname: profile.nickname,
          avatar: profile.avatar,
          equippedTitle: profile.equippedTitleId,
          countryCode: profile.countryCode,
          score: myEndlessStreak,
          performance: null,
        })
        if (cancelled) return
        if (res.ok) {
          setState({ status: 'done', attempt: res.value })
          addParticipatedChallengeId(challenge.id)
          if (res.value.result === 'win') trackChallengeWin(challenge.mode)
          // Ver.6 Phase 10（実績拡張ラウンド）: 「受けて立つ」「記録破り/刺客/破壊者/挑戦状
          // クラッシャー」（通常Challenge・ENDLESS Challenge合算のladder）に加え、ENDLESS
          // Challenge専用の「終わらない挑戦者」もここで一緒に判定する。
          const stats = recordChallengeAttemptResult(res.value.result)
          setNewlyUnlocked([
            ...checkChallengeParticipatedAchievement(),
            ...checkChallengeWinAchievements(stats.winCount),
            ...checkEndlessChallengeWinAchievement(res.value.result === 'win'),
          ])
        } else {
          setState({ status: 'error', error: res.error })
        }
        return
      }

      // Ver.6 Phase 5.3（Challenge勝敗判定強化）: performanceが無ければ（通常は発生しない、
      // 新しい3エンジンのどの経路でも必ず計算されるが、念のための防御）推測値で埋めて
      // 送信せず、素直にエラー扱いにする。
      if (!myResult?.challengePerformance) {
        setState({ status: 'error', error: 'internal_error' })
        return
      }
      const res = await remoteChallengeDataSource.createAttempt(challenge.id, {
        challengeId: challenge.id,
        playerId: profile.playerId,
        nickname: profile.nickname,
        avatar: profile.avatar,
        equippedTitle: profile.equippedTitleId,
        countryCode: profile.countryCode,
        score: myResult.percent,
        performance: myResult.challengePerformance,
      })
      if (cancelled) return
      if (res.ok) {
        setState({ status: 'done', attempt: res.value })
        // Ver.6 Phase 5.4（実機QA最終修正）: 参加したChallenge一覧向け。Challenge本体・attempt
        // 情報は保存せず、IDだけを記録する（createdChallengeIdsと同じ方針）。
        addParticipatedChallengeId(challenge.id)
        if (res.value.result === 'win') trackChallengeWin(challenge.mode)
        // Ver.6 Phase 10（実績拡張ラウンド）: 通常Challengeも同じladder（受けて立つ/記録破り/
        // 刺客/破壊者/挑戦状クラッシャー）へ合算する。
        const stats = recordChallengeAttemptResult(res.value.result)
        // 次フェーズ（item 137-141、大型最終仕上げラウンド）: SECRET「神越え」。相手（作成者）の
        // 基準記録が500%だった挑戦状へ挑み、既存のタイブレーク判定も含めて最終的にWINした
        // 場合だけ解除する（500%到達そのものではなく、500%の相手に勝つことが条件）。
        const beatGod = challenge.creatorScore === 500 && res.value.result === 'win'
        setNewlyUnlocked([
          ...checkChallengeParticipatedAchievement(),
          ...checkChallengeWinAchievements(stats.winCount),
          ...checkChallengeBeatGodAchievement(beatGod),
        ])
      } else {
        setState({ status: 'error', error: res.error })
      }
    }

    submit()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challenge.id])

  if (state.status === 'submitting') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-sm font-bold text-white/50">{t.challengeLetter.result.submitting}</p>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
        <p className="text-sm font-bold text-white/70">{t.challengeLetter.result.submitFailed}</p>
        <div className="flex w-full max-w-xs flex-col gap-3">
          <button
            onClick={() => {
              sfx.uiTap()
              onRetry()
            }}
            className="w-full rounded-2xl bg-white/10 py-3 text-sm font-bold text-white active:scale-95"
          >
            {t.challengeLetter.result.retryButton}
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

  const { attempt } = state
  const isWin = attempt.result === 'win'
  const isDraw = attempt.result === 'draw'
  const resultColorClass = isWin
    ? 'text-amber-300 drop-shadow-[0_0_16px_rgba(251,191,36,0.75)]'
    : isDraw
      ? 'text-white/80'
      : 'text-white/60'

  return (
    // [post-QA統合ラウンド P1-6] 実機で画面内に収まらずスクロールが必要になっていた
    // 問題への対応: 余白を縮小(情報は一切削らない)。
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 py-6 text-center">
      <AchievementUnlockBanner newlyUnlocked={newlyUnlocked} />
      <p className="text-xs font-black tracking-[0.3em] text-white/40">{t.challengeLetter.result.heading}</p>
      <p className={`anim-pop text-5xl font-black tracking-widest ${resultColorClass}`}>
        {isWin ? 'WIN' : isDraw ? 'DRAW' : 'LOSE'}
      </p>

      {challenge.mode === 'endless' ? (
        // Ver.6 Phase 8（ENDLESS Challenge）: 反応速度等の比較は不要。ホストのSTREAK数と
        // 自分のSTREAK数だけを一目で比較できるシンプルな表示にする。
        <div className="w-full max-w-xs space-y-2 rounded-2xl bg-white/5 px-4 py-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-white/60">{t.challengeLetter.result.hostWithNickname(challenge.creatorNickname)}</span>
            <span className="font-bold tabular-nums text-white">{t.challengeLetter.shared.streakCount(challenge.creatorScore)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-white/60">{t.challengeLetter.result.youLabel}</span>
            <span className={`font-bold tabular-nums ${isWin ? 'text-amber-300' : 'text-white'}`}>{t.challengeLetter.shared.streakCount(attempt.score)}</span>
          </div>
        </div>
      ) : challenge.performance && attempt.performance && attempt.decidedBy ? (
        <PerformanceComparisonTable
          leftLabel={challenge.creatorNickname}
          left={challenge.performance}
          rightLabel={t.challengeLetter.result.youLabel}
          right={attempt.performance}
          decidedBy={attempt.decidedBy}
          reasonText={describeDecidedBy(attempt.decidedBy, attempt.result, 'challenger', t.challengeDecidedBy)}
          showReactionTime={false}
        />
      ) : (
        // Ver.6 Phase 5.3: このmigration以前に作成されたChallenge（performance無し）への挑戦は、
        // 詳細比較を表示できないため、従来どおりcreatorScoreだけの単純な比較を表示する。
        <div className="w-full max-w-xs space-y-2 rounded-2xl bg-white/5 px-4 py-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-white/60">{t.challengeLetter.result.creatorRecordLabel(challenge.creatorNickname)}</span>
            <span className="font-bold tabular-nums text-white">{t.challengeLetter.shared.percentValue(challenge.creatorScore)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-white/60">{t.challengeLetter.result.yourRecordLabel}</span>
            <span className={`font-bold tabular-nums ${isWin ? 'text-amber-300' : 'text-white'}`}>{t.challengeLetter.shared.percentValue(myResult?.percent ?? 0)}</span>
          </div>
        </div>
      )}

      <p className="text-xs font-bold text-white/40">{t.challengeLetter.result.attemptCountLabel(attempt.attemptNumber)}</p>

      <div className="flex w-full max-w-xs flex-col gap-2">
        <button
          onClick={() => {
            sfx.uiTap()
            onRetry()
          }}
          className="w-full rounded-2xl bg-gradient-to-b from-fuchsia-500 to-purple-600 py-3.5 text-base font-black tracking-widest text-white shadow-[0_6px_0_0_rgba(126,34,206,0.8)] transition-transform active:translate-y-1 active:shadow-[0_2px_0_0_rgba(126,34,206,0.8)]"
        >
          {t.challengeLetter.result.retryButton}
        </button>
        <button
          onClick={() => {
            sfx.uiTap()
            onViewHistory()
          }}
          className="w-full rounded-2xl bg-white/10 py-2.5 text-sm font-bold text-white active:scale-95"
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

