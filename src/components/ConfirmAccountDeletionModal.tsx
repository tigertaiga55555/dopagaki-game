import { useT } from '../i18n/LocaleContext'
import { sfx } from '../utils/sound'

interface Props {
  title: string
  body: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/**
 * [post-QA統合ラウンド P4-15] アカウント/デバイス削除の確認モーダル。
 * ConfirmRemoveFriendModal.tsxと同じ並び順（キャンセル/削除の2択）・配色方針だが、
 * こちらは取り消し不可能な操作のため、本文で明示的にその旨を呼び出し元から渡す。
 */
export function ConfirmAccountDeletionModal({ title, body, busy, onConfirm, onCancel }: Props) {
  const t = useT()
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 px-6" onClick={onCancel}>
      <div className="anim-pop w-full max-w-xs rounded-3xl border border-rose-400/30 bg-[#1a0e2e] p-5 text-center" onClick={(e) => e.stopPropagation()}>
        <p className="mb-2 text-sm font-black text-white">{title}</p>
        <p className="mb-4 text-xs leading-relaxed text-white/60">{body}</p>
        <div className="flex gap-2">
          <button
            onClick={() => {
              sfx.uiTap()
              onCancel()
            }}
            className="flex-1 rounded-xl bg-white/10 py-2.5 text-sm font-bold text-white active:scale-95"
          >
            {t.profile.cancelButton}
          </button>
          <button
            onClick={() => {
              sfx.uiTap()
              onConfirm()
            }}
            disabled={busy}
            className="flex-1 rounded-xl bg-rose-500/90 py-2.5 text-sm font-black text-white active:scale-95 disabled:opacity-60"
          >
            {busy ? t.profile.deletionModal.deletingButton : t.profile.deletionModal.confirmButton}
          </button>
        </div>
      </div>
    </div>
  )
}
