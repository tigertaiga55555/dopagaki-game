import { useEffect, useState } from 'react'
import { getBannerAdBottomSpace } from '../ads/bannerAdSpace'
import { NavBar } from '../components/NavBar'
import { ChallengeModeFilterTabs } from '../components/ChallengeModeFilterTabs'
import { remoteChallengeDataSource } from '../challenge/remoteChallengeDataSource'
import { getCreatedChallengeIds } from '../challenge/createdChallengesStorage'
import { trackChallengeSentListView } from '../utils/analytics'
import { ENDLESS_THEME } from '../config/endlessTheme'
import { AchievementUnlockBanner } from '../components/AchievementUnlockBanner'
import { useT } from '../i18n/LocaleContext'
import type { Dictionary } from '../i18n/dictionary'
import { checkChallengeDefenseAchievements, checkChallengeLastBossAchievement, checkChallengeWantedAchievement } from '../utils/achievementStorage'
import { matchesChallengeModeFilter, type ChallengeModeFilter } from '../utils/challengeModeFilter'
import { applyHistoryDisplayLimit } from '../utils/historyDisplay'
import { qaLocalEntitlementRepository } from '../payment/entitlementRepository'
import { sfx } from '../utils/sound'
import type { ChallengeApiError, ChallengeRecord, ChallengeSummary } from '../challenge/types'
import type { AchievementId } from '../types'

interface Props {
  onBack: () => void
  onHome: () => void
  /** Ver.6 Phase 5.3: 一覧の1件を開くと、GET /api/challenges/:idで取得した完全なChallengeRecordを渡す（既存のChallengeHistoryScreenをそのまま再利用する）。 */
  onOpenHistory: (challenge: ChallengeRecord) => void
  /** [post-QA統合ラウンド P2-10] 直近5件制限の案内から、実際にDOPA PASS購入画面へ遷移できるようにする。省略可能。 */
  onOpenPassPaywall?: () => void
}

type LoadState =
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'error'; error: ChallengeApiError }
  | { status: 'ready'; summaries: ChallengeSummary[] }

/** Ver.6 Phase 8（ENDLESS Challenge）: 一覧では「ENDLESS EASY/HARD/DANGER」のように難易度まで表示する。 */
function describeMode(summary: ChallengeSummary, t: Dictionary): string {
  if (summary.mode === 'endless' && summary.endlessDifficulty) {
    return `ENDLESS ${ENDLESS_THEME[summary.endlessDifficulty].mood}`
  }
  return t.challengeLetter.modeLabel[summary.mode]
}

/**
 * Ver.6 Phase 5.3（送った挑戦状一覧）: ホームの大規模再設計をせず、Profileのサブ導線から
 * 開く一覧画面。createdChallengeIds（localStorageのID一覧のみ）→POST
 * /api/challenges/summaries（一括取得）という順で、Challenge情報本体はローカルへ一切
 * 保存しない方針を徹底する。
 */
export function SentChallengesScreen({ onBack, onHome, onOpenHistory, onOpenPassPaywall }: Props) {
  const t = useT()
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [openingId, setOpeningId] = useState<string | null>(null)
  const [newlyUnlocked, setNewlyUnlocked] = useState<AchievementId[]>([])
  const [modeFilter, setModeFilter] = useState<ChallengeModeFilter>('all')

  useEffect(() => {
    trackChallengeSentListView()
    const ids = getCreatedChallengeIds()
    if (ids.length === 0) {
      setState({ status: 'empty' })
      return
    }
    let cancelled = false
    remoteChallengeDataSource.getSummaries(ids).then((res) => {
      if (cancelled) return
      if (res.ok) {
        // サーバーから返った順に依存せず、常に新しい順で表示する。
        setState({ status: 'ready', summaries: [...res.value].sort((a, b) => b.createdAt - a.createdAt) })
        // Ver.6 Phase 10（実績拡張ラウンド）: 防衛数ladder（初防衛/10防衛/25防衛、通常Challenge・
        // ENDLESS Challenge合算）はこの端末が作成した全ChallengeのdefeatedCountを合算して判定する。
        // 指名手配（1つのChallengeに10人以上の異なる挑戦者）は各ChallengeのchallengerCountの
        // 最大値で判定する（全Challengeのchallenger総数ではなく、1つで10人以上が条件）。
        const totalDefeated = res.value.reduce((sum, s) => sum + s.defeatedCount, 0)
        const maxChallengerCount = res.value.reduce((max, s) => Math.max(max, s.challengerCount), 0)
        // 次フェーズ（item 137-141、大型最終仕上げラウンド）: SECRET「ラスボス」。複数Challenge
        // の合算ではなく、1つのChallengeSummary単体でchallengerCount（異なる挑戦者数）が
        // 10人以上、かつclearedCount（突破者数）が0件（誰にも破られていない）を満たす必要がある
        // （既存の「指名手配」=challengerCount単体の最大値、とは防衛必須の点で別条件）。
        const isLastBoss = res.value.some((s) => s.challengerCount >= 10 && s.clearedCount === 0)
        setNewlyUnlocked([
          ...checkChallengeDefenseAchievements(totalDefeated),
          ...checkChallengeWantedAchievement(maxChallengerCount),
          ...checkChallengeLastBossAchievement(isLastBoss),
        ])
      } else {
        setState({ status: 'error', error: res.error })
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleOpen(id: string) {
    if (openingId) return
    sfx.uiTap()
    setOpeningId(id)
    const res = await remoteChallengeDataSource.getChallenge(id)
    setOpeningId(null)
    if (res.ok) onOpenHistory(res.value)
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-black">
      <NavBar onBack={onBack} onHome={onHome} />
      <AchievementUnlockBanner newlyUnlocked={newlyUnlocked} />

      <p className="relative z-10 mt-2 text-center text-sm font-black tracking-widest text-white/80">{t.challengeLetter.sentList.title}</p>

      {/* [第2回post-QA統合ラウンド P0-3] この画面はApp.tsxのAD_SAFE_SCREENSに含まれ、
          iOSで広告非表示(AD_FREE)を持たない間は常設バナーが表示される。リストを
          最後までスクロールした時に末尾が隠れないよう、バナー分の余白を確保する
          (ads/bannerAdSpace.ts参照)。 */}
      <div className="flex flex-1 flex-col items-center gap-3 px-5 py-4" style={{ paddingBottom: `calc(1rem + ${getBannerAdBottomSpace()})` }}>
        {state.status === 'ready' && <ChallengeModeFilterTabs value={modeFilter} onChange={setModeFilter} />}

        {state.status === 'loading' && <p className="mt-10 text-sm font-bold text-white/50">{t.challengeLetter.shared.listLoading}</p>}

        {state.status === 'empty' && (
          <p className="mt-10 text-sm font-bold text-white/40">{t.challengeLetter.sentList.empty}</p>
        )}

        {state.status === 'error' && <p className="mt-10 text-sm font-bold text-white/60">{t.challengeLetter.shared.listLoadFailed}</p>}

        {state.status === 'ready' &&
          (() => {
            // 次フェーズ（DOPA PASS基盤ラウンド）: 無料ユーザーは直近5件のみ表示（表示層の
            // 制限のみ——ローカルID一覧・サーバー側のD1行は一切削除・切り詰めない）。
            // PASS購入後は即座に全件が見える。
            const hasFullHistory = qaLocalEntitlementRepository.hasEntitlement('FULL_HISTORY')
            const { visible, truncated } = applyHistoryDisplayLimit(state.summaries, hasFullHistory)
            const filtered = visible.filter((summary) => matchesChallengeModeFilter(summary.mode, modeFilter))
            return (
              <div className="flex w-full max-w-sm flex-col gap-3">
                {/* [post-QA統合ラウンド P2-10] 案内テキストのみで実際の購入画面への導線が
                    無かった(購入funnel監査で発見)。タップ可能にする。 */}
                {truncated &&
                  (onOpenPassPaywall ? (
                    <button
                      onClick={() => {
                        sfx.uiTap()
                        onOpenPassPaywall()
                      }}
                      className="w-full rounded-xl bg-amber-500/10 px-3 py-2 text-center text-[11px] font-bold text-amber-300 underline underline-offset-2"
                    >
                      {t.challengeLetter.shared.freeUserHistoryLimitNotice}
                    </button>
                  ) : (
                    <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-center text-[11px] font-bold text-amber-300">
                      {t.challengeLetter.shared.freeUserHistoryLimitNotice}
                    </p>
                  ))}
                {filtered.length === 0 && (
                  <p className="mt-6 text-center text-sm font-bold text-white/40">{t.challengeLetter.shared.filterEmpty}</p>
                )}
                {filtered.map((summary) => (
                  <button
                    key={summary.id}
                    onClick={() => handleOpen(summary.id)}
                    disabled={openingId !== null}
                    className="w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left active:scale-95 disabled:opacity-60"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-black text-white">
                        {t.challengeLetter.sentList.rowTitle(
                          summary.mode === 'endless' ? t.challengeLetter.shared.streakCount(summary.creatorScore) : t.challengeLetter.shared.percentValue(summary.creatorScore),
                        )}
                      </p>
                      <span className="text-[10px] font-bold tracking-widest text-white/40">{describeMode(summary, t)}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-white/40">
                      {t.challengeLetter.sentList.rowStatsLine(summary.challengerCount, summary.attemptCount, summary.clearedCount)}
                    </p>
                  </button>
                ))}
              </div>
            )
          })()}
      </div>
    </div>
  )
}
