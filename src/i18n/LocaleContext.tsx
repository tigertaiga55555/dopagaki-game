import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Dictionary } from './dictionary'
import { gameDisplayName, NATIVE_LOCALE_NAMES, SUPPORTED_LOCALES, type LocaleCode, type LocalePreference } from './localeCodes'
import { ja } from './locales/ja'
import { en } from './locales/en'
import { ko } from './locales/ko'
import { zhHans } from './locales/zh-Hans'
import { zhHant } from './locales/zh-Hant'
import { es } from './locales/es'
import { pt } from './locales/pt'
import { id } from './locales/id'
import { resolveInitialLocale, setStoredLocalePreference } from './localePreference'

/**
 * [i18n再監査ラウンド] Reactコンポーネント外（share/shareResult.ts等の純粋関数）からも
 * 言語ごとの翻訳辞書を直接参照できるようにexportする。useLocale()/useT()はフックが
 * 使える場所専用、こちらはフックを使えない場所専用の入口として併存させる。
 */
export const DICTIONARIES: Record<LocaleCode, Dictionary> = {
  ja,
  en,
  ko,
  'zh-Hans': zhHans,
  'zh-Hant': zhHant,
  es,
  pt,
  id,
}

interface LocaleContextValue {
  locale: LocaleCode
  t: Dictionary
  /** 「端末の言語に合わせる（自動）」を選んだかどうか——言語選択モーダルの選択状態表示に使う。 */
  isAuto: boolean
  /** 言語を切り替える。'auto'を渡すと、以後も端末言語に追従する(localePreference.ts参照)。 */
  setLocale: (preference: LocalePreference) => void
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

/**
 * [多言語対応ラウンド] アプリ全体を1つ覆うProvider。main.tsxでApp全体をラップする。
 *
 * 言語ピッカーはホーム画面にしか置かない設計(CEO指示通りの地球儀アイコン1箇所)のため、
 * プレイ中に言語を切り替える経路自体がUI上に存在しない——「プレイ途中で言語が切り替わり、
 * 出題や判定が壊れることを防止」(CEO指示)は、新たなロック機構を追加するのではなく、
 * この導線設計そのものによって構造的に満たす。
 */
export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>(() => resolveInitialLocale())
  const [preference, setPreferenceState] = useState<LocalePreference>(() => locale)

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      t: DICTIONARIES[locale],
      isAuto: preference === 'auto',
      setLocale: (next) => {
        setStoredLocalePreference(next)
        setPreferenceState(next)
        if (next !== 'auto') {
          setLocaleState(next)
          return
        }
        setLocaleState(resolveInitialLocale())
      },
    }),
    [locale, preference],
  )

  // [海外向け名称ラウンド] index.html静的<title>はJS実行前のクローラー向けデフォルト(日本語)の
  // ままにする(サーバー側ではどの訪問者がどの言語かを事前に知る手段が無いため)が、実際の
  // ブラウザタブに表示されるタイトルは言語切替後に実態へ合わせて更新する。
  useEffect(() => {
    if (typeof document === 'undefined') return
    document.title = `${gameDisplayName(locale)} | ${DICTIONARIES[locale].home.tagline[0]}`
  }, [locale])

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

/** 現在の言語の翻訳辞書・切り替え関数を取得する。LocaleProvider配下でのみ使用可能。 */
export function useLocale(): LocaleContextValue {
  const value = useContext(LocaleContext)
  if (!value) throw new Error('useLocale() must be used within a LocaleProvider')
  return value
}

/** 翻訳辞書だけが欲しい呼び出し元向けの薄いショートカット。 */
export function useT(): Dictionary {
  return useLocale().t
}

export { SUPPORTED_LOCALES, NATIVE_LOCALE_NAMES }
export type { LocaleCode, LocalePreference }
