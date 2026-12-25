import type { TitleChromeDict } from './titleChrome'

export const titleChromeKo: TitleChromeDict = {
  slotLabels:   {
    main: '메인',
    sub1: '서브1',
    sub2: '서브2',
  },
  slotEquipLabels:   {
    main: '메인에 장착',
    sub1: '서브1에 장착',
    sub2: '서브2에 장착',
  },
  slotPickerHeading: 'TITLE 장착 슬롯',
  slotPickerPrompt: (titleName) => `「${titleName}」을(를) 어느 슬롯에 장착하시겠습니까？`,
  slotPickerManageNote: '각 슬롯의 장착 상태를 확인·해제할 수 있습니다',
  emptySlotLabel: '비어 있음',
  unequipButton: '해제',
  subSlotsPassOnlyNote: '서브 슬롯（나머지 2개）은 DOPA PASS 전용입니다',
  achievedBadge: '✓ ACHIEVED',
  unachievedBadge: '미해제',
  passOnlyBadge: 'PASS 전용',
  passTitlePermanentNote: '영구 보유（68/68 실적 완료율에는 포함되지 않습니다）',
  unequippedLabel: '미장착',
  quitButtonAriaLabel: '게임을 그만두고 홈으로 돌아가기',
}
