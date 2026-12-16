/**
 * [多言語対応ラウンド] Profile領域(プロフィール表示/編集・アカウント連携・削除確認)の
 * 翻訳辞書。stats配下はProfileScreen/FriendProfileScreenの両方から共有される
 * （同じ統計ラベル・同じ勝利数/連勝数の文言規則を使うため）。noTitleEquipped・
 * cancelButtonも同様に複数画面/モーダルから共有する。
 *
 * 数値を含む文言(勝利数・連勝数・プロバイダ名を含む文章・ニックネームを含む確認文)は、
 * 単純な${変数}文字列ではなく関数として持つ——呼び出し側が引数を渡し忘れることも、
 * 文章の構造を言語ごとに壊すこともTypeScript側で防ぐ(dictionary.tsのコメント参照)。
 */
export interface ProfileDict {
  /** ProfileScreen/FriendProfileScreenの両方で、称号未装備時に出すフォールバック文言。 */
  noTitleEquipped: string
  /** この領域の確認モーダル・編集画面バックボタンで共有する「キャンセル」。 */
  cancelButton: string
  /**
   * [i18n再監査ラウンド] ProfileEditScreenのアイコン選択で使う5カテゴリの見出し。
   * config/profileConfig.ts ICON_CATEGORIESのidをキーにする(idは既存avatar.iconIdの
   * 互換性に影響しないため不変、labelだけをこちらの辞書から取る)。
   */
  iconCategoryLabels: Record<'neon' | 'face' | 'animal' | 'game' | 'fx', string>

  /** ProfileScreen/FriendProfileScreenで共有する統計ラベル群。 */
  stats: {
    heading: string
    maxDopaPercent: string
    endlessBeginnerBest: string
    endlessIntermediateBest: string
    endlessAdvancedBest: string
    achievementCount: string
    worldBattleWins: string
    /** 「{n}勝」相当。言語ごとに数の扱い(単数/複数)が異なるため完全な1文の関数にする。 */
    worldBattleWinsCount: (count: number) => string
    worldBattleMaxStreak: string
    /** 「{n}連勝」相当。 */
    worldBattleMaxStreakCount: (count: number) => string
  }

  /** ProfileScreen固有の文言。 */
  screen: {
    equipPassTitleButton: string
    subSlotLabel1: string
    subSlotLabel2: string
    editProfileButton: string
    accountLinkButton: string
    passAnalyticsButton: string
    passPaywallButton: string
    sentChallengesButton: string
    participatedChallengesButton: string
    termsLink: string
    privacyLink: string
    supportLink: string
  }

  /** ProfileEditScreen固有の文言。 */
  edit: {
    heading: string
    nicknameLabel: string
    nicknamePlaceholder: string
    chooseIconLabel: string
    saveButton: string
  }

  /**
   * [国・地域設定ラウンド] ProfileEditScreenの国・地域行 + CountryPickerModal共通文言。
   * 国・地域名自体はi18n/countryCodes.tsのgetCountryDisplayName()がIntl.DisplayNamesから
   * 動的に取得するため、ここでは画面のUIクロム文言だけを持つ。
   */
  country: {
    /** ProfileEditScreenの国・地域行ラベル。 */
    label: string
    /** 未設定時の表示文言。 */
    notSet: string
    /** ピッカーモーダルの見出し。 */
    pickerTitle: string
    /** 検索欄のplaceholder。 */
    searchPlaceholder: string
    /** 検索結果が0件の時の文言。 */
    noResults: string
    /** 「設定しない」選択肢(未設定に戻す)。一覧の先頭に出す。 */
    clearOption: string
  }

  /** FriendProfileScreen固有の文言。 */
  friendProfile: {
    loading: string
    loadFailed: string
    friendBadge: string
    requestSentBadge: string
    incomingRequestBadge: string
    sendRequestButton: string
    /** 「最後に更新: {日付}」相当。日付自体は呼び出し側でフォーマット済みの文字列を渡す。 */
    lastUpdatedLabel: (dateText: string) => string
    removeFriendButton: string
    removedMessage: string
  }

  /** AccountScreen固有の文言。providerLabelはGoogle/Appleのブランド名で、翻訳しない。 */
  account: {
    heading: string
    linkedProvidersHeading: string
    linkedStatusFallback: string
    guestExplanation: string
    signInComingSoon: string
    signInFailedWithProvider: (providerLabel: string) => string
    signInFailedGeneric: string
    deletionCompleteMessage: string
    deletionFailedMessage: string
    linkedMessage: (providerLabel: string) => string
    alreadyLinkedElsewhereMessage: string
    linkFailedMessage: string
    signedInMessage: (providerLabel: string) => string
    dataDeletionHeading: string
    deleteDeviceButton: string
    deleteAccountButton: string
    deleteAccountConfirmTitle: string
    deleteAccountConfirmBody: string
    deleteDeviceConfirmTitle: string
    deleteDeviceConfirmBody: string
  }

  /** ConfirmAccountDeletionModal固有の文言(title/bodyはAccountScreen側から渡される)。 */
  deletionModal: {
    confirmButton: string
    deletingButton: string
  }

  /** ConfirmRemoveFriendModal固有の文言。nicknameはユーザー入力データなので翻訳しない。 */
  removeFriendModal: {
    confirmTitle: (nickname: string) => string
    confirmButton: string
  }
}
