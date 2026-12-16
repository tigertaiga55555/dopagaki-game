import type { TitleChromeDict } from './titleChrome'

export const titleChromeEn: TitleChromeDict = {
  slotLabels:   {
    main: 'Main',
    sub1: 'Sub 1',
    sub2: 'Sub 2',
  },
  slotEquipLabels:   {
    main: 'Equip to Main',
    sub1: 'Equip to Sub 1',
    sub2: 'Equip to Sub 2',
  },
  slotPickerHeading: 'TITLE SLOTS',
  slotPickerPrompt: (titleName) => `Which slot do you want to equip "${titleName}" to?`,
  slotPickerManageNote: 'Check or remove what each slot has equipped',
  emptySlotLabel: 'Empty',
  unequipButton: 'Remove',
  subSlotsPassOnlyNote: 'The 2 sub slots are DOPA PASS only',
  achievedBadge: '✓ ACHIEVED',
  unachievedBadge: 'Locked',
  passOnlyBadge: 'PASS ONLY',
  passTitlePermanentNote: 'Kept permanently (not counted in the 68/68 achievement completion rate)',
  unequippedLabel: 'Not equipped',
  quitButtonAriaLabel: 'Quit the game and return home',
}
