import type { ProfileDict } from './profile'

export const profileEn: ProfileDict = {
  noTitleEquipped: 'No title equipped',
  cancelButton: 'Cancel',
  iconCategoryLabels: {
    neon: 'Neon',
    face: 'Faces',
    animal: 'Animals',
    game: 'Game',
    fx: 'Effects',
  },

  stats: {
    heading: 'Player Stats',
    maxDopaPercent: 'Best DOPA%',
    endlessBeginnerBest: 'Endless Beginner BEST',
    endlessIntermediateBest: 'Endless Intermediate BEST',
    endlessAdvancedBest: 'Endless Advanced BEST',
    achievementCount: 'Achievements Unlocked',
    worldBattleWins: 'World Battle Total Wins',
    worldBattleWinsCount: (count) => (count === 1 ? `${count} win` : `${count} wins`),
    worldBattleMaxStreak: 'World Battle Best Streak',
    worldBattleMaxStreakCount: (count) => `${count}-win streak`,
  },

  screen: {
    equipPassTitleButton: 'Equip PASS-exclusive title',
    subSlotLabel1: 'Sub 1',
    subSlotLabel2: 'Sub 2',
    editProfileButton: 'Edit Profile',
    accountLinkButton: 'Account Linking',
    passAnalyticsButton: 'DOPA PASS Detailed Analytics',
    passPaywallButton: 'Learn About DOPA PASS',
    sentChallengesButton: 'Challenges Sent',
    participatedChallengesButton: 'Challenges Joined',
    termsLink: 'Terms of Service',
    privacyLink: 'Privacy Policy',
    supportLink: 'Contact Us',
  },

  edit: {
    heading: 'Edit Profile',
    nicknameLabel: 'Nickname',
    nicknamePlaceholder: 'Nickname',
    chooseIconLabel: 'Choose an Icon',
    saveButton: 'Save',
  },

  country: {
    label: 'Country / Region',
    notSet: 'Not set',
    pickerTitle: 'Select Country / Region',
    searchPlaceholder: 'Search by country or region name',
    noResults: 'No matching country or region found',
    clearOption: 'Leave unset',
  },

  friendProfile: {
    loading: 'Loading…',
    loadFailed: "Couldn't load this profile",
    friendBadge: '✓ Friend',
    requestSentBadge: 'Request sent',
    incomingRequestBadge: 'Sent you a friend request',
    sendRequestButton: '+ Add Friend',
    lastUpdatedLabel: (dateText) => `Last updated: ${dateText}`,
    removeFriendButton: 'Remove Friend',
    removedMessage: 'Friend removed',
  },

  account: {
    heading: 'Account',
    linkedProvidersHeading: 'Linked sign-in methods',
    linkedStatusFallback: 'Linked',
    guestExplanation:
      "You're playing as a guest. Sign in to carry your data over when you switch devices (you'll keep full access to every feature even as a guest).",
    signInComingSoon: 'Sign-in is coming soon',
    signInFailedWithProvider: (providerLabel) => `${providerLabel} sign-in failed. Please try again.`,
    signInFailedGeneric: 'Sign-in failed. Please try again.',
    deletionCompleteMessage: 'Deletion complete. Returning to Home.',
    deletionFailedMessage: 'Deletion failed. Please check your connection and try again.',
    linkedMessage: (providerLabel) => `Linked your ${providerLabel} account.`,
    alreadyLinkedElsewhereMessage: 'This account is already linked to another player.',
    linkFailedMessage: 'Linking failed. Please try again.',
    signedInMessage: (providerLabel) => `Signed in with ${providerLabel}.`,
    dataDeletionHeading: 'Data Deletion',
    deleteDeviceButton: "Delete This Device's Data",
    deleteAccountButton: 'Permanently Delete Account',
    deleteAccountConfirmTitle: 'Permanently delete your account?',
    deleteAccountConfirmBody:
      "Play records, achievements, Hearts, friends, and purchase links for all linked devices will be deleted from both the server and this device, and this device will be signed out. This can't be undone. (Note: purchase records held by Apple/Google themselves can't be deleted under their terms. Entitlements such as DOPA PASS will be lost.)",
    deleteDeviceConfirmTitle: "Delete this device's data?",
    deleteDeviceConfirmBody:
      "This device's play records, achievements, Hearts, and friends will be deleted from both the server and this device. Other devices and your account itself are not affected. This can't be undone.",
  },

  deletionModal: {
    confirmButton: 'Delete',
    deletingButton: 'Deleting…',
  },

  removeFriendModal: {
    confirmTitle: (nickname) => `Remove ${nickname} from your friends?`,
    confirmButton: 'Remove',
  },
}
