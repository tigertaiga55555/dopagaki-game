import { getAchievementDefById } from '../config/achievements'
import { getSecretTheme, getTitleRarityTheme } from '../config/titleRarityTheme'
import { useT } from '../i18n/LocaleContext'
import { sfx } from '../utils/sound'
import type { Dictionary } from '../i18n/dictionary'
import type { TitleDef } from '../types'

interface Props {
  title: TitleDef
  onClose: () => void
}

export interface RankingTitleDetailContent {
  badgeLabel: string
  badgeClass: string
  /** SECRETの場合は常に'???'(実績の達成条件は他プレイヤーには絶対に明かさない)。 */
  description: string
}

/**
 * [称号レアリティ可視化ラウンド] バッジ表示・説明文の中身をレンダリングから切り出した純粋関数。
 * CEO指示「シークレットの場合は実績内容(説明文)だけ他の人からは???に見えるようにする。
 * 称号名はそのまま記載でOK」をテストで確実に固定するため（JSXを描画せずに検証できるよう、
 * このプロジェクトの既存の慣習どおりロジックをコンポーネント外の純粋関数に分離する）。
 */
export function resolveRankingTitleDetailContent(title: TitleDef, t: Dictionary): RankingTitleDetailContent {
  const achievement = getAchievementDefById(title.id)
  const isSecret = achievement?.secret === true

  if (isSecret) {
    const secretTheme = getSecretTheme()
    return {
      badgeLabel: t.titleRarity.secret,
      badgeClass: `${secretTheme.unlockedBorderClass} ${secretTheme.unlockedBackgroundClass} ${secretTheme.unlockedTextClass}`,
      description: '???',
    }
  }

  const rarityTheme = getTitleRarityTheme(title.rarity)
  // [多言語対応ラウンド] achievement/titleは「どのidの称号か」を特定するためだけに引き続き
  // 使い、実際に表示する説明文はそのidをキーにt.achievementText（優先）→t.titleText
  // （フォールバック）→title.description（defそのもの、最終フォールバック）から取る。
  // title.idはTitleDef.idで、常にAchievementIdと同じ文字列値を使う1:1規約
  // (achievements.test.ts)の対象だが型上はTitleId(=string)なので、既存の
  // getAchievementDefByIdと同じ流儀でRecord<string, ...>へキャストする。
  const achievementText = (t.achievementText as Record<string, { description: string } | undefined>)[title.id]
  const titleText = (t.titleText as Record<string, { description: string } | undefined>)[title.id]
  return {
    badgeLabel: t.titleRarity[title.rarity],
    badgeClass: `${rarityTheme.badgeBorderClass} ${rarityTheme.badgeBackgroundClass} ${rarityTheme.badgeTextClass}`,
    description: achievementText?.description ?? titleText?.description ?? title.description,
  }
}

/**
 * ランキング・簡易プロフィールから「他プレイヤーの装備中称号」をタップした際の詳細表示
 * 専用モーダル。components/TitleDetailModal.tsx（自分のProfile/Achievement画面向け。
 * unlockedがfalseだと名称ごと「？？？」に隠し、ACHIEVED/未解除・HINTボタンを持つ）とは
 * あえて分離した——ここで見る相手は定義上既にその称号を装備している（＝解除済み）ため
 * 「未解除」概念はそもそも意味を持たない一方、CEO指示「称号名はそのまま記載でOK、
 * シークレットの場合は実績内容(説明文)だけ他の人からは???に見えるようにする」を満たすには
 * 既存コンポーネントのunlockedフラグを使い回せない（unlocked=trueなら説明文まで見えてしまい、
 * unlocked=falseなら名称まで隠れてしまう——どちらも要求と一致しない）。
 *
 * レアリティ/SECRETバッジの配色はTitleDetailModal.tsx・TitleBadge.tsxと完全に同じ
 * config/titleRarityTheme.tsのテーマを再利用し、見た目の一貫性を保つ。
 */
export function RankingTitleDetailModal({ title, onClose }: Props) {
  const t = useT()
  const { badgeLabel, badgeClass, description } = resolveRankingTitleDetailContent(title, t)
  // [多言語対応ラウンド] 称号名自体もt.titleText（翻訳済み辞書）から取る。titleはidの特定
  // にだけ使い、未翻訳のtitle.nameは辞書に見つからない場合の最終フォールバックに留める。
  const titleName = (t.titleText as Record<string, { name: string } | undefined>)[title.id]?.name ?? title.name

  return (
    <div className="fixed inset-0 z-[97] flex items-center justify-center bg-black/70 px-6" onClick={onClose}>
      <div
        className="anim-pop w-full max-w-xs rounded-3xl border border-white/10 bg-[#1a0e2e] p-6 text-center shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <p className={`mx-auto mb-2 inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-black tracking-widest ${badgeClass}`}>
          {badgeLabel}
        </p>
        <h2 className="mb-1 text-lg font-black text-white">{titleName}</h2>
        {/* [称号レアリティ可視化ラウンド] SECRETは実績内容(達成条件)だけ???に隠す。称号名は常に表示する。 */}
        <p className="mb-5 text-xs leading-relaxed text-white/50">{description}</p>

        <button
          onClick={() => {
            sfx.uiTap()
            onClose()
          }}
          className="w-full rounded-2xl bg-white/10 py-3 text-sm font-black text-white active:scale-95"
        >
          {t.common.close}
        </button>
      </div>
    </div>
  )
}
