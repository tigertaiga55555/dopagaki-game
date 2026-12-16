import type { ProfileDict } from './profile'

export const profileZhHans: ProfileDict = {
  noTitleEquipped: '未装备称号',
  cancelButton: '取消',
  iconCategoryLabels: {
    neon: '霓虹系',
    face: '脸',
    animal: '动物',
    game: '游戏',
    fx: '特效',
  },

  stats: {
    heading: '玩家记录',
    maxDopaPercent: '最高 DOPA%',
    endlessBeginnerBest: 'Endless 初级 BEST',
    endlessIntermediateBest: 'Endless 中级 BEST',
    endlessAdvancedBest: 'Endless 高级 BEST',
    achievementCount: '已解锁成就数',
    worldBattleWins: '世界对战 累计胜场',
    worldBattleWinsCount: (count) => `${count}胜`,
    worldBattleMaxStreak: '世界对战 最高连胜',
    worldBattleMaxStreakCount: (count) => `${count}连胜`,
  },

  screen: {
    equipPassTitleButton: '装备PASS专属称号',
    subSlotLabel1: '副称号1',
    subSlotLabel2: '副称号2',
    editProfileButton: '编辑个人资料',
    accountLinkButton: '账号绑定',
    passAnalyticsButton: 'DOPA PASS 详细分析',
    passPaywallButton: '了解 DOPA PASS',
    sentChallengesButton: '我创建的Challenge',
    participatedChallengesButton: '我参加的Challenge',
    termsLink: '服务条款',
    privacyLink: '隐私政策',
    supportLink: '联系我们',
  },

  edit: {
    heading: '编辑个人资料',
    nicknameLabel: '昵称',
    nicknamePlaceholder: '昵称',
    chooseIconLabel: '选择头像',
    saveButton: '保存',
  },

  country: {
    label: '国家・地区',
    notSet: '未设置',
    pickerTitle: '选择国家・地区',
    searchPlaceholder: '搜索国家或地区名称',
    noResults: '未找到匹配的国家・地区',
    clearOption: '不设置',
  },

  friendProfile: {
    loading: '加载中…',
    loadFailed: '无法加载该资料',
    friendBadge: '✓ 好友',
    requestSentBadge: '已申请',
    incomingRequestBadge: '收到了好友申请',
    sendRequestButton: '＋ 添加好友',
    lastUpdatedLabel: (dateText) => `最近更新：${dateText}`,
    removeFriendButton: '删除好友',
    removedMessage: '已删除好友',
  },

  account: {
    heading: '账号',
    linkedProvidersHeading: '已绑定的登录方式',
    linkedStatusFallback: '已绑定',
    guestExplanation: '你正在以访客身份游玩。登录后即可在更换设备时继续使用你的数据(以访客身份也可以继续使用全部功能)。',
    signInComingSoon: '登录功能即将上线',
    signInFailedWithProvider: (providerLabel) => `${providerLabel}登录失败，请重试`,
    signInFailedGeneric: '登录失败，请重试',
    deletionCompleteMessage: '删除已完成，即将返回主页',
    deletionFailedMessage: '删除失败，请检查网络连接后重试',
    linkedMessage: (providerLabel) => `已绑定${providerLabel}账号`,
    alreadyLinkedElsewhereMessage: '该账号已被其他玩家使用',
    linkFailedMessage: '绑定失败，请重试',
    signedInMessage: (providerLabel) => `已使用${providerLabel}登录`,
    dataDeletionHeading: '数据删除',
    deleteDeviceButton: '删除本设备数据',
    deleteAccountButton: '永久删除账号',
    deleteAccountConfirmTitle: '确定要永久删除账号吗？',
    deleteAccountConfirmBody:
      '所有已绑定设备的游戏记录、成就、Heart、好友关系及购买信息的关联，将同时从服务器和本设备中删除，本设备也会被登出。此操作无法撤销。(※Apple/Google的购买凭证本身依据其条款无法删除，DOPA PASS等权益也将失效)',
    deleteDeviceConfirmTitle: '确定要删除本设备的数据吗？',
    deleteDeviceConfirmBody: '本设备的游戏记录、成就、Heart、好友关系将同时从服务器和本设备中删除。不会影响其他设备或账号本身。此操作无法撤销。',
  },

  deletionModal: {
    confirmButton: '删除',
    deletingButton: '删除中…',
  },

  removeFriendModal: {
    confirmTitle: (nickname) => `确定要将${nickname}从好友中删除吗？`,
    confirmButton: '删除',
  },
}
