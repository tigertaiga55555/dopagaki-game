import { useT } from '../i18n/LocaleContext'
import { sfx } from '../utils/sound'

interface Props {
  onClose: () => void
}

/**
 * 次フェーズ（ゲーム機能クローズラウンド、item 100）: 「挑戦状を送る」ボタンの「？」から
 * 開く簡易説明モーダル。ResultScreen.tsx（DOPA RUSH）・EndlessResultScreen.tsx（ENDLESS）の
 * 両方から同じコンポーネントを使う（説明文言を2重実装しない）。閉じるボタンのみ、
 * 長文にしない。
 */
export function ChallengeInfoModal({ onClose }: Props) {
  const t = useT()
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 px-6" onClick={onClose}>
      <div
        className="anim-pop w-full max-w-xs rounded-3xl border border-white/10 bg-[#1a0e2e] p-5 text-center shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="mb-2 text-base font-black text-amber-200">{t.challengeInfoModal.title}</h2>
        <p className="mb-5 text-xs leading-relaxed text-white/60">{t.challengeInfoModal.body}</p>
        <button
          onClick={() => {
            sfx.uiTap()
            onClose()
          }}
          className="w-full rounded-2xl bg-white/10 py-3 text-sm font-black text-white active:scale-95"
        >
          {t.heart.closeButton}
        </button>
      </div>
    </div>
  )
}
