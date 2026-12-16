/** [i18n再監査ラウンド] フレンド一覧画面(FriendsHomeScreen.tsx)の文言。 */
export interface FriendsHomeDict {
  heading: string
  yourFriendCodeLabel: string
  shareCodeNote: string
  addByCodeLabel: string
  roomCodePlaceholder: string
  sendRequestButton: string
  alreadyFriendsMessage: string
  requestSentMessage: string
  incomingRequestsLabel: (count: number) => string
  acceptButton: string
  rejectButton: string
  friendsLabel: (count: number) => string
  noFriendsLabel: string
  profileButton: string
  invitedSentToast: (nickname: string) => string
  inviteButtonLabels: {
    locked: string
    invited: string
    sending: string
    inviteToRoom: string
    createAndInvite: string
  }
  sendRequestErrorReasons: Record<'invalid_code' | 'self_request' | 'already_friends' | 'already_pending' | 'not_configured', string>
  defaultSendRequestError: string
  inviteErrorReasons: Record<'not_friends' | 'already_member' | 'room_closed' | 'full' | 'self_invite' | 'not_configured', string>
}
