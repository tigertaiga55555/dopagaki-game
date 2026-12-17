import { useEffect, useRef, useState } from 'react'
import { NavBar } from '../components/NavBar'
import { getBannerAdBottomSpace } from '../ads/bannerAdSpace'
import { TitleDetailModal } from '../components/TitleDetailModal'
import { TitleSlotPickerModal } from '../components/TitleSlotPickerModal'
import { ACHIEVEMENT_DEFS } from '../config/achievements'
import { ENDLESS_THEME } from '../config/endlessTheme'
import { getSecretTheme, getTitleRarityTheme } from '../config/titleRarityTheme'
import { TITLE_DEFS_BY_ID } from '../config/titles'
import { AchievementQaPanel } from '../dev/AchievementQaPanel'
import { isAchievementQaPanelRequested } from '../dev/overdrivePreview'
import { qaLocalEntitlementRepository } from '../payment/entitlementRepository'
import { getUnlockedAchievements, getUnseenUnlockedAchievementIds, markAllUnlockedAchievementsSeen } from '../utils/achievementStorage'
import { trackTitleEquipped } from '../utils/analytics'
import { equipTitleToSlot, findSlotForTitle, getProfile, unequipTitleFromSlot } from '../utils/profileStorage'
import { useT } from '../i18n/LocaleContext'
import { sfx } from '../utils/sound'
import { syncPublicProfile } from '../utils/publicProfileSync'
import type { AchievementCategory, AchievementId, TitleId } from '../types'
import type { TitleSlot } from '../utils/profileStorage'
import type { Dictionary } from '../i18n/dictionary'

interface Props {
  onBack: () => void
  onHome: () => void
}

/**
 * Ver.6 Phase 10（実績拡張ラウンド）: 画面表示用のタブ区分。データ上のAchievementCategoryは
 * 7種類（dopa/endless/challenge/worldBattle/friendBattle/special/grind）だが、item 20の
 * ユーザー指示どおり画面幅を考慮してworldBattle/friendBattleは1つの「BATTLE」タブへ統合する
 * （カードごとの個別バッジでどちらのモードかは区別できるようにする）。
 */
type FilterTab = 'all' | 'dopa' | 'endless' | 'challenge' | 'battle' | 'special' | 'grind'

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'ALL' },
  { id: 'dopa', label: 'RUSH' },
  { id: 'endless', label: 'ENDLESS' },
  { id: 'challenge', label: 'CHALLENGE' },
  { id: 'battle', label: 'BATTLE' },
  { id: 'special', label: 'SPECIAL' },
  { id: 'grind', label: 'GRIND' },
]

const BATTLE_CATEGORIES: AchievementCategory[] = ['worldBattle', 'friendBattle']

function matchesFilter(category: AchievementCategory, filter: FilterTab): boolean {
  if (filter === 'all') return true
  if (filter === 'battle') return BATTLE_CATEGORIES.includes(category)
  return category === filter
}

/**
 * [多言語対応ラウンド] 旧BATTLE_MODE_LABEL（世界対戦/フレンド対戦の日本語固定文言）を
 * t.achievementScreen.battleModeLabel（新設のachievementScreen.ts section）経由に置き換えた。
 */
function battleModeLabelFor(category: AchievementCategory, t: Dictionary): string | undefined {
  if (category === 'worldBattle') return t.achievementScreen.battleModeLabel.worldBattle
  if (category === 'friendBattle') return t.achievementScreen.battleModeLabel.friendBattle
  return undefined
}

/**
 * Ver.6 Phase 5.1（Achievement拡充）→Ver.6 Phase 10（実績拡張ラウンド、68個化）: 実績一覧画面。
 *
 * 68個へ拡充されたため、タブを7種類（ALL＋6カテゴリ）に増やし、横スクロール可能な1行の
 * タブバーにした（2行に折り返さず、画面幅に収まらない分はスワイプで見せる）。カード自体は
 * 既存の2カラムグリッドのまま踏襲する。
 *
 * 解除済み／未解除が一目で分かる表示にし、未解除でも条件（description）は常に見せる
 * （ユーザー指示：条件を隠す必要はない）——ただしsecret指定の実績（鏡写し・大逆転）だけは、
 * 未解除時に名前・条件を「？？？」に隠す（item 12のユーザー指示）。解除済みの行からだけ、
 * 対応するTitleを装備できる（equipTitleが未解除titleIdをガードするため、このUIからは
 * 物理的に未解除Titleを装備できない）。
 *
 * NEW表示（item 19）: この画面をマウントした瞬間の「まだ確認していない解除済み実績」一覧を
 * 1回だけ取得してstateへ固定し（その後にmarkAllUnlockedAchievementsSeenを呼ぶ）、今回の
 * 訪問中はずっとNEWバッジを表示し続け、次回の訪問からは消える——という最も単純で
 * 「ユーザーが気づけること」を優先した方式にした。
 */
export function AchievementScreen({ onBack, onHome }: Props) {
  const t = useT()
  const [revision, setRevision] = useState(0)
  const [filter, setFilter] = useState<FilterTab>('all')
  // 次フェーズ（item 10）: 実績カードをタップした際に、ProfileScreen.tsxと共通の
  // TitleDetailModalを開く（詳細表示の実装を2重化しない）。
  const [detailId, setDetailId] = useState<AchievementId | null>(null)

  // 次フェーズ（item 19）: タブ行は7個あり390px幅には収まらず横スクロール設計のまま
  // （大規模な再設計はしない——ユーザー指示）。ただし「スクロールできることが分かりにくい」
  // 実機フィードバックに応じ、軽い改善だけを足す——①選択中タブへの自動scrollIntoView、
  // ②右端にフェードを置き「まだ続きがある」ことを視覚的に示す、の2点のみ。
  const tabRowRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const active = tabRowRef.current?.querySelector<HTMLButtonElement>(`[data-tab-id="${filter}"]`)
    active?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [filter])
  const [newIds] = useState<Set<AchievementId>>(() => {
    const unseen = new Set(getUnseenUnlockedAchievementIds())
    markAllUnlockedAchievementsSeen()
    return unseen
  })
  const unlockedMap = getUnlockedAchievements()
  const [profile, setProfile] = useState(() => getProfile())
  const hasPass = qaLocalEntitlementRepository.hasEntitlement('DOPA_PASS')
  /**
   * 次フェーズ（ゲーム機能クローズラウンド、item 72-74）: 「装備する」タップで即装備せず、
   * まずTitleSlotPickerModal（main/sub1/sub2のプレビュー）を見せて枠を選ばせる。
   * pickerTitleId=選択中のTitle（モーダルを開くきっかけになったTitle）。
   */
  const [pickerTitleId, setPickerTitleId] = useState<TitleId | null>(null)

  const unlockedCount = Object.keys(unlockedMap).length
  const visibleDefs = ACHIEVEMENT_DEFS.filter((d) => matchesFilter(d.category, filter))

  function handleEquipToSlot(slot: TitleSlot) {
    if (!pickerTitleId) return
    const result = equipTitleToSlot(pickerTitleId, slot, hasPass)
    if (result.ok) {
      trackTitleEquipped(pickerTitleId)
      setProfile(result.profile)
      setRevision((r) => r + 1)
      // [称号同期不具合修正ラウンド] 装着直後にサーバーへ同期する。syncPublicProfile()は
      // これまでアプリ起動時/ProfileEditScreen保存時/DOPA PASS購入直後の3箇所でしか
      // 呼ばれておらず、この画面での装着変更だけが抜けていた——次回アプリ完全再起動まで
      // サブ称号がサーバーへ届かず、他プラットフォーム/他端末から見ると古い装着状態の
      // ままになる実バグだった(CEO報告により発覚)。
      syncPublicProfile()
    }
    setPickerTitleId(null)
  }

  function handleUnequipSlot(slot: TitleSlot) {
    const next = unequipTitleFromSlot(slot)
    trackTitleEquipped(null)
    syncPublicProfile()
    setProfile(next)
    setRevision((r) => r + 1)
    setPickerTitleId(null)
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-black">
      <NavBar onBack={onBack} onHome={onHome} />

      {/* [第2回post-QA統合ラウンド P0-3] この画面はApp.tsxのAD_SAFE_SCREENSに含まれ、
          iOSで広告非表示(AD_FREE)を持たない間は常設バナーが実際に表示される。85件の
          カードを最後までスクロールした時に末尾のカードがバナーの裏に隠れないよう、
          バナー分の余白を確保する(ads/bannerAdSpace.ts参照)。 */}
      <div className="flex flex-1 flex-col items-center gap-3 px-5 py-4" style={{ paddingBottom: `calc(1rem + ${getBannerAdBottomSpace()})` }}>
        <h1 className="text-lg font-black tracking-widest text-white">ACHIEVEMENT</h1>
        <p className="text-xs font-bold tabular-nums text-white/40">
          {unlockedCount} / {ACHIEVEMENT_DEFS.length}
        </p>

        <div className="relative w-full max-w-sm">
          <div
            ref={tabRowRef}
            className="flex gap-1.5 overflow-x-auto rounded-full bg-white/5 p-1 pr-6"
            style={{ scrollbarWidth: 'none' }}
          >
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                data-tab-id={tab.id}
                onClick={() => {
                  sfx.uiTap()
                  setFilter(tab.id)
                }}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[10px] font-black tracking-widest transition-colors ${
                  filter === tab.id ? 'bg-fuchsia-500/80 text-white' : 'text-white/45'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {/* item 19: まだ右に続きがあることを示す薄いフェード（タップ操作には干渉しない）。 */}
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 rounded-r-full bg-gradient-to-l from-black to-transparent" />
        </div>

        <div key={revision} className="grid w-full max-w-sm grid-cols-2 gap-2">
          {visibleDefs.map((def) => {
            const unlocked = unlockedMap[def.id] !== undefined
            const title = TITLE_DEFS_BY_ID[def.id]
            const equippedSlot = findSlotForTitle(profile, def.id)
            const isEquipped = equippedSlot !== null
            const difficultyTheme = def.endlessDifficulty ? ENDLESS_THEME[def.endlessDifficulty] : null
            const battleModeLabel = battleModeLabelFor(def.category, t)
            const hidden = def.secret && !unlocked
            const isNew = unlocked && newIds.has(def.id)

            /**
             * 次フェーズ（item 117-119、リリース前最終デザインラウンド）: SECRET
             * （鏡写し・大逆転等）は通常rarity体系（COMMON〜MYTHIC）とは完全に別物として
             * 扱う——MYTHICの上ではなく、完全に別の専用テーマ（indigo/紫、MYTHICの暖色の
             * 虹とは被らない）。それ以外はTitleDef.rarity（5段階）をロック中/解放後で
             * 出し分ける。ロック中でも「これはどのrarityっぽいか」が分かる程度に暗い枠色・
             * 背景色だけを見せ、発光・pulseは解放後にだけ出す。
             */
            const isSecret = def.secret === true
            const secretTheme = isSecret ? getSecretTheme() : null
            const rarityTheme = !isSecret && title ? getTitleRarityTheme(title.rarity) : null
            const rarityLabel = isSecret ? t.titleRarity.secret : title ? t.titleRarity[title.rarity] : undefined

            let cardBorderClass: string
            let cardBackgroundClass: string
            let cardGlowClass = ''
            let cardPulseClass = ''
            if (isSecret) {
              cardBorderClass = unlocked ? secretTheme!.unlockedBorderClass : secretTheme!.lockedBorderClass
              cardBackgroundClass = unlocked ? secretTheme!.unlockedBackgroundClass : secretTheme!.lockedBackgroundClass
              if (unlocked) {
                cardGlowClass = secretTheme!.unlockedGlowClass
                cardPulseClass = secretTheme!.unlockedPulseClass
              }
            } else if (rarityTheme) {
              cardBorderClass = unlocked ? rarityTheme.badgeBorderClass : rarityTheme.lockedBorderClass
              // MYTHICのbadgeBorderClassはそれ自体に虹グラデーション背景を含む（TitleBadge.tsxと
              // 同じ定義の再利用）ため、badgeBackgroundClassを重ねて競合させない。
              cardBackgroundClass = unlocked ? (title!.rarity === 'mythic' ? '' : rarityTheme.badgeBackgroundClass) : rarityTheme.lockedBackgroundClass
              if (unlocked) {
                cardGlowClass = rarityTheme.badgeGlowClass
                cardPulseClass = rarityTheme.badgePulseClass
              }
            } else {
              cardBorderClass = unlocked ? 'border-white/20' : 'border-white/10'
              cardBackgroundClass = unlocked ? 'bg-white/10' : 'bg-white/[0.03]'
            }

            return (
              <div
                key={def.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  sfx.uiTap()
                  setDetailId(def.id)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    sfx.uiTap()
                    setDetailId(def.id)
                  }
                }}
                className={`relative flex flex-col gap-1 rounded-2xl border px-3 py-2.5 text-left active:scale-[0.98] ${cardBorderClass} ${cardBackgroundClass} ${cardGlowClass} ${cardPulseClass}`}
              >
                {isNew && (
                  <span className="absolute -right-1.5 -top-1.5 rounded-full bg-rose-500 px-1.5 py-0.5 text-[8px] font-black text-white shadow">
                    NEW
                  </span>
                )}
                <div className="flex items-center justify-between gap-1">
                  <span className="flex min-w-0 items-center gap-1">
                    <span className="shrink-0 text-sm" aria-hidden="true">
                      {unlocked ? (isSecret ? '✨' : title?.rarity === 'mythic' || title?.rarity === 'legendary' ? '👑' : '🏆') : '🔒'}
                    </span>
                    {rarityLabel && (
                      <span
                        className={`shrink-0 truncate rounded-full px-1.5 py-0.5 text-[8px] font-black tracking-widest ${
                          isSecret
                            ? unlocked
                              ? 'bg-indigo-500/20 text-indigo-200'
                              : 'bg-black/40 text-indigo-300/40'
                            : unlocked
                              ? `bg-black/20 ${rarityTheme!.badgeTextClass}`
                              : `bg-black/20 ${rarityTheme!.lockedTextClass}`
                        }`}
                      >
                        {rarityLabel}
                      </span>
                    )}
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    {difficultyTheme && (
                      <span className={`shrink-0 rounded-full bg-white/5 px-1.5 py-0.5 text-[9px] font-black ${difficultyTheme.textClass}`}>
                        {t.endlessPlay.difficultyLabels[difficultyTheme.id]}
                      </span>
                    )}
                    {battleModeLabel && (
                      <span className="shrink-0 rounded-full bg-white/5 px-1.5 py-0.5 text-[9px] font-black text-white/50">{battleModeLabel}</span>
                    )}
                  </span>
                </div>
                <p
                  className={`text-xs font-black leading-tight ${
                    isSecret
                      ? unlocked
                        ? secretTheme!.unlockedTextClass
                        : secretTheme!.lockedTextClass
                      : unlocked
                        ? rarityTheme
                          ? rarityTheme.badgeTextClass
                          : 'text-amber-200'
                        : rarityTheme
                          ? rarityTheme.lockedTextClass
                          : 'text-white/50'
                  }`}
                >
                  {hidden ? '???' : t.achievementText[def.id].name}
                </p>
                <p className="text-[10px] leading-snug text-white/40">{hidden ? '???' : t.achievementText[def.id].description}</p>
                {unlocked && title && (
                  <button
                    onClick={(event) => {
                      event.stopPropagation()
                      sfx.uiTap()
                      setPickerTitleId(title.id)
                    }}
                    className={`mt-1 rounded-full px-2 py-1 text-[10px] font-bold active:scale-95 ${
                      isEquipped ? 'bg-fuchsia-500/30 text-fuchsia-200' : 'bg-white/10 text-white/70'
                    }`}
                  >
                    {isEquipped
                      ? t.achievementScreen.equippedInSlot(t.achievementScreen.slotShortLabel[equippedSlot])
                      : t.achievementScreen.equipButton}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {detailId && <TitleDetailModal achievementId={detailId} unlocked={unlockedMap[detailId] !== undefined} onClose={() => setDetailId(null)} />}
      {pickerTitleId && (
        <TitleSlotPickerModal
          profile={profile}
          hasPass={hasPass}
          pendingTitleId={pickerTitleId}
          onEquip={handleEquipToSlot}
          onUnequip={handleUnequipSlot}
          onClose={() => setPickerTitleId(null)}
        />
      )}
      {isAchievementQaPanelRequested() && <AchievementQaPanel onChange={() => setRevision((r) => r + 1)} />}
    </div>
  )
}
