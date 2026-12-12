import { useEffect, useState } from 'react'
import { getBannerAdBottomSpace } from '../ads/bannerAdSpace'
import { NavBar } from '../components/NavBar'
import { ChallengeModeFilterTabs } from '../components/ChallengeModeFilterTabs'
import { resolveAvatarEmoji } from '../config/profileConfig'
import { TITLE_DEFS_BY_ID } from '../config/titles'
import { remoteChallengeDataSource } from '../challenge/remoteChallengeDataSource'
import { getParticipatedChallengeIds } from '../challenge/participatedChallengesStorage'
import { trackChallengeParticipatedListView } from '../utils/analytics'
import { getOrCreatePlayerId } from '../utils/profileStorage'
import { ENDLESS_THEME } from '../config/endlessTheme'
import { countryFlagEmoji } from '../i18n/countryCodes'
import { useT } from '../i18n/LocaleContext'
import type { Dictionary } from '../i18n/dictionary'
import { matchesChallengeModeFilter, type ChallengeModeFilter } from '../utils/challengeModeFilter'
import { applyHistoryDisplayLimit } from '../utils/historyDisplay'
import { qaLocalEntitlementRepository } from '../payment/entitlementRepository'
import { sfx } from '../utils/sound'
import type { ChallengeApiError, ChallengeRecord, ParticipatedChallengeSummary } from '../challenge/types'

interface Props {
  onBack: () => void
  onHome: () => void
  /** Ver.6 Phase 5.4: 一覧の1件を開くと、GET /api/challenges/:idで取得した完全なChallengeRecordを渡す（既存のChallengeHistoryScreenをそのまま再利用する）。 */
  onOpenHistory: (challenge: ChallengeRecord) => void
  /** [post-QA統合ラウンド P2-10] 直近5件制限の案内から、実際にDOPA PASS購入画面へ遷移できるようにする。省略可能。 */
  onOpenPassPaywall?: () => void
}

type LoadState =
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'error'; error: ChallengeApiError }
  | { status: 'ready'; summaries: ParticipatedChallengeSummary[] }

/** Ver.6 Phase 8（ENDLESS Challenge）: 一覧では「ENDLESS EASY/HARD/DANGER」のように難易度まで表示する。 */
function describeMode(summary: ParticipatedChallengeSummary, t: Dictionary): string {
  if (summary.mode === 'endless' && summary.endlessDifficulty) {
    return `ENDLESS ${ENDLESS_THEME[summary.endlessDifficulty].mood}`
  }
  return t.challengeLetter.modeLabel[summary.mode]
}

/**
 * Ver.6 Phase 5.4（実機QA最終修正）: 「参加したChallenge」一覧画面。SentChallengesScreen
 * （自分が作成したChallenge）と対になる、自分が他人のChallengeへ挑戦した履歴の一覧。
 * participatedChallengeIds（localStorageのID一覧のみ）→POST /api/challenges/participated-summaries
 * （一括取得）という順で、Challenge情報本体はローカルへ一切保存しない方針を徹底する
 * （SentChallengesScreenと同じ方針）。
 *
 * 表示する「自分の最新結果」は挑戦者視点のまま（反転しない）——自分の結果を自分の視点で
 * 見るのは当然WIN/LOSEそのままで良い。ホスト視点への反転が必要になるのは、ホストが
 * 自分の送ったChallengeの履歴を見る場合だけ（ChallengeHistoryScreen参照）。
 */
export function ParticipatedChallengesScreen({ onBack, onHome, onOpenHistory, onOpenPassPaywall }: Props) {
  const t = useT()
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [openingId, setOpeningId] = useState<string | null>(null)
  const [modeFilter, setModeFilter] = useState<ChallengeModeFilter>('all')

  useEffect(() => {
    trackChallengeParticipatedListView()
    const ids = getParticipatedChallengeIds()
    if (ids.length === 0) {
      setState({ status: 'empty' })
      return
    }
    let cancelled = false
    const playerId = getOrCreatePlayerId()
    remoteChallengeDataSource.getParticipatedSummaries(ids, playerId).then((res) => {
      if (cancelled) return
      if (res.ok) {
        // サーバーから返った順に依存せず、常に新しい順で表示する。
        setState({ status: 'ready', summaries: [...res.value].sort((a, b) => b.createdAt - a.createdAt) })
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

      <p className="relative z-10 mt-2 text-center text-sm font-black tracking-widest text-white/80">{t.challengeLetter.participatedList.title}</p>

      {/* [第2回post-QA統合ラウンド P0-3] この画面はApp.tsxのAD_SAFE_SCREENSに含まれ、
          iOSで広告非表示(AD_FREE)を持たない間は常設バナーが表示される。リストを
          最後までスクロールした時に末尾が隠れないよう、バナー分の余白を確保する
          (ads/bannerAdSpace.ts参照)。 */}
      <div className="flex flex-1 flex-col items-center gap-3 px-5 py-4" style={{ paddingBottom: `calc(1rem + ${getBannerAdBottomSpace()})` }}>
        {state.status === 'ready' && <ChallengeModeFilterTabs value={modeFilter} onChange={setModeFilter} />}

        {state.status === 'loading' && <p className="mt-10 text-sm font-bold text-white/50">{t.challengeLetter.shared.listLoading}</p>}

        {state.status === 'empty' && (
          <p className="mt-10 text-sm font-bold text-white/40">{t.challengeLetter.participatedList.empty}</p>
        )}

        {state.status === 'error' && <p className="mt-10 text-sm font-bold text-white/60">{t.challengeLetter.shared.listLoadFailed}</p>}

        {state.status === 'ready' &&
          (() => {
            // 次フェーズ（DOPA PASS基盤ラウンド）: SentChallengesScreen.tsxと同じ方針
            // （表示層の制限のみ、ローカルID一覧・D1行は一切切り詰めない）。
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
                {filtered.map((summary) => {
                  const title = summary.creatorEquippedTitle ? TITLE_DEFS_BY_ID[summary.creatorEquippedTitle] : null
                  return (
                    <button
                      key={summary.id}
                      onClick={() => handleOpen(summary.id)}
                      disabled={openingId !== null}
                      className="w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left active:scale-95 disabled:opacity-60"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{resolveAvatarEmoji(summary.creatorIcon)}</span>
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1 truncate text-sm font-black text-white">
                            {summary.creatorCountryCode && (
                              <span className="text-xs leading-none">{countryFlagEmoji(summary.creatorCountryCode)}</span>
                            )}
                            <span className="truncate">{t.challengeLetter.participatedList.rowTitle(summary.creatorNickname)}</span>
                          </p>
                          {title && <p className="truncate text-[10px] font-bold text-fuchsia-300/80">{title.name}</p>}
                        </div>
                        <span className="text-[10px] font-bold tracking-widest text-white/40">{describeMode(summary, t)}</span>
                      </div>
                      <p className="mt-1.5 flex items-center gap-2 text-[11px] text-white/40">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                            summary.myLatestResult === 'win'
                              ? 'bg-amber-400/20 text-amber-300'
                              : summary.myLatestResult === 'draw'
                                ? 'bg-white/15 text-white/70'
                                : 'bg-white/10 text-white/50'
                          }`}
                        >
                          {t.challengeLetter.shared.latestResultLabel(summary.myLatestResult === 'win' ? 'WIN' : summary.myLatestResult === 'draw' ? 'DRAW' : 'LOSE')}
                        </span>
                        <span>{t.challengeLetter.participatedList.rowStatsLine(summary.myAttemptCount)}</span>
                      </p>
                    </button>
                  )
                })}
              </div>
            )
          })()}
      </div>
    </div>
  )
}
