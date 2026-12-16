import type { TitleChromeDict } from './titleChrome'

export const titleChromeJa: TitleChromeDict = {
  slotLabels:   {
    main: 'メイン',
    sub1: 'サブ1',
    sub2: 'サブ2',
  },
  slotEquipLabels:   {
    main: 'メインに装備',
    sub1: 'サブ1に装備',
    sub2: 'サブ2に装備',
  },
  slotPickerHeading: 'TITLE 装備枠',
  slotPickerPrompt: (titleName) => `「${titleName}」をどの枠に装備しますか？`,
  slotPickerManageNote: '各枠の装備を確認・取り外しできます',
  emptySlotLabel: '空き',
  unequipButton: '外す',
  subSlotsPassOnlyNote: 'サブ枠（あと2つ）はDOPA PASS限定です',
  achievedBadge: '✓ ACHIEVED',
  unachievedBadge: '未解除',
  passOnlyBadge: 'PASS限定',
  passTitlePermanentNote: '永久保持（68/68 実績完了率にはカウントされません）',
  unequippedLabel: '未装備',
  quitButtonAriaLabel: 'ゲームをやめてホームへ戻る',
}
