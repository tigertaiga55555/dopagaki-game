import type { ProfileDict } from './profile'

export const profileKo: ProfileDict = {
  noTitleEquipped: '장착한 칭호 없음',
  cancelButton: '취소',
  iconCategoryLabels: {
    neon: '네온 계열',
    face: '얼굴',
    animal: '동물',
    game: '게임',
    fx: '이펙트',
  },

  stats: {
    heading: '플레이어 기록',
    maxDopaPercent: '최고 DOPA%',
    endlessBeginnerBest: 'Endless 초급 BEST',
    endlessIntermediateBest: 'Endless 중급 BEST',
    endlessAdvancedBest: 'Endless 고급 BEST',
    achievementCount: '달성한 업적 수',
    worldBattleWins: '월드 배틀 통산 승리 수',
    worldBattleWinsCount: (count) => `${count}승`,
    worldBattleMaxStreak: '월드 배틀 최대 연승',
    worldBattleMaxStreakCount: (count) => `${count}연승`,
  },

  screen: {
    equipPassTitleButton: 'PASS 전용 타이틀 장착하기',
    subSlotLabel1: '서브 1',
    subSlotLabel2: '서브 2',
    editProfileButton: '프로필 편집',
    accountLinkButton: '계정 연동',
    passAnalyticsButton: 'DOPA PASS 상세 분석',
    passPaywallButton: 'DOPA PASS 자세히 보기',
    sentChallengesButton: '내가 만든 Challenge',
    participatedChallengesButton: '참가한 Challenge',
    termsLink: '이용약관',
    privacyLink: '개인정보처리방침',
    supportLink: '문의하기',
  },

  edit: {
    heading: '프로필 편집',
    nicknameLabel: '닉네임',
    nicknamePlaceholder: '닉네임',
    chooseIconLabel: '아이콘 선택',
    saveButton: '저장하기',
  },

  country: {
    label: '국가・지역',
    notSet: '설정 안 함',
    pickerTitle: '국가・지역 선택',
    searchPlaceholder: '국가・지역 이름으로 검색',
    noResults: '일치하는 국가・지역이 없습니다',
    clearOption: '설정하지 않음',
  },

  friendProfile: {
    loading: '불러오는 중…',
    loadFailed: '프로필을 불러오지 못했습니다',
    friendBadge: '✓ 친구',
    requestSentBadge: '신청함',
    incomingRequestBadge: '친구 신청이 도착했습니다',
    sendRequestButton: '+ 친구 신청',
    lastUpdatedLabel: (dateText) => `마지막 업데이트: ${dateText}`,
    removeFriendButton: '친구 삭제',
    removedMessage: '친구를 삭제했습니다',
  },

  account: {
    heading: '계정',
    linkedProvidersHeading: '연동된 로그인 방법',
    linkedStatusFallback: '연동됨',
    guestExplanation:
      '게스트로 플레이 중입니다. 로그인하면 기기를 변경해도 데이터를 그대로 이어갈 수 있습니다(게스트 상태로도 모든 기능을 계속 이용할 수 있습니다).',
    signInComingSoon: '로그인 기능은 곧 제공될 예정입니다',
    signInFailedWithProvider: (providerLabel) => `${providerLabel} 로그인에 실패했습니다. 다시 시도해 주세요`,
    signInFailedGeneric: '로그인에 실패했습니다. 다시 시도해 주세요',
    deletionCompleteMessage: '삭제가 완료되었습니다. 홈으로 돌아갑니다',
    deletionFailedMessage: '삭제에 실패했습니다. 통신 상태를 확인한 후 다시 시도해 주세요',
    linkedMessage: (providerLabel) => `${providerLabel} 계정을 연동했습니다`,
    alreadyLinkedElsewhereMessage: '이 계정은 이미 다른 플레이어가 사용하고 있습니다',
    linkFailedMessage: '연동에 실패했습니다. 다시 시도해 주세요',
    signedInMessage: (providerLabel) => `${providerLabel}로 로그인했습니다`,
    dataDeletionHeading: '데이터 삭제',
    deleteDeviceButton: '이 기기의 데이터 삭제',
    deleteAccountButton: '계정 완전히 삭제',
    deleteAccountConfirmTitle: '계정을 완전히 삭제하시겠습니까?',
    deleteAccountConfirmBody:
      '연동된 모든 기기의 플레이 기록・업적・Heart・친구 관계・구매 정보 연결이 서버와 이 기기에서 모두 삭제되며, 이 기기는 로그아웃됩니다. 되돌릴 수 없습니다. (※Apple/Google의 구매 이력 자체는 Apple/Google 약관에 따라 삭제할 수 없습니다. DOPA PASS 등의 이용 권한은 사라집니다)',
    deleteDeviceConfirmTitle: '이 기기의 데이터를 삭제하시겠습니까?',
    deleteDeviceConfirmBody:
      '이 기기의 플레이 기록・업적・Heart・친구 관계가 서버와 이 기기에서 모두 삭제됩니다. 다른 기기나 계정 자체에는 영향을 주지 않습니다. 되돌릴 수 없습니다.',
  },

  deletionModal: {
    confirmButton: '삭제하기',
    deletingButton: '삭제 중…',
  },

  removeFriendModal: {
    confirmTitle: (nickname) => `${nickname}님을 친구에서 삭제하시겠습니까?`,
    confirmButton: '삭제',
  },
}
