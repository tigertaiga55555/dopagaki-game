/** [i18n再監査ラウンド] 称号関連の小さなUI部品(TitleSlotPickerModal/TitleDetailModal/PassTitleBadge/PassTitleDetailModal/SubTitleBadge/QuitButton)の文言。 */
export interface TitleChromeDict {
  slotLabels: { main: string; sub1: string; sub2: string }
  slotEquipLabels: { main: string; sub1: string; sub2: string }
  slotPickerHeading: string
  slotPickerPrompt: (titleName: string) => string
  slotPickerManageNote: string
  emptySlotLabel: string
  unequipButton: string
  subSlotsPassOnlyNote: string
  achievedBadge: string
  unachievedBadge: string
  passOnlyBadge: string
  passTitlePermanentNote: string
  unequippedLabel: string
  quitButtonAriaLabel: string
}
