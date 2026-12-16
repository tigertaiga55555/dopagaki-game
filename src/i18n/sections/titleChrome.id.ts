import type { TitleChromeDict } from './titleChrome'

export const titleChromeId: TitleChromeDict = {
  slotLabels:   {
    main: 'Utama',
    sub1: 'Sub 1',
    sub2: 'Sub 2',
  },
  slotEquipLabels:   {
    main: 'Pasang di Utama',
    sub1: 'Pasang di Sub 1',
    sub2: 'Pasang di Sub 2',
  },
  slotPickerHeading: 'SLOT TITLE',
  slotPickerPrompt: (titleName) => `Mau pasang "${titleName}" di slot mana？`,
  slotPickerManageNote: 'Lihat atau lepas apa yang terpasang di tiap slot',
  emptySlotLabel: 'Kosong',
  unequipButton: 'Lepas',
  subSlotsPassOnlyNote: '2 slot sub khusus untuk DOPA PASS',
  achievedBadge: '✓ ACHIEVED',
  unachievedBadge: 'Terkunci',
  passOnlyBadge: 'KHUSUS PASS',
  passTitlePermanentNote: 'Disimpan permanen (tidak dihitung dalam tingkat penyelesaian 68/68)',
  unequippedLabel: 'Belum dipasang',
  quitButtonAriaLabel: 'Keluar dari game dan kembali ke beranda',
}
