/**
 * [多言語対応ラウンド] AchievementScreen.tsx固有のUIクロム文言。実績/称号そのものの
 * name/description/hintはachievementText.ts/titleText.tsが別に担当するため、ここに置くのは
 * この画面にしか出てこない短い付帯文言（バトル系カテゴリの日本語ラベル、称号の装備枠の
 * 短縮ラベル、「装備中（{枠}）」「装備する」ボタン）だけに絞る。
 *
 * [コーディネーター向け統合手順（このコミットではdictionary.ts/locales/*.tsへの配線は
 * 行っていない——作業中の他エージェントとの競合を避けるため）]
 * 1. src/i18n/dictionary.ts に `import type { AchievementScreenDict } from './sections/achievementScreen'`
 *    を追加し、Dictionary interfaceへ `achievementScreen: AchievementScreenDict` を追加する。
 * 2. src/i18n/locales/{ja,en,ko,zh-Hans,zh-Hant,es,pt,id}.ts それぞれに、対応する
 *    `achievementScreen{Ja,En,Ko,ZhHans,ZhHant,Es,Pt,Id}`（src/i18n/sections/achievementScreen.{code}.ts
 *    からexport済み）のimportと、Dictionary実装オブジェクトへの `achievementScreen: achievementScreen{Code},`
 *    フィールド追加を行う。
 * これだけで `tsc --noEmit -p tsconfig.app.json` の
 * 「Property 'achievementScreen' does not exist on type 'Dictionary'」エラー（AchievementScreen.tsx内の
 * t.achievementScreen.* 参照箇所）が解消される。
 */
export interface AchievementScreenDict {
  /** worldBattle/friendBattleカテゴリの実績カードに出す、戦闘モードの短いバッジ文言。 */
  battleModeLabel: {
    worldBattle: string
    friendBattle: string
  }
  /** 装備枠（main/sub1/sub2）の短縮ラベル。「装備中（メイン）」等に使う。 */
  slotShortLabel: {
    main: string
    sub1: string
    sub2: string
  }
  /** 解除済みカードの「装備中（{枠}）」ボタン文言。slotLabelはslotShortLabelの値を渡す。 */
  equippedInSlot: (slotLabel: string) => string
  /** 解除済み・未装備カードの「装備する」ボタン文言。 */
  equipButton: string
}
