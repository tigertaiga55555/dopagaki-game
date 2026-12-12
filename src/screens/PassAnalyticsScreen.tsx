import { useEffect, useState } from 'react'
import { getBannerAdBottomSpace } from '../ads/bannerAdSpace'
import { NavBar } from '../components/NavBar'
import { fetchBattlePerformance, fetchBattleStats, type BattlePerformanceResponse, type BattleStatsResponse } from '../battle/battleClient'
import { getOrCreatePlayerId } from '../utils/profileStorage'
import { useT } from '../i18n/LocaleContext'
import type { PassDict } from '../i18n/sections/pass'

interface Props {
  onBack: () => void
  onHome: () => void
}

type DecidedByKey = keyof PassDict['analytics']['decidedByLabels']

/**
 * 次フェーズ（DOPA PASS基盤ラウンド、item 28）: PASS限定の詳細分析画面。
 *
 * 誠実な設計方針（ユーザー指示）: 実際に記録されているデータだけを表示する。
 * - 世界対戦の勝敗・平均DOPA%/正答率/COMBO/反応速度・決着理由別勝数は
 *   battle_matches/player_battle_stats（既に本番で記録済みのD1テーブル）から正しく
 *   集計できる、新しい列の追加は不要だった既存データ。
 * - DOPA RUSH/ENDLESSの「1回ごとの履歴」・World Battleの「対戦相手名の履歴」は、
 *   現時点でどこにも記録されていない——これをこの画面のために偽造・推測することは
 *   しない。正直にギャップとして明記し、将来ラウンドでの実装対象として残す。
 */
export function PassAnalyticsScreen({ onBack, onHome }: Props) {
  const t = useT()
  const [stats, setStats] = useState<BattleStatsResponse | null>(null)
  const [performance, setPerformance] = useState<BattlePerformanceResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const playerId = getOrCreatePlayerId()
    Promise.all([fetchBattleStats(playerId), fetchBattlePerformance(playerId)]).then(([s, p]) => {
      setStats(s)
      setPerformance(p)
      setLoading(false)
    })
  }, [])

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-black">
      <NavBar onBack={onBack} onHome={onHome} />

      {/* [第2回post-QA統合ラウンド P0-3] この画面はApp.tsxのAD_SAFE_SCREENSに含まれ、
          iOSで広告非表示(AD_FREE)を持たない間は常設バナーが表示される。バナー分の
          余白を確保する(ads/bannerAdSpace.ts参照)。 */}
      <div className="flex flex-1 flex-col items-center gap-4 px-6 py-4" style={{ paddingBottom: `calc(1rem + ${getBannerAdBottomSpace()})` }}>
        <h1 className="text-lg font-black tracking-widest text-amber-300">{t.pass.analytics.screenTitle}</h1>
        <p className="text-[11px] text-white/40">{t.pass.analytics.scopeNotice}</p>

        {loading && <p className="mt-10 text-sm text-white/40">{t.common.loading}</p>}

        {!loading && stats && (
          <div className="w-full max-w-xs space-y-2 rounded-2xl bg-white/5 px-4 py-4">
            <p className="mb-1 text-[10px] font-black tracking-widest text-white/40">{t.pass.analytics.battleRecordHeading}</p>
            <Row label={t.pass.analytics.wins} value={`${stats.wins}`} />
            <Row label={t.pass.analytics.losses} value={`${stats.losses}`} />
            <Row label={t.pass.analytics.draws} value={`${stats.draws}`} />
            <Row label={t.pass.analytics.currentStreak} value={`${stats.currentStreak}`} />
            <Row label={t.pass.analytics.maxStreak} value={`${stats.maxStreak}`} />
          </div>
        )}

        {!loading && performance && performance.sampleSize > 0 && (
          <>
            <div className="w-full max-w-xs space-y-2 rounded-2xl bg-white/5 px-4 py-4">
              <p className="mb-1 text-[10px] font-black tracking-widest text-white/40">
                {t.pass.analytics.avgPerformanceHeading(performance.sampleSize)}
              </p>
              <Row label={t.pass.analytics.avgFinalDopaPercent} value={`${performance.avgFinalDopaPercent.toFixed(1)}%`} />
              <Row label={t.pass.analytics.avgBaseDopaPercent} value={`${performance.avgBaseDopaPercent.toFixed(1)}%`} />
              <Row label={t.pass.analytics.avgAccuracy} value={`${(performance.avgAccuracy * 100).toFixed(1)}%`} />
              <Row label={t.pass.analytics.avgMaxCombo} value={`${performance.avgMaxCombo.toFixed(1)}`} />
              <Row
                label={t.pass.analytics.avgReactionSpeed}
                value={performance.avgMedianReactionMs === null ? '—' : `${Math.round(performance.avgMedianReactionMs)}ms`}
              />
            </div>

            <div className="w-full max-w-xs space-y-2 rounded-2xl bg-white/5 px-4 py-4">
              <p className="mb-1 text-[10px] font-black tracking-widest text-white/40">{t.pass.analytics.decidedByHeading}</p>
              {Object.entries(performance.winsByDecidedBy)
                .filter(([key]) => key in t.pass.analytics.decidedByLabels)
                .map(([key, value]) => (
                  <Row key={key} label={t.pass.analytics.decidedByLabels[key as DecidedByKey]} value={t.pass.analytics.winsCountLine(value)} />
                ))}
            </div>
          </>
        )}

        {!loading && (!performance || performance.sampleSize === 0) && (
          <p className="mt-4 text-xs text-white/30">{t.pass.analytics.noRecordsYet}</p>
        )}

        <div className="w-full max-w-xs rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <p className="mb-1 text-[10px] font-black tracking-widest text-white/30">{t.pass.analytics.upcomingDataHeading}</p>
          <p className="text-[11px] leading-relaxed text-white/30">
            {t.pass.analytics.upcomingDataBody}
          </p>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-white/60">{label}</span>
      <span className="font-bold tabular-nums text-white">{value}</span>
    </div>
  )
}
