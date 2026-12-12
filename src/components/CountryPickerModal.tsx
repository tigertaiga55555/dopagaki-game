import { useMemo, useState } from 'react'
import { COUNTRY_CODES, countryFlagEmoji, getCountryDisplayName, type CountryCode } from '../i18n/countryCodes'
import { useLocale } from '../i18n/LocaleContext'
import { sfx } from '../utils/sound'

interface Props {
  /** 現在設定中の国・地域コード。未設定はnull。 */
  value: CountryCode | null
  onSelect: (code: CountryCode | null) => void
  onClose: () => void
}

interface Entry {
  code: CountryCode
  name: string
  flag: string
}

/**
 * [国・地域設定ラウンド] プロフィール編集画面から開く、検索機能付きの国・地域選択モーダル
 * (CEO指示)。ISO 3166-1 alpha-2の全249コードをi18n/countryCodes.tsから取得し、現在の表示
 * 言語(useLocale())でのIntl.DisplayNames表示名を各行に出す——表示言語と国・地域設定は
 * 独立(CEO指示)なので、ここでの一覧の言語は「今見ている画面の言語」に従うだけで、選択
 * 結果そのものには表示言語を一切記録しない(保存されるのはISO codeのみ)。
 *
 * 検索は表示名(現在の言語での名称)とコード自体の両方に部分一致させる——どちらで探しても
 * 見つけられるようにするため(例: 日本語UIでも"JP"や"US"のようなコードで検索したい場合がある)。
 * 一覧の先頭に「設定しない」を常に置く(CEO指示の「初期状態は未設定」「いつでも変更可能」
 * を、一覧からいつでも未設定へ戻せる形で満たす)。
 */
export function CountryPickerModal({ value, onSelect, onClose }: Props) {
  const { locale, t } = useLocale()
  const [query, setQuery] = useState('')

  const entries = useMemo<Entry[]>(() => {
    const collator = new Intl.Collator(locale)
    return COUNTRY_CODES.map((code) => ({ code, name: getCountryDisplayName(code, locale), flag: countryFlagEmoji(code) })).sort((a, b) =>
      collator.compare(a.name, b.name),
    )
  }, [locale])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return entries
    return entries.filter((entry) => entry.name.toLowerCase().includes(q) || entry.code.toLowerCase().includes(q))
  }, [entries, query])

  function choose(code: CountryCode | null) {
    sfx.uiTap()
    onSelect(code)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 px-6" onClick={onClose}>
      <div
        className="anim-pop flex max-h-[80vh] w-full max-w-xs flex-col rounded-3xl border border-white/10 bg-[#1a0e2e] p-5 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="mb-3 text-center text-base font-black text-white">{t.profile.country.pickerTitle}</h2>

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.profile.country.searchPlaceholder}
          className="mb-3 w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-bold text-white outline-none focus:border-fuchsia-400/60"
        />

        <div className="flex-1 space-y-1 overflow-y-auto">
          <button
            onClick={() => choose(null)}
            className={`w-full rounded-xl px-3 py-2.5 text-left text-sm font-bold active:scale-[0.98] ${
              value === null ? 'bg-fuchsia-600 text-white' : 'bg-white/10 text-white/80'
            }`}
          >
            {t.profile.country.clearOption}
          </button>

          {filtered.length === 0 && <p className="px-3 py-6 text-center text-xs font-bold text-white/40">{t.profile.country.noResults}</p>}

          {filtered.map((entry) => (
            <button
              key={entry.code}
              onClick={() => choose(entry.code)}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold active:scale-[0.98] ${
                value === entry.code ? 'bg-fuchsia-600 text-white' : 'bg-white/10 text-white/80'
              }`}
            >
              <span className="text-lg leading-none">{entry.flag}</span>
              <span className="min-w-0 flex-1 truncate">{entry.name}</span>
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
