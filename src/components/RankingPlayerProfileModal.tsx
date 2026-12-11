import { DopaPassBadge } from './DopaPassBadge'
import { sfx } from '../utils/sound'

interface Props {
  nickname: string
  avatarEmoji: string
  hasDopaPass: boolean
  titleLabel: string | null
  rank: number
  value: number
  unit: string
  categoryLabel: string
  onClose: () => void
}

/**
 * [ランキング×プロフィール連携ラウンド] CEO指示「ランキングにいるどのユーザーも押したら
 * 簡易プロフィール(称号や記録)を見れるようにする」への対応。
 *
 * FriendProfileScreen.tsxのような全画面プロフィール（自己ベスト全カテゴリ・対戦戦績・
 * 実績解除数などplayer_public_profiles由来の情報）は再利用しない——ranking_best.identity_key
 * はソロ系カテゴリではaccount-linking後に"account:<id>"へ変わり、player_public_profiles
 * （player_id単位）と直接対応しなくなるため、全カテゴリで一貫した本格プロフィール連携は
 * 別途の設計検討が必要（詳細はCEOへの報告で開示）。
 *
 * ここでは既に取得済みのランキング行自体のスナップショット値（nickname/avatar/称号/
 * DOPA PASS所有/この種目の記録・順位）だけを使う軽量モーダルとし、追加のAPI通信や
 * identity解決を一切行わない——未同期データの捏造を避けつつ、指示された「称号や記録」は
 * 確実に満たす。
 */
export function RankingPlayerProfileModal({ nickname, avatarEmoji, hasDopaPass, titleLabel, rank, value, unit, categoryLabel, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 px-6" onClick={onClose}>
      <div className="anim-pop w-full max-w-xs rounded-3xl border border-white/10 bg-[#1a0e2e] p-6 text-center" onClick={(e) => e.stopPropagation()}>
        <span
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full border bg-white/5 text-3xl ${
            hasDopaPass ? 'border-[3px] border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.4)]' : 'border-white/10'
          }`}
        >
          {avatarEmoji}
        </span>

        <p className="mt-3 truncate text-base font-black text-white">{nickname}</p>

        {hasDopaPass && (
          <div className="mt-1.5 flex justify-center">
            <DopaPassBadge compact />
          </div>
        )}

        {titleLabel && <p className="mt-1.5 text-xs font-bold text-fuchsia-300/80">{titleLabel}</p>}

        <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <p className="text-[11px] font-bold tracking-widest text-white/40">{categoryLabel}</p>
          <p className="mt-1 flex items-baseline justify-center gap-2">
            <span className="text-xl font-black tabular-nums text-amber-300">{rank}位</span>
            <span className="text-lg font-black tabular-nums text-white">
              {value}
              <span className="ml-1 text-sm text-white/50">{unit}</span>
            </span>
          </p>
        </div>

        <button
          onClick={() => {
            sfx.uiTap()
            onClose()
          }}
          className="mt-4 w-full rounded-xl bg-white/10 py-2.5 text-sm font-bold text-white active:scale-95"
        >
          閉じる
        </button>
      </div>
    </div>
  )
}
