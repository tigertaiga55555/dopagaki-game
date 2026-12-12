import { useEffect, useState } from 'react'
import { DopaPassBadge } from './DopaPassBadge'
import { PassTitleBadge } from './PassTitleBadge'
import { PassTitleDetailModal } from './PassTitleDetailModal'
import { RankingTitleDetailModal } from './RankingTitleDetailModal'
import { TitleBadge } from './TitleBadge'
import { resolveTitleDef } from '../config/titleLabel'
import { countryFlagEmoji } from '../i18n/countryCodes'
import { useT } from '../i18n/LocaleContext'
import { formatRankLabel } from '../ranking/rankDisplay'
import { fetchRankingProfile, type RankingProfileDto } from '../ranking/rankingClient'
import { RANKING_CATEGORIES } from '../utils/rankingRepository'
import { sfx } from '../utils/sound'
import type { RankingCategoryId } from '../types'

interface Props {
  identityKey: string
  nickname: string
  avatarEmoji: string
  countryCode: string | null
  hasDopaPass: boolean
  equippedTitleId: string | null
  rank: number
  value: number
  unit: string
  categoryId: RankingCategoryId
  categoryLabel: string
  onClose: () => void
}

/**
 * [ランキング×プロフィール連携ラウンド2] CEO指示により2段階表示へ拡張。
 *
 * 1段目（既存デザインを維持）: ニックネーム/アイコン/金枠/PASSバッジ/称号/選択カテゴリの
 * 記録・順位をそのまま表示。マウント時にGET /api/ranking/profileを一度だけ叩き、
 * 成功したらそのレスポンス（device/account不整合を解決済みの最新値）で称号・PASS所有を
 * 上書きする。失敗時はタップ時点で既に持っているentryスナップショットのままにする
 * （捏造データを出さない）。
 *
 * 2段目（「その他の記録を見る」）: 全6カテゴリの自己ベスト・順位を一覧表示。
 * プロフィール取得が成功していない場合はボタン自体を出さない（データが無いため）。
 */
export function RankingPlayerProfileModal({
  identityKey,
  nickname,
  avatarEmoji,
  countryCode,
  hasDopaPass,
  equippedTitleId,
  rank,
  value,
  unit,
  categoryId,
  categoryLabel,
  onClose,
}: Props) {
  const t = useT()
  const [profile, setProfile] = useState<RankingProfileDto | null>(null)
  const [tier, setTier] = useState<1 | 2>(1)
  // [称号レアリティ可視化ラウンド] レアリティバッジをタップした際の詳細表示トグル。
  const [showTitleDetail, setShowTitleDetail] = useState(false)

  useEffect(() => {
    void fetchRankingProfile(identityKey).then(setProfile)
  }, [identityKey])

  const resolvedTitleId = profile ? profile.equippedTitleId : equippedTitleId
  const resolvedTitle = resolveTitleDef(resolvedTitleId)
  const resolvedHasDopaPass = profile ? profile.hasDopaPass : hasDopaPass
  const resolvedCountryCode = profile ? profile.countryCode : countryCode

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 px-6" onClick={onClose}>
      <div className="anim-pop w-full max-w-xs rounded-3xl border border-white/10 bg-[#1a0e2e] p-6 text-center" onClick={(e) => e.stopPropagation()}>
        <span
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full border bg-white/5 text-3xl ${
            resolvedHasDopaPass ? 'border-[3px] border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.4)]' : 'border-white/10'
          }`}
        >
          {avatarEmoji}
        </span>

        <p className="mt-3 flex items-center justify-center gap-1.5 truncate text-base font-black text-white">
          {resolvedCountryCode && <span className="text-base leading-none">{countryFlagEmoji(resolvedCountryCode)}</span>}
          {nickname}
        </p>

        {resolvedHasDopaPass && (
          <div className="mt-1.5 flex justify-center">
            <DopaPassBadge compact />
          </div>
        )}

        {/* [称号レアリティ可視化ラウンド] CEO指示によりプレーンテキストから、Profile画面と
            同じレアリティ/SECRETバッジ表示へ変更。タップすると詳細(実績内容)を見られる
            ——SECRETの場合は実績内容だけ???に隠し、称号名はそのまま表示する
            (RankingTitleDetailModal.tsx参照)。 */}
        {resolvedTitle ? (
          <div className="mt-1.5 flex justify-center">
            {resolvedTitle.kind === 'pass' ? (
              <PassTitleBadge title={resolvedTitle.def} onClick={() => setShowTitleDetail(true)} />
            ) : (
              <TitleBadge title={resolvedTitle.def} onClick={() => setShowTitleDetail(true)} />
            )}
          </div>
        ) : (
          <p className="mt-1.5 text-xs font-bold text-fuchsia-300/80">{t.ranking.noTitleSet}</p>
        )}

        {tier === 1 && (
          <>
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <p className="text-[11px] font-bold tracking-widest text-white/40">{categoryLabel}</p>
              {/* [順位表示統一ラウンド] このrankはランキング一覧(同率100位まで全員ランクイン)から
                  タップされた行の値のため、常に100位以内——ただし表示ルールは他箇所と同じ
                  formatRankLabelを通して統一する。 */}
              <p className="mt-1 flex items-baseline justify-center gap-2">
                <span className="text-xl font-black tabular-nums text-amber-300">{formatRankLabel(rank, t.ranking.rankLabelWords)}</span>
                <span className="text-lg font-black tabular-nums text-white">
                  {value}
                  <span className="ml-1 text-sm text-white/50">{unit}</span>
                </span>
              </p>
            </div>

            {profile && (
              <button
                onClick={() => {
                  sfx.uiTap()
                  setTier(2)
                }}
                className="mt-3 w-full rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-bold text-white/70 active:scale-95"
              >
                {t.ranking.viewOtherRecords}
              </button>
            )}
          </>
        )}

        {tier === 2 && profile && (
          <>
            <div className="mt-4 space-y-1.5 text-left">
              {RANKING_CATEGORIES.map((c) => {
                const entry = profile.categories[c.id]
                const isSelected = c.id === categoryId
                return (
                  <div
                    key={c.id}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                      isSelected ? 'border-fuchsia-400/40 bg-fuchsia-500/10' : 'border-white/10 bg-white/5'
                    }`}
                  >
                    <span className="text-[11px] font-bold text-white/60">{t.ranking.categoryLabels[c.id]}</span>
                    {entry && entry.value !== null && entry.rank !== null ? (
                      <span className="flex items-baseline gap-1.5">
                        {/* [順位表示統一ラウンド] 101位以下は「ランク外」。自己ベストの記録自体は表示を続ける。 */}
                        <span className="text-xs font-black tabular-nums text-amber-300">{formatRankLabel(entry.rank, t.ranking.rankLabelWords)}</span>
                        <span className="text-xs font-black tabular-nums text-white">
                          {entry.value}
                          <span className="ml-0.5 text-[10px] text-white/40">{t.ranking.categoryUnits[c.id]}</span>
                        </span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-white/30">{t.ranking.rankLabelWords.unplayed}</span>
                    )}
                  </div>
                )
              })}
            </div>

            <button
              onClick={() => {
                sfx.uiTap()
                setTier(1)
              }}
              className="mt-3 w-full rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-bold text-white/70 active:scale-95"
            >
              ← {t.common.back}
            </button>
          </>
        )}

        <button
          onClick={() => {
            sfx.uiTap()
            onClose()
          }}
          className="mt-3 w-full rounded-xl bg-white/10 py-2.5 text-sm font-bold text-white active:scale-95"
        >
          {t.common.close}
        </button>
      </div>

      {/* [称号レアリティ可視化ラウンド] このモーダル(z-[95])の上に重ねるため、PASS称号側は
          z-indexを明示的に引き上げる。通常称号側(RankingTitleDetailModal)は専用コンポーネント
          なので最初からz-[97]を内蔵している。stopPropagationでラップし、詳細モーダルの
          背景タップが外側のこのモーダル自体のonClose(背景div)まで伝播して2段階同時に
          閉じてしまうのを防ぐ(詳細を閉じても簡易プロフィール自体は開いたままにする)。 */}
      {showTitleDetail && resolvedTitle && (
        <div onClick={(event) => event.stopPropagation()}>
          {resolvedTitle.kind === 'pass' ? (
            <PassTitleDetailModal title={resolvedTitle.def} onClose={() => setShowTitleDetail(false)} zIndexClassName="z-[97]" />
          ) : (
            <RankingTitleDetailModal title={resolvedTitle.def} onClose={() => setShowTitleDetail(false)} />
          )}
        </div>
      )}
    </div>
  )
}
