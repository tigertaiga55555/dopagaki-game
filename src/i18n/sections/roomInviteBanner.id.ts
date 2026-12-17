import type { RoomInviteBannerDict } from './roomInviteBanner'

export const roomInviteBannerId: RoomInviteBannerDict = {
  fromNicknameLine: (nickname) => `Dari ${nickname}`,
  invitedLine: 'Kamu diundang untuk Bertarung dengan Teman',
  acceptButton: 'Gabung',
  laterButton: 'Nanti',
}
