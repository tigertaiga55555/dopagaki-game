import type { Dictionary } from './dictionary'
import type { LocaleCode } from './localeCodes'
import { ja } from './locales/ja'
import { en } from './locales/en'
import { ko } from './locales/ko'
import { zhHans } from './locales/zh-Hans'
import { zhHant } from './locales/zh-Hant'
import { es } from './locales/es'
import { pt } from './locales/pt'
import { id } from './locales/id'

/**
 * [多言語対応OGP追加ラウンド] DICTIONARIES本体をLocaleContext.tsx（React/JSX依存、
 * Reactコンポーネント向け）から切り出した、純粋データのみのファイル。
 *
 * worker/（Cloudflare Workersランタイム、React非依存）側からも安全にimportできるようにする
 * のが目的——LocaleContext.tsxをそのままworker側からimportすると、JSXを含むモジュール
 * グラフ全体（Provider実装含む）がWorkerのビルドに巻き込まれてしまう。LocaleContext.tsx側は
 * 後方互換のためこのファイルからDICTIONARIESを re-export するだけにする
 * （既存のimport { DICTIONARIES } from '../i18n/LocaleContext'は一切変更不要）。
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
