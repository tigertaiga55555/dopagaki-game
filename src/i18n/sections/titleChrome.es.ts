import type { TitleChromeDict } from './titleChrome'

export const titleChromeEs: TitleChromeDict = {
  slotLabels:   {
    main: 'Principal',
    sub1: 'Secundario 1',
    sub2: 'Secundario 2',
  },
  slotEquipLabels:   {
    main: 'Equipar en Principal',
    sub1: 'Equipar en Secundario 1',
    sub2: 'Equipar en Secundario 2',
  },
  slotPickerHeading: 'RANURAS DE TITLE',
  slotPickerPrompt: (titleName) => `¿En qué ranura quieres equipar "${titleName}"?`,
  slotPickerManageNote: 'Revisa o retira lo que tiene equipado cada ranura',
  emptySlotLabel: 'Vacío',
  unequipButton: 'Quitar',
  subSlotsPassOnlyNote: 'Las 2 ranuras secundarias son solo para DOPA PASS',
  achievedBadge: '✓ ACHIEVED',
  unachievedBadge: 'Bloqueado',
  passOnlyBadge: 'SOLO PASS',
  passTitlePermanentNote: 'Se conserva permanentemente (no cuenta en la tasa de logros 68/68)',
  unequippedLabel: 'No equipado',
  quitButtonAriaLabel: 'Salir del juego y volver al inicio',
}
