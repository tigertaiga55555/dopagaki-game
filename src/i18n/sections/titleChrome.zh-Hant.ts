import type { TitleChromeDict } from './titleChrome'

export const titleChromeZhHant: TitleChromeDict = {
  slotLabels:   {
    main: '主',
    sub1: '副1',
    sub2: '副2',
  },
  slotEquipLabels:   {
    main: '裝備到主',
    sub1: '裝備到副1',
    sub2: '裝備到副2',
  },
  slotPickerHeading: 'TITLE 裝備槽',
  slotPickerPrompt: (titleName) => `要將「${titleName}」裝備到哪個槽位？`,
  slotPickerManageNote: '可以查看或卸下各槽位的裝備',
  emptySlotLabel: '空槽',
  unequipButton: '卸下',
  subSlotsPassOnlyNote: '副槽（剩餘2個）僅限DOPA PASS',
  achievedBadge: '✓ ACHIEVED',
  unachievedBadge: '未解鎖',
  passOnlyBadge: '僅限PASS',
  passTitlePermanentNote: '永久保留（不計入68/68成就完成率）',
  unequippedLabel: '未裝備',
  quitButtonAriaLabel: '退出遊戲並返回主頁',
}
