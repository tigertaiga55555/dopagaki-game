/** [i18n再監査ラウンド] 友達と対戦(PrivateRoomHomeScreen/PrivateRoomLobbyScreen)の文言。 */
export interface PrivateRoomDict {
  heading: string
  checkingLabel: string
  returnToHostRoomButton: string
  returnToJoinedRoomButton: string
  persistsNote: string
  createOrJoinOtherButton: string
  enterRoomCodeLabel: string
  roomCodePlaceholder: string
  joinButton: string
  lobbyDescription: string
  createRoomButton: string
  createRoomButtonLocked: string
  joinRoomButton: string
  joinIsFreeNote: string
  createFailedError: string
  invalidCodeError: string
  roomNotFoundError: string
  roomEndedError: string
  roomClosedByHostNotice: string
  roomClosedByTimeoutNotice: string
  connectingLobbyLabel: string
  inviteFriendsButton: string
  membersLabel: (count: number) => string
  tablesLabel: string
  matchHistoryLabel: string
  closeRoomButton: string
  closeRoomConfirmTitle: string
  hostBadge: string
  memberStatsLine: (wins: number, losses: number, draws: number) => string
  disconnectedSuffix: string
  inMatchBadge: string
  waitingBadge: string
  tableHeading: (id: number) => string
  readyCancelButton: string
  readyButton: string
  leaveSeatButton: string
  entryLabel: string
  notReadyBadge: string
  waitingReadyCountLabel: (ready: number) => string
  inviteFriendModalTitle: string
  loadingLabel: string
  noFriendsLabel: string
  invitedSentToast: (nickname: string) => string
  inviteRowLabels: {
    member: string
    invited: string
    full: string
    sending: string
    invite: string
  }
  streakSuffix: (n: number) => string
  errorReasons: Record<'not_host' | 'not_friends' | 'already_member' | 'room_closed' | 'full' | 'self_invite' | 'not_configured', string>
  winnerLabels: { a: string; b: string; draw: string }
}
