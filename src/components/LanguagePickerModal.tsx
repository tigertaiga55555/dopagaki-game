import { useLocale, NATIVE_LOCALE_NAMES, SUPPORTED_LOCALES } from '../i18n/LocaleContext'
import { sfx } from '../utils/sound'

interface Props {
  onClose: () => void
}

/**
 * [多言語対応ラウンド] ホーム画面の地球儀アイコンから開く言語選択モーダル。
 * 言語名はそれぞれの言語自身の表記(CEO指示)。「端末の言語に合わせる（自動）」を
 * 一覧の先頭に置き、現在選択中の項目を視覚的にハイライトする。選択すると即座に
 * useLocale().setLocale()がcontextを更新するため、このモーダルを閉じるだけで
 * 全画面の表示言語が再起動不要で切り替わる(CEO指示)。
 */
export function LanguagePickerModal({ onClose }: Props) {
  const { locale, isAuto, setLocale, t } = useLocale()

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 px-6" onClick={onClose}>
      <div className="w-full max-w-xs rounded-2xl bg-neutral-900 p-5 text-white" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-3 text-center text-base font-black">{t.languagePicker.title}</h2>
        <div className="flex max-h-[60vh] flex-col gap-1.5 overflow-y-auto">
          <button
            onClick={() => {
              sfx.uiTap()
              setLocale('auto')
              onClose()
            }}
            className={`rounded-xl px-3 py-2.5 text-left text-sm font-bold active:scale-[0.98] ${isAuto ? 'bg-fuchsia-600 text-white' : 'bg-white/10 text-white/80'}`}
          >
            {t.languagePicker.autoOption}
          </button>
          {SUPPORTED_LOCALES.map((code) => (
            <button
              key={code}
              onClick={() => {
                sfx.uiTap()
                setLocale(code)
                onClose()
              }}
              className={`rounded-xl px-3 py-2.5 text-left text-sm font-bold active:scale-[0.98] ${!isAuto && locale === code ? 'bg-fuchsia-600 text-white' : 'bg-white/10 text-white/80'}`}
            >
              {NATIVE_LOCALE_NAMES[code]}
            </button>
          ))}
        </div>
        <button onClick={onClose} className="mt-3 w-full rounded-xl bg-white/5 py-2 text-sm font-bold text-white/60 active:text-white/90">
          {t.common.close}
        </button>
      </div>
    </div>
  )
}
