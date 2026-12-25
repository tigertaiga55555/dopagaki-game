import type { TitleChromeDict } from './titleChrome'

export const titleChromePt: TitleChromeDict = {
  slotLabels:   {
    main: 'Principal',
    sub1: 'Secundário 1',
    sub2: 'Secundário 2',
  },
  slotEquipLabels:   {
    main: 'Equipar no Principal',
    sub1: 'Equipar no Secundário 1',
    sub2: 'Equipar no Secundário 2',
  },
  slotPickerHeading: 'SLOTS DE TITLE',
  slotPickerPrompt: (titleName) => `Em qual slot você quer equipar "${titleName}"?`,
  slotPickerManageNote: 'Veja ou remova o que cada slot tem equipado',
  emptySlotLabel: 'Vazio',
  unequipButton: 'Remover',
  subSlotsPassOnlyNote: 'Os 2 slots secundários são exclusivos do DOPA PASS',
  achievedBadge: '✓ ACHIEVED',
  unachievedBadge: 'Bloqueado',
  passOnlyBadge: 'SOMENTE PASS',
  passTitlePermanentNote: 'Mantido permanentemente (não conta na taxa de conquistas 68/68)',
  unequippedLabel: 'Não equipado',
  quitButtonAriaLabel: 'Sair do jogo e voltar ao início',
}
