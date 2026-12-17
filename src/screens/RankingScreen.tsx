import { useCallback, useEffect, useState } from 'react'
import { getBannerAdBottomSpace } from '../ads/bannerAdSpace'
import { NavBar } from '../components/NavBar'
import { RankingPlayerProfileModal } from '../components/RankingPlayerProfileModal'
import { getAchievementDefById } from '../config/achievements'
import { resolveAvatarEmoji } from '../config/profileConfig'
import { countryFlagEmoji } from '../i18n/countryCodes'
import { RANKING_TOP_LIMIT } from '../config/rankingConfig'
import { resolveTitleDef } from '../config/titleLabel'
import { getSecretTheme, getTitleRarityTheme } from '../config/titleRarityTheme'
import { useT } from '../i18n/LocaleContext'
import type { Dictionary } from '../i18n/dictionary'
import { RANKING_CATEGORIES, localRankingDataSource } from '../utils/rankingRepository'
import { formatRankLabel } from '../ranking/rankDisplay'
import { fetchMyRanking, fetchRankingTop, type RankingEntryDto } from '../ranking/rankingClient'
import { trackRankingView } from '../utils/analytics'
import { sfx } from '../utils/sound'
import type { AvatarRef, RankingCategoryId } from '../types'

interface Props {
  onBack: () => void
  onHome: () => void
}

/**
 * [称号レアリティ可視化ラウンド] CEO指示「ランキングから見れる称号もちゃんと凝ったレア度が
 * わかるようにしたい」への対応。一覧の各行は既にタップでRankingPlayerProfileModal（詳細な
 * バッジ＋タップで実績内容を見られる）を開けるため、ここでは行自体に新たなタップ対象を
 * 追加せず、テキスト色をレアリティ/SECRETテーマに合わせるだけに留める(過剰な演出を避ける)。
 *
 * [多言語対応OGP追加ラウンド、実機検証で発見] 以前はresolved.def.name（TITLE_DEFS/
 * PASS_TITLE_DEFSの未翻訳の日本語defソース）をそのまま表示しており、TitleBadge.tsx・
 * SubTitleBadge.tsx・RankingTitleDetailModal.tsxが既に揃って守っている
 * 「t.titleText/t.passTitleText（翻訳済み辞書）経由で表示する」という規約から、この
 * 一覧行だけが外れていた——閲覧者の言語設定に関わらず全プレイヤーの称号名が常に
 * 日本語で表示される実際のバグだった（コードレビューでは文字列リテラルではなく
 * プロパティアクセスのため見つからず、実機確認で初めて気づいた）。TitleSlotPickerModal.tsxの
 * resolveTitleName()と同じ解決ロジックをtパラメータ付きで踏襲する。
 */
export function titleRowDisplay(equippedTitleId: string | null, t: Dictionary): { label: string; colorClass: string } | null {
  const resolved = resolveTitleDef(equippedTitleId)
  if (!resolved) return null
  if (resolved.kind === 'pass') {
    const label = (t.passTitleText as Record<string, { name: string } | undefined>)[resolved.def.id]?.name ?? resolved.def.name
    return { label, colorClass: 'text-amber-200' }
  }
  const label = (t.titleText as Record<string, { name: string } | undefined>)[resolved.def.id]?.name ?? resolved.def.name
  const isSecret = getAchievementDefById(resolved.def.id)?.secret === true
  const colorClass = isSecret ? getSecretTheme().unlockedTextClass : getTitleRarityTheme(resolved.def.rarity).badgeTextClass
  return { label, colorClass }
}

function parseAvatar(avatarJson: string): AvatarRef {
  try {
    const parsed = JSON.parse(avatarJson) as AvatarRef
    return parsed && typeof parsed === 'object' ? parsed : { kind: 'preset', iconId: 'bolt' }
  } catch {
    return { kind: 'preset', iconId: 'bolt' }
  }
}

type TopState = { status: 'loading' } | { status: 'error' } | { status: 'empty' } | { status: 'ready'; entries: RankingEntryDto[] }
type MyState = { status: 'loading' } | { status: 'error' } | { status: 'unplayed' } | { status: 'ready'; value: number; rank: number }

/**
 * [オンラインランキング正式実装] 旧実装（自己ベストのみのローカル表示）を置き換える、
 * サーバー確定の全世界ランキング（上位100件＋自分の順位）。ログイン・DOPA PASS・HEARTの
 * いずれも不要——参加条件・不正対策の詳細はworker/rankingRepository.tsのコメント参照。
 *
 * ローカル自己ベスト（utils/rankingRepository.ts、旧実装がそのまま使っていたもの）は、
 * サーバーからの取得が失敗した場合のフォールバック表示としてだけ残す
 * （オフライン時でも「自分の記録」自体は見えるようにする）。
 */
export function RankingScreen({ onBack, onHome }: Props) {
  const t = useT()
  const [selected, setSelected] = useState<RankingCategoryId>('maxDopaPercent')
  const category = RANKING_CATEGORIES.find((c) => c.id === selected)!
  const [topState, setTopState] = useState<TopState>({ status: 'loading' })
  const [myState, setMyState] = useState<MyState>({ status: 'loading' })
  const [profileEntry, setProfileEntry] = useState<RankingEntryDto | null>(null)

  const load = useCallback((cat: RankingCategoryId) => {
    setTopState({ status: 'loading' })
    setMyState({ status: 'loading' })
    void fetchRankingTop(cat).then((result) => {
      if (!result.ok) return setTopState({ status: 'error' })
      setTopState(result.entries.length > 0 ? { status: 'ready', entries: result.entries } : { status: 'empty' })
    })
    void fetchMyRanking(cat).then((result) => {
      if (!result.ok) return setMyState({ status: 'error' })
      setMyState(result.data.value === null || result.data.rank === null ? { status: 'unplayed' } : { status: 'ready', value: result.data.value, rank: result.data.rank })
    })
  }, [])

  useEffect(() => {
    trackRankingView()
  }, [])

  useEffect(() => {
    load(selected)
  }, [selected, load])

  const localBest = localRankingDataSource.getMyValue(selected)

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-black">
      <NavBar onBack={onBack} onHome={onHome} />

      <div className="flex flex-1 flex-col items-center gap-4 overflow-y-auto px-6 py-4" style={{ paddingBottom: `calc(1rem + ${getBannerAdBottomSpace()})` }}>
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-black tracking-widest text-white">{t.ranking.heading}</h1>
          {/* [順位表示統一ラウンド] CEO指示「ランキング画面に「TOP 100」と明記」。 */}
          <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-black tracking-wider text-amber-300">
            {t.ranking.topBadge(RANKING_TOP_LIMIT)}
          </span>
        </div>

        <div className="grid w-full max-w-xs grid-cols-2 gap-2">
          {RANKING_CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                sfx.uiTap()
                setSelected(c.id)
              }}
              className={`rounded-xl px-2 py-2.5 text-center text-[11px] font-bold leading-tight transition-transform active:scale-95 ${
                selected === c.id ? 'bg-gradient-to-b from-fuchsia-500 to-purple-600 text-white' : 'bg-white/5 text-white/60'
              }`}
            >
              {t.ranking.categoryLabels[c.id]}
            </button>
          ))}
        </div>

        {/* [要件] 自分の順位と自己ベストの固定表示。通信失敗時はローカル自己ベストへフォールバックする。 */}
        <div className="w-full max-w-xs rounded-2xl border border-fuchsia-400/30 bg-fuchsia-500/[0.07] px-5 py-4 text-center">
          <p className="text-[11px] font-bold tracking-widest text-white/40">{t.ranking.myRankSectionTitle(t.ranking.categoryLabels[category.id])}</p>
          {myState.status === 'loading' && <p className="mt-2 text-sm font-bold text-white/40">{t.common.loading}</p>}
          {myState.status === 'error' && (
            <>
              <p className="mt-2 text-sm font-bold text-white/40">{t.common.errorGeneric}</p>
              {localBest !== null && (
                <p className="mt-1 text-xs font-bold text-white/30">{t.ranking.localBestFallback(localBest, t.ranking.categoryUnits[category.id])}</p>
              )}
            </>
          )}
          {/* [順位表示統一ラウンド] 「未プレイの場合は「未プレイ」と表示」に合わせて文言を統一。 */}
          {myState.status === 'unplayed' && <p className="mt-2 text-sm font-bold text-white/40">{t.ranking.rankLabelWords.unplayed}</p>}
          {myState.status === 'ready' && (
            <p className="mt-1 flex items-baseline justify-center gap-2">
              {/* [順位表示統一ラウンド] 101位以下は「ランク外」。それでも自己ベストの記録は表示する。 */}
              <span className="text-2xl font-black tabular-nums text-amber-300">{formatRankLabel(myState.rank, t.ranking.rankLabelWords)}</span>
              <span className="text-lg font-black tabular-nums text-white">
                {myState.value}
                <span className="ml-1 text-sm text-white/50">{t.ranking.categoryUnits[category.id]}</span>
              </span>
            </p>
          )}
        </div>

        <div className="w-full max-w-xs flex-1 rounded-2xl border border-white/10 bg-white/5">
          {topState.status === 'loading' && <p className="px-5 py-8 text-center text-sm font-bold text-white/40">{t.common.loading}</p>}
          {topState.status === 'error' && (
            <div className="px-5 py-8 text-center">
              <p className="text-sm font-bold text-white/40">{t.common.loadFailed}</p>
              <button
                onClick={() => load(selected)}
                className="mt-3 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold text-white/70 active:scale-95"
              >
                {t.common.retry}
              </button>
            </div>
          )}
          {topState.status === 'empty' && <p className="px-5 py-8 text-center text-sm font-bold text-white/40">{t.ranking.empty}</p>}
          {topState.status === 'ready' && (
            <ul className="divide-y divide-white/5">
              {topState.entries.map((entry) => {
                const titleDisplay = titleRowDisplay(entry.equippedTitleId, t)
                const isMe = myState.status === 'ready' && entry.rank === myState.rank && entry.value === myState.value
                return (
                  <li key={`${entry.identityKey}-${entry.rank}`}>
                    <button
                      onClick={() => {
                        sfx.uiTap()
                        setProfileEntry(entry)
                      }}
                      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left active:bg-white/5 ${isMe ? 'bg-fuchsia-500/10' : ''}`}
                    >
                      <span className="w-8 shrink-0 text-right text-sm font-black tabular-nums text-white/60">{entry.rank}</span>
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border bg-white/5 text-lg ${
                          entry.hasDopaPass ? 'border-2 border-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.4)]' : 'border-white/10'
                        }`}
                      >
                        {resolveAvatarEmoji(parseAvatar(entry.avatarJson))}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1 truncate text-sm font-bold text-white">
                          {entry.countryCode && <span className="shrink-0 text-xs leading-none">{countryFlagEmoji(entry.countryCode)}</span>}
                          <span className="truncate">{entry.nickname ?? t.ranking.nicknameNotSet}</span>
                        </span>
                        {titleDisplay && <span className={`block truncate text-[10px] font-bold ${titleDisplay.colorClass}`}>{titleDisplay.label}</span>}
                      </span>
                      <span className="shrink-0 text-sm font-black tabular-nums text-white">
                        {entry.value}
                        <span className="ml-0.5 text-[10px] text-white/40">{t.ranking.categoryUnits[category.id]}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      {profileEntry && (
        <RankingPlayerProfileModal
          identityKey={profileEntry.identityKey}
          nickname={profileEntry.nickname}
          avatarEmoji={resolveAvatarEmoji(parseAvatar(profileEntry.avatarJson))}
          countryCode={profileEntry.countryCode}
          hasDopaPass={profileEntry.hasDopaPass}
          equippedTitleId={profileEntry.equippedTitleId}
          rank={profileEntry.rank}
          value={profileEntry.value}
          unit={t.ranking.categoryUnits[category.id]}
          categoryId={selected}
          categoryLabel={t.ranking.categoryLabels[category.id]}
          onClose={() => setProfileEntry(null)}
        />
      )}
    </div>
  )
}
