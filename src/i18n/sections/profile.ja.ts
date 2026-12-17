import type { ProfileDict } from './profile'

export const profileJa: ProfileDict = {
  noTitleEquipped: '称号未装備',
  cancelButton: 'キャンセル',
  iconCategoryLabels: {
    neon: 'ネオン系',
    face: '顔',
    animal: '動物',
    game: 'ゲーム',
    fx: 'エフェクト',
  },

  stats: {
    heading: 'プレイヤー記録',
    maxDopaPercent: '最高DOPA%',
    endlessBeginnerBest: 'Endless 初級 BEST',
    endlessIntermediateBest: 'Endless 中級 BEST',
    endlessAdvancedBest: 'Endless 上級 BEST',
    achievementCount: '実績解除数',
    worldBattleWins: '世界対戦 累計勝利数',
    worldBattleWinsCount: (count) => `${count}勝`,
    worldBattleMaxStreak: '世界対戦 最大連勝',
    worldBattleMaxStreakCount: (count) => `${count}連勝`,
  },

  screen: {
    equipPassTitleButton: 'PASS限定Titleを装備する',
    subSlotLabel1: 'サブ1',
    subSlotLabel2: 'サブ2',
    editProfileButton: 'プロフィールを編集',
    accountLinkButton: 'アカウント連携',
    passAnalyticsButton: 'DOPA PASS 詳細分析',
    passPaywallButton: 'DOPA PASSについて見る',
    sentChallengesButton: '作成したChallenge',
    participatedChallengesButton: '参加したChallenge',
    termsLink: '利用規約',
    privacyLink: 'プライバシーポリシー',
    supportLink: 'お問い合わせ',
  },

  edit: {
    heading: 'プロフィール編集',
    nicknameLabel: 'ニックネーム',
    nicknamePlaceholder: 'ニックネーム',
    chooseIconLabel: 'アイコンを選ぶ',
    saveButton: '保存する',
  },

  country: {
    label: '国・地域',
    notSet: '未設定',
    pickerTitle: '国・地域を選択',
    searchPlaceholder: '国・地域名で検索',
    noResults: '一致する国・地域が見つかりません',
    clearOption: '設定しない',
  },

  friendProfile: {
    loading: '読み込み中…',
    loadFailed: 'プロフィールを読み込めませんでした',
    friendBadge: '✓ フレンド',
    requestSentBadge: '申請済み',
    incomingRequestBadge: 'フレンド申請が届いています',
    sendRequestButton: '＋ フレンド申請',
    lastUpdatedLabel: (dateText) => `最後に更新: ${dateText}`,
    removeFriendButton: 'フレンド削除',
    removedMessage: 'フレンドを削除しました',
  },

  account: {
    heading: 'アカウント',
    linkedProvidersHeading: '連携済みのサインイン方法',
    linkedStatusFallback: '連携済み',
    guestExplanation:
      'ゲストとしてプレイ中です。サインインすると、機種変更後もデータを引き継げるようになります（ゲストのままでも全ての機能を引き続き利用できます）。',
    signInComingSoon: 'サインインは近日公開予定です',
    signInFailedWithProvider: (providerLabel) => `${providerLabel}サインインに失敗しました。もう一度お試しください`,
    signInFailedGeneric: 'サインインに失敗しました。もう一度お試しください',
    deletionCompleteMessage: '削除が完了しました。ホームに戻ります',
    deletionFailedMessage: '削除に失敗しました。通信状態を確認し、もう一度お試しください',
    linkedMessage: (providerLabel) => `${providerLabel}を連携しました`,
    alreadyLinkedElsewhereMessage: 'このアカウントは既に別のプレイヤーで使われています',
    linkFailedMessage: '連携に失敗しました。もう一度お試しください',
    signedInMessage: (providerLabel) => `${providerLabel}でサインインしました`,
    dataDeletionHeading: 'データの削除',
    deleteDeviceButton: 'この端末のデータを削除',
    deleteAccountButton: 'アカウントを完全に削除',
    deleteAccountConfirmTitle: 'アカウントを完全に削除しますか？',
    deleteAccountConfirmBody:
      '連携している全ての端末のプレイ記録・実績・Heart・フレンド関係・購入情報の紐付けがサーバーとこの端末の両方から削除され、この端末はサインアウトされます。元に戻せません。(※Apple/Googleでの購入履行記録自体は、Apple/Googleの規約により削除できません。DOPA PASS等の利用権は失われます)',
    deleteDeviceConfirmTitle: 'この端末のデータを削除しますか？',
    deleteDeviceConfirmBody:
      'この端末のプレイ記録・実績・Heart・フレンド関係がサーバーとこの端末の両方から削除されます。他の端末やアカウント本体には影響しません。元に戻せません。',
  },

  deletionModal: {
    confirmButton: '削除する',
    deletingButton: '削除中…',
  },

  removeFriendModal: {
    confirmTitle: (nickname) => `${nickname}をフレンドから削除しますか？`,
    confirmButton: '削除',
  },
}
