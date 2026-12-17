import type { ProfileDict } from './profile'

export const profileZhHant: ProfileDict = {
  noTitleEquipped: '未裝備稱號',
  cancelButton: '取消',
  iconCategoryLabels: {
    neon: '霓虹系',
    face: '臉',
    animal: '動物',
    game: '遊戲',
    fx: '特效',
  },

  stats: {
    heading: '玩家紀錄',
    maxDopaPercent: '最高 DOPA%',
    endlessBeginnerBest: 'Endless 初級 BEST',
    endlessIntermediateBest: 'Endless 中級 BEST',
    endlessAdvancedBest: 'Endless 高級 BEST',
    achievementCount: '已解鎖成就數',
    worldBattleWins: '世界對戰 累計勝場',
    worldBattleWinsCount: (count) => `${count}勝`,
    worldBattleMaxStreak: '世界對戰 最高連勝',
    worldBattleMaxStreakCount: (count) => `${count}連勝`,
  },

  screen: {
    equipPassTitleButton: '裝備PASS專屬稱號',
    subSlotLabel1: '副稱號1',
    subSlotLabel2: '副稱號2',
    editProfileButton: '編輯個人資料',
    accountLinkButton: '帳號連結',
    passAnalyticsButton: 'DOPA PASS 詳細分析',
    passPaywallButton: '了解 DOPA PASS',
    sentChallengesButton: '我建立的Challenge',
    participatedChallengesButton: '我參加的Challenge',
    termsLink: '服務條款',
    privacyLink: '隱私權政策',
    supportLink: '聯絡我們',
  },

  edit: {
    heading: '編輯個人資料',
    nicknameLabel: '暱稱',
    nicknamePlaceholder: '暱稱',
    chooseIconLabel: '選擇頭像',
    saveButton: '儲存',
  },

  country: {
    label: '國家・地區',
    notSet: '未設定',
    pickerTitle: '選擇國家・地區',
    searchPlaceholder: '搜尋國家或地區名稱',
    noResults: '找不到符合的國家・地區',
    clearOption: '不設定',
  },

  friendProfile: {
    loading: '載入中…',
    loadFailed: '無法載入該資料',
    friendBadge: '✓ 好友',
    requestSentBadge: '已申請',
    incomingRequestBadge: '收到了好友邀請',
    sendRequestButton: '＋ 新增好友',
    lastUpdatedLabel: (dateText) => `最近更新：${dateText}`,
    removeFriendButton: '刪除好友',
    removedMessage: '已刪除好友',
  },

  account: {
    heading: '帳號',
    linkedProvidersHeading: '已連結的登入方式',
    linkedStatusFallback: '已連結',
    guestExplanation: '你目前以訪客身分遊玩。登入後即可在更換裝置時延續你的資料(以訪客身分仍可繼續使用所有功能)。',
    signInComingSoon: '登入功能即將推出',
    signInFailedWithProvider: (providerLabel) => `${providerLabel}登入失敗，請再試一次`,
    signInFailedGeneric: '登入失敗，請再試一次',
    deletionCompleteMessage: '刪除已完成，即將返回首頁',
    deletionFailedMessage: '刪除失敗，請確認網路連線後再試一次',
    linkedMessage: (providerLabel) => `已連結${providerLabel}帳號`,
    alreadyLinkedElsewhereMessage: '此帳號已被其他玩家使用',
    linkFailedMessage: '連結失敗，請再試一次',
    signedInMessage: (providerLabel) => `已使用${providerLabel}登入`,
    dataDeletionHeading: '資料刪除',
    deleteDeviceButton: '刪除此裝置的資料',
    deleteAccountButton: '永久刪除帳號',
    deleteAccountConfirmTitle: '確定要永久刪除帳號嗎？',
    deleteAccountConfirmBody:
      '所有已連結裝置的遊玩紀錄、成就、Heart、好友關係及購買資訊的綁定，將同時從伺服器與此裝置中刪除，此裝置也會被登出。此操作無法復原。(※Apple/Google的購買憑證本身依其條款無法刪除，DOPA PASS等權益也將失效)',
    deleteDeviceConfirmTitle: '確定要刪除此裝置的資料嗎？',
    deleteDeviceConfirmBody: '此裝置的遊玩紀錄、成就、Heart、好友關係將同時從伺服器與此裝置中刪除。不會影響其他裝置或帳號本身。此操作無法復原。',
  },

  deletionModal: {
    confirmButton: '刪除',
    deletingButton: '刪除中…',
  },

  removeFriendModal: {
    confirmTitle: (nickname) => `確定要將${nickname}從好友中刪除嗎？`,
    confirmButton: '刪除',
  },
}
