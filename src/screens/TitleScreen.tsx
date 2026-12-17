import { useState } from 'react'
import { AdSlot } from '../components/AdSlot'
import { HeartDisplay } from '../components/HeartDisplay'
import { LanguagePickerModal } from '../components/LanguagePickerModal'
import { AD_START_SCREEN, ADS_ENABLED_V6 } from '../config/ads'
import { DOPA_PASS_LAUNCH_CAMPAIGN_PRICE_YEN, daysRemainingInLaunchCampaign, getEffectiveReleaseAtMs, isLaunchCampaignActive } from '../config/dopaPassConfig'
import { HOME_MODES, type HomeModeId } from '../config/homeConfig'
import { AchievementQaPanel } from '../dev/AchievementQaPanel'
import { HeartQaPanel } from '../dev/HeartQaPanel'
import { PassQaPanel } from '../dev/PassQaPanel'
import { isHeartQaPanelRequested, isPassQaPanelRequested } from '../dev/overdrivePreview'
import { useLocale } from '../i18n/LocaleContext'
import { gameDisplayName } from '../i18n/localeCodes'
import { qaLocalEntitlementRepository } from '../payment/entitlementRepository'
import { qaSetHeartCount } from '../utils/heartRepository'
import { sfx } from '../utils/sound'
import { getBestPercent } from '../utils/storage'

interface Props {
  onStart: () => void
  /** Ver.6 Phase 4: Endless難易度選択画面への入口。 */
  onStartEndless: () => void
  /** Ver.6 Phase 6（1対1リアルタイム対戦）: BATTLE（世界対戦・フレンド対戦）への入口。 */
  onStartBattle: () => void
  /** Ver.6 Phase 5: Profile/Achievement/Rankingへのサブ導線。 */
  onOpenProfile: () => void
  onOpenAchievements: () => void
  onOpenRanking: () => void
  /** 次フェーズ（FRIENDS/ナビ刷新ラウンド、item 27）: フレンド一覧への入口。 */
  onOpenFriends: () => void
  /**
   * 次フェーズ（FRIENDS/TABLE/ナビ追加調整ラウンド、item 49）: 届いている友達申請＋
   * ルーム招待の合計数。0より大きい間だけ、FRIENDS入口に小さな未読バッジを出す。
   */
  friendsUnreadCount: number
  /** [post-QA統合ラウンド P2-10] HeartDisplay→HeartDetailModalのDOPA PASS購入導線。 */
  onOpenPassPaywall: () => void
}

/**
 * Ver.6 Phase 7（ホーム画面最終UI改善、実機QA確定）: 3モード（DOPA RUSH/ENDLESS/
 * ONLINE BATTLE）を同格のカードとして並べる構成自体はPhase 6から維持しつつ、
 * 名称・サブコピー・配色をconfig/homeConfig.tsのデータに基づいて描画するよう
 * 書き換えた（英語タイトルを主役にし、その下に短い日本語説明を添える）。
 * Profile/Achievement/Rankingは従来どおり控えめなテキストリンクのまま維持する。
 *
 * 次フェーズ（FRIENDS/TABLE/ナビ追加調整ラウンド、item 49）: 下段のサブ導線は
 * PROFILE/ACHIEVEMENT/RANKINGの3つだけに戻した（前ラウンドでFRIENDSを追加した結果、
 * 390px幅で4項目が収まらずレイアウトが崩れていた）。FRIENDSは代わりに画面上部・
 * 左上（Heart表示が右上にあるのに対して、左右のバランスを取る位置）に、3枚の
 * モードカードより明らかに控えめな小さい入口として独立させた。
 */
export function TitleScreen({
  onStart,
  onStartEndless,
  onStartBattle,
  onOpenProfile,
  onOpenAchievements,
  onOpenRanking,
  onOpenFriends,
  friendsUnreadCount,
  onOpenPassPaywall,
}: Props) {
  const { t, locale } = useLocale()
  const [showLanguagePicker, setShowLanguagePicker] = useState(false)
  const best = getBestPercent()
  // [第2回post-QA統合ラウンド P1-8] CEO指示: ホーム画面にも発売記念キャンペーンの
  // 自然な気づきを置く。ただしこの画面は実機QAで「完璧」と確定済み・変更禁止対象のため、
  // 既存の慎重に調整されたレイアウト(flex比率によるスペーサー・390px幅の行の収まり)には
  // 一切触れない——既存の「自己ベスト」行（条件付きで1行だけ追加される、高さが
  // flex-growではなく自然な行の高さ）と全く同じ場所・同じ挿入パターンに倣い、
  // キャンペーン期間中だけ1行追加するだけに留める（30日経過後は要素ごと消える、
  // 既存のPROFILE/ACHIEVEMENT/RANKING行には絶対に追加しない——この行は以前FRIENDSを
  // 追加した結果390px幅で崩れたため3項目に戻した経緯があり、4項目目を足すと同じ不具合を
  // 再発させる）。
  const nowMs = Date.now()
  const releaseAtMs = getEffectiveReleaseAtMs()
  const passCampaignActive = isLaunchCampaignActive(nowMs, releaseAtMs)
  const passCampaignDaysLeft = daysRemainingInLaunchCampaign(nowMs, releaseAtMs)
  // 次フェーズ（DOPA PASS基盤ラウンド）: PassQaPanelでの切り替えを即座に全PASS依存UIへ
  // 反映させるための再評価トリガー（qaLocalEntitlementRepositoryはlocalStorage読み取りのため
  // Reactのstateではなく、この値を変えて強制的に再読み込みさせる）。
  const [, setPassRevision] = useState(0)
  const hasUnlimitedHeart = qaLocalEntitlementRepository.hasEntitlement('UNLIMITED_HEART')

  const handlers: Record<HomeModeId, () => void> = {
    rush: onStart,
    endless: onStartEndless,
    battle: onStartBattle,
  }

  return (
    <div
      className="flex min-h-dvh flex-col items-center gap-5 px-6 pb-8 text-center"
      style={{ paddingTop: 'calc(env(safe-area-inset-top) + 28px)' }}
    >
      <div className="flex w-full items-start justify-between">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              sfx.uiTap()
              onOpenFriends()
            }}
            className="relative flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white/60 active:scale-95"
            aria-label={t.home.friendsButtonLabel(friendsUnreadCount)}
          >
            <span aria-hidden="true">👥</span>
            <span>FRIENDS</span>
            {friendsUnreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black leading-none text-white"
              >
                {friendsUnreadCount > 9 ? '9+' : friendsUnreadCount}
              </span>
            )}
          </button>
          {/* [多言語対応ラウンド] 地球儀アイコンの言語設定ボタン。既存のFRIENDSピルと同じ高さの
              丸ボタンにし、上段のjustify-between(FRIENDS左/HEART右)というレイアウト比率には
              一切触れず、左側グループ内に1つ追加するだけに留めた(CEO指示「既存のホーム画面の
              デザインやレイアウトを極力維持」)。 */}
          <button
            onClick={() => {
              sfx.uiTap()
              setShowLanguagePicker(true)
            }}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-sm active:scale-95"
            aria-label={t.languagePicker.buttonLabel}
          >
            <span aria-hidden="true">🌐</span>
          </button>
        </div>
        <HeartDisplay unlimited={hasUnlimitedHeart} onOpenPassPaywall={onOpenPassPaywall} />
      </div>
      {showLanguagePicker && <LanguagePickerModal onClose={() => setShowLanguagePicker(false)} />}
      {/* Ver.6 Phase 9（実機QA反映）: 広告（下部100px枠）を非表示にしたことで、タイトル〜
          PROFILE/ACHIEVEMENT/RANKINGのまとまり全体がjustify-centerのままだと画面上寄りに
          見えるようになった。カード自体のサイズ・配色・フォントサイズは一切変えず、
          上下の余白比率だけを変えて「まとまり全体の重心」を少し下へ動かす
          （上スペーサーより下スペーサーを大きくすることで、まとまりは下方向にシフトする）。
          [Phase12] タグライン（見出し下の説明文）を3行→2行へ短縮したことで、見出し＋
          タグラインのブロック自体が短くなった。以前は上スペーサー1つ（flex-[1.6]）だけが
          このブロックの上に伸び縮みし、下（モードカードとの間）は固定gapのみだったため、
          ブロックが短くなるほど上側にだけ余白が偏って見えてしまっていた（実機確認で確認
          済み）。見出し＋タグラインのブロックの前後に均等な伸縮スペーサーを置き、
          「FRIENDS/HEART行とDOPA RUSHボタンの間」という領域の中でこのブロック自体が
          真に上下中央に来るよう修正した（モードカード自体のサイズ・位置・配色は無変更）。 */}
      <div aria-hidden="true" className="flex-[0.45]" />
      {/* [post-QA統合ラウンド P1-5] text-5xl(3rem)は390px基準では1行に収まるが、iPhone SE
          (375px幅)等のより狭い画面では折り返してしまうことが実機相当の375px幅スクリーン
          ショットで判明したため、clamp()で画面幅に応じて縮小させる(375px幅でも1行に
          収まる下限2.25rem〜390px基準の上限3rem)。タイトル文言自体は一切変更していない。 */}
      <h1 className="font-black tracking-tight" style={{ fontSize: 'clamp(2.25rem, 10vw, 3rem)' }}>
        {gameDisplayName(locale)}
      </h1>

      <div className="space-y-2.5 text-lg font-bold leading-relaxed text-white/85">
        {t.home.tagline.map((line) => (
          <p key={line} className="whitespace-pre-line">
            {line}
          </p>
        ))}
      </div>

      {/* [post-QA統合ラウンド P1-5] 以前はここもflex-[0.6]の伸縮スペーサーだったため、
          タグラインが2行へ短縮された後、上下の伸縮スペーサーが余った縦スペースを
          均等に吸収してしまい、タグラインとDOPA RUSHボタンの間が間延びして見えていた
          （実機QAで指摘された箇所）。ここは「画面の余った高さを吸収する」役割を持たせず、
          常に一定の小さな余白にする——余った高さの吸収は、既存どおり一番下の
          flex-[1]スペーサー（QAパネル等の手前）に任せる。 */}
      <div aria-hidden="true" className="h-5" />

      <div className="flex w-full max-w-xs flex-col gap-2.5">
        {HOME_MODES.map((mode) => (
          <button
            key={mode.id}
            onClick={handlers[mode.id]}
            className={`w-full rounded-2xl py-3 text-white transition-transform active:translate-y-1 active:shadow-none ${mode.gradientClass} ${mode.shadowClass}`}
          >
            <span className="flex flex-col items-center gap-0.5">
              <span className="flex items-center gap-1.5">
                <span className="text-xl leading-none" aria-hidden="true">
                  {mode.icon}
                </span>
                <span className="text-xl font-black leading-none tracking-widest">{mode.titleEn}</span>
              </span>
              <span className="text-[11px] font-bold text-white/90">{t.home.modeSub[mode.id]}</span>
            </span>
          </button>
        ))}
      </div>

      {best > 0 && <p className="text-xs text-white/40">{t.home.bestScoreLine(best)}</p>}

      {passCampaignActive && !hasUnlimitedHeart && (
        <button
          onClick={() => {
            sfx.uiTap()
            onOpenPassPaywall()
          }}
          className="text-[11px] font-bold text-amber-300/80 active:text-amber-200"
        >
          {t.home.campaignBanner(DOPA_PASS_LAUNCH_CAMPAIGN_PRICE_YEN, passCampaignDaysLeft)}
        </button>
      )}

      {/* Ver.6 Phase 5: Profile/Achievement/Rankingへのサブ導線。ゲームモード選択の主導線を
          弱めないよう、あくまで控えめな小さいテキストリンク3つに留める
          （アプリの管理画面のような見た目にしない）。 */}
      <div className="mt-1.5 flex items-center gap-4 text-[11px] font-bold text-white/35">
        <button
          onClick={() => {
            sfx.uiTap()
            onOpenProfile()
          }}
          className="flex items-center gap-1 active:text-white/60"
        >
          <span aria-hidden="true">👤</span> PROFILE
        </button>
        <span className="text-white/15">|</span>
        <button
          onClick={() => {
            sfx.uiTap()
            onOpenAchievements()
          }}
          className="flex items-center gap-1 active:text-white/60"
        >
          <span aria-hidden="true">🏆</span> ACHIEVEMENT
        </button>
        <span className="text-white/15">|</span>
        <button
          onClick={() => {
            sfx.uiTap()
            onOpenRanking()
          }}
          className="flex items-center gap-1 active:text-white/60"
        >
          <span aria-hidden="true">📊</span> RANKING
        </button>
      </div>

      {ADS_ENABLED_V6 && (
        <AdSlot adTag={AD_START_SCREEN.tag} width={AD_START_SCREEN.width} height={AD_START_SCREEN.height} label={AD_START_SCREEN.slotName} />
      )}
      <div aria-hidden="true" className="flex-[1]" />
      {isHeartQaPanelRequested() && <HeartQaPanel onSet={(count) => qaSetHeartCount(count)} />}
      {isPassQaPanelRequested() && <PassQaPanel onChange={() => setPassRevision((r) => r + 1)} />}
      {/* 次フェーズ（item 127）: 前ラウンドで実装したAchievement/Title QAパネル
          （AchievementQaPanel.tsx）は?preview=achievementというURLクエリ経由でしか
          開けず、実機Preview上に発見可能な入口が無かった。ここではHeartQaPanel/
          PassQaPanelと同じ__DOPAGAKI_PREVIEW_ENABLED__ガード（Productionビルドでは
          常にfalseになる定数）を直接使い、クエリパラメータなしでHome画面に小さな
          「🔧 QA」入口を常設する。新しいガードロジックは作らず、既存の
          __DOPAGAKI_PREVIEW_ENABLED__と既存のAchievementQaPanel/achievementQaRepository
          をそのまま再利用しているため、Productionでの構造的無効化（ボタン非表示＋
          QA関数自体がno-op）は従来どおり保たれる。 */}
      {__DOPAGAKI_PREVIEW_ENABLED__ && (
        <AchievementQaPanel label="🔧 QA" positionClassName="bottom-16 right-3" onChange={() => setPassRevision((r) => r + 1)} />
      )}
    </div>
  )
}
