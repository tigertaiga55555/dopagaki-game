import type { TitleChromeDict } from './titleChrome'

export const titleChromeZhHans: TitleChromeDict = {
  slotLabels:   {
    main: '主',
    sub1: '副1',
    sub2: '副2',
  },
  slotEquipLabels:   {
    main: '装备到主',
    sub1: '装备到副1',
    sub2: '装备到副2',
  },
  slotPickerHeading: 'TITLE 装备槽',
  slotPickerPrompt: (titleName) => `要将「${titleName}」装备到哪个槽位？`,
  slotPickerManageNote: '可以查看或卸下各槽位的装备',
  emptySlotLabel: '空槽',
  unequipButton: '卸下',
  subSlotsPassOnlyNote: '副槽（剩余2个）仅限DOPA PASS',
  achievedBadge: '✓ ACHIEVED',
  unachievedBadge: '未解锁',
  passOnlyBadge: '仅限PASS',
  passTitlePermanentNote: '永久保留（不计入68/68成就完成率）',
  unequippedLabel: '未装备',
  quitButtonAriaLabel: '退出游戏并返回主页',
}
