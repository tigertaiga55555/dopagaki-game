import { useEffect, useState } from 'react'
import { getBannerAdBottomSpace } from '../ads/bannerAdSpace'
import { NavBar } from '../components/NavBar'
import { resolveAvatarEmoji } from '../config/profileConfig'
import { countryFlagEmoji } from '../i18n/countryCodes'
import { getActiveRoomForHost } from '../battle/privateRoomClient'
import { getOrCreateFriendCode, listFriends, listIncomingFriendRequests, respondToFriendRequest, sendFriendRequest } from '../friends/friendsClient'
import { useLocale } from '../i18n/LocaleContext'
import { sfx } from '../utils/sound'
import type { FriendSummary, IncomingFriendRequest } from '../friends/types'
import type { PresenceSnapshot } from '../presence/presenceTypes'

interface Props {
  onBack: () => void
  onHome: () => void
  playerId: string
  hasPass: boolean
  presenceSnapshot: PresenceSnapshot
  onSubscribePresence: (playerIds: string[]) => void
  onOpenFriendProfile: (playerId: string) => void
  onRequirePass: () => void
  /** 次フェーズ（item 75-77）: 戻り値で成否・理由を返す（トースト表示に使う）。プレゼンス（オンライン状態）はもう一切見ない。 */
  onInviteToExistingRoom: (toPlayerId: string, roomCode: string) => Promise<{ ok: boolean; reason?: string }>
  onCreateRoomAndInvite: (toPlayerId: string) => Promise<{ ok: boolean; reason?: string }>
}

const PRESENCE_LABEL: Record<'online' | 'playing' | 'offline', string> = {
  online: '🟢 ONLINE',
  playing: '⚔️ PLAYING',
  offline: '● OFFLINE',
}
const PRESENCE_CLASS: Record<'online' | 'playing' | 'offline', string> = {
  online: 'text-emerald-300',
  playing: 'text-amber-300',
  offline: 'text-white/35',
}

/**
 * 次フェーズ（FRIENDS/ナビ刷新ラウンド、item 27-31）: フレンド一覧画面。
 * フレンドコードの共有・申請の送信/承認/拒否・一覧（プレゼンス付き）・「ルームに招待」
 * の起点をこの1画面に集約する。
 *
 * ログイン不要の既存方針を維持——フレンドコード自体が「人に共有できる短い識別子」
 * （battle/roomCode.tsと同じ生成方式）であり、メール/パスワードは一切要求しない。
 */
export function FriendsHomeScreen({
  onBack,
  onHome,
  playerId,
  hasPass,
  presenceSnapshot,
  onSubscribePresence,
  onOpenFriendProfile,
  onRequirePass,
  onInviteToExistingRoom,
  onCreateRoomAndInvite,
}: Props) {
  const [myCode, setMyCode] = useState<string | null>(null)
  const [codeInput, setCodeInput] = useState('')
  const [requestMessage, setRequestMessage] = useState<string | null>(null)
  const [incoming, setIncoming] = useState<IncomingFriendRequest[]>([])
  const [friends, setFriends] = useState<FriendSummary[]>([])
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null)
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null)
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null)
  const [invitedIds, setInvitedIds] = useState<Set<string>>(new Set())
  const [inviteToast, setInviteToast] = useState<{ message: string; kind: 'success' | 'error' } | null>(null)
  const { t } = useLocale()

  async function reload() {
    const [code, requests, friendList] = await Promise.all([
      getOrCreateFriendCode(playerId).then((r) => (r.ok ? r.code : null)),
      listIncomingFriendRequests(playerId),
      listFriends(playerId),
    ])
    setMyCode(code)
    setIncoming(requests)
    setFriends(friendList)
    onSubscribePresence(friendList.map((f) => f.playerId))
    if (hasPass) setActiveRoomCode(await getActiveRoomForHost(playerId))
  }

  useEffect(() => {
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleSendRequest() {
    const code = codeInput.trim().toUpperCase()
    if (code.length === 0) return
    setRequestMessage(null)
    const res = await sendFriendRequest(playerId, code)
    if (res.ok) {
      setCodeInput('')
      setRequestMessage(res.status === 'already_friends' ? t.friendsHome.alreadyFriendsMessage : t.friendsHome.requestSentMessage)
      reload()
      return
    }
    const reasonLabel = t.friendsHome.sendRequestErrorReasons as Record<string, string>
    setRequestMessage(reasonLabel[res.reason] ?? t.friendsHome.defaultSendRequestError)
  }

  async function handleRespond(requestId: string, action: 'accept' | 'reject') {
    setBusyRequestId(requestId)
    await respondToFriendRequest(requestId, playerId, action)
    setBusyRequestId(null)
    reload()
  }

  /**
   * 次フェーズ（item 75-77）: 実際に報告されたバグ（オフラインの相手にはボタン自体が
   * 出ず、一生招待できなかった）の修正。プレゼンス状態はもう一切見ない——クリック自体は
   * 常に試行でき、適格性はサーバー側（POST /api/rooms/private/:roomCode/invite）が判断する。
   */
  async function handleInviteClick(friend: FriendSummary) {
    if (!hasPass) {
      onRequirePass()
      return
    }
    setBusyInviteId(friend.playerId)
    const result = activeRoomCode ? await onInviteToExistingRoom(friend.playerId, activeRoomCode) : await onCreateRoomAndInvite(friend.playerId)
    setBusyInviteId(null)
    if (result.ok) {
      setInvitedIds((prev) => new Set(prev).add(friend.playerId))
      setInviteToast({ message: t.friendsHome.invitedSentToast(friend.profile.nickname), kind: 'success' })
    } else {
      const inviteErrorReasons = t.friendsHome.inviteErrorReasons as Record<string, string>
      setInviteToast({ message: inviteErrorReasons[result.reason ?? ''] ?? inviteErrorReasons.not_configured, kind: 'error' })
    }
    setTimeout(() => setInviteToast(null), 2600)
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-black">
      <NavBar onBack={onBack} onHome={onHome} />

      {/* [第2回post-QA統合ラウンド P0-3] この画面はApp.tsxのAD_SAFE_SCREENSに含まれ、
          iOSで広告非表示(AD_FREE)を持たない間は常設バナーが表示される。フレンドリストを
          最後までスクロールした時に末尾が隠れないよう、バナー分の余白を確保する
          (ads/bannerAdSpace.ts参照)。 */}
      <div className="flex flex-1 flex-col items-center gap-5 px-6 py-4" style={{ paddingBottom: `calc(1rem + ${getBannerAdBottomSpace()})` }}>
        <h1 className="text-lg font-black tracking-widest text-white">{t.friendsHome.heading}</h1>

        <div className="w-full max-w-xs space-y-2 rounded-2xl bg-white/5 px-4 py-3 text-center">
          <p className="text-[10px] font-bold tracking-widest text-white/40">{t.friendsHome.yourFriendCodeLabel}</p>
          <p className="text-2xl font-black tracking-[0.2em] text-fuchsia-300">{myCode ?? '----'}</p>
          <p className="text-[10px] text-white/30">{t.friendsHome.shareCodeNote}</p>
        </div>

        <div className="w-full max-w-xs space-y-2">
          <p className="text-[10px] font-black tracking-widest text-white/40">{t.friendsHome.addByCodeLabel}</p>
          <div className="flex gap-2">
            <input
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder={t.friendsHome.roomCodePlaceholder}
              maxLength={10}
              className="flex-1 rounded-xl bg-white/10 px-3 py-2.5 text-center text-lg font-black tracking-[0.15em] text-white outline-none"
            />
            <button
              onClick={() => {
                sfx.uiTap()
                handleSendRequest()
              }}
              className="rounded-xl bg-gradient-to-b from-fuchsia-500 to-purple-600 px-4 text-sm font-black text-white active:scale-95"
            >
              {t.friendsHome.sendRequestButton}
            </button>
          </div>
          {requestMessage && <p className="text-center text-[11px] font-bold text-amber-300">{requestMessage}</p>}
        </div>

        {incoming.length > 0 && (
          <div className="w-full max-w-xs space-y-2">
            <p className="text-[10px] font-black tracking-widest text-white/40">{t.friendsHome.incomingRequestsLabel(incoming.length)}</p>
            {incoming.map((req) => (
              <div key={req.requestId} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
                <span className="text-xl">{resolveAvatarEmoji(req.fromProfile.avatar)}</span>
                <p className="min-w-0 flex-1 truncate text-sm font-black text-white">{req.fromProfile.nickname}</p>
                <button
                  onClick={() => {
                    sfx.uiTap()
                    handleRespond(req.requestId, 'accept')
                  }}
                  disabled={busyRequestId === req.requestId}
                  className="rounded-full bg-emerald-500/80 px-2.5 py-1 text-[11px] font-black text-white active:scale-95 disabled:opacity-50"
                >
                  {t.friendsHome.acceptButton}
                </button>
                <button
                  onClick={() => {
                    sfx.uiTap()
                    handleRespond(req.requestId, 'reject')
                  }}
                  disabled={busyRequestId === req.requestId}
                  className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white/60 active:scale-95 disabled:opacity-50"
                >
                  {t.friendsHome.rejectButton}
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="w-full max-w-xs flex-1 space-y-2">
          <p className="text-[10px] font-black tracking-widest text-white/40">{t.friendsHome.friendsLabel(friends.length)}</p>
          {inviteToast && (
            <p className={`text-center text-[11px] font-bold ${inviteToast.kind === 'success' ? 'text-emerald-300' : 'text-rose-300'}`}>
              {inviteToast.message}
            </p>
          )}
          {friends.length === 0 && <p className="mt-6 text-center text-sm font-bold text-white/40">{t.friendsHome.noFriendsLabel}</p>}
          {friends.map((friend) => {
            const presence = presenceSnapshot[friend.playerId] ?? friend.presence
            const invited = invitedIds.has(friend.playerId)
            return (
              <div key={friend.playerId} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2.5">
                <span className="text-xl">{resolveAvatarEmoji(friend.profile.avatar)}</span>
                <div className="min-w-0 flex-1 text-left">
                  <button
                    onClick={() => {
                      sfx.uiTap()
                      onOpenFriendProfile(friend.playerId)
                    }}
                    className="flex items-center gap-1 truncate text-sm font-black text-white active:opacity-70"
                  >
                    {friend.profile.countryCode && <span className="shrink-0 text-xs leading-none">{countryFlagEmoji(friend.profile.countryCode)}</span>}
                    <span className="truncate">{friend.profile.nickname}</span>
                  </button>
                  <p className={`text-[10px] font-bold ${PRESENCE_CLASS[presence]}`}>{PRESENCE_LABEL[presence]}</p>
                </div>
                <button
                  onClick={() => {
                    sfx.uiTap()
                    onOpenFriendProfile(friend.playerId)
                  }}
                  className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white/70 active:scale-95"
                >
                  {t.friendsHome.profileButton}
                </button>
                {/*
                  次フェーズ（item 75-77）: プレゼンス（オンライン状態）に関わらず常に
                  このボタンを出す——実際に報告されたバグ（オフラインだとボタン自体が
                  消え、一生招待できなかった）の修正。適格性はクリック後、サーバー側が判断する。
                */}
                <button
                  onClick={() => {
                    sfx.uiTap()
                    handleInviteClick(friend)
                  }}
                  disabled={busyInviteId === friend.playerId || invited}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-black active:scale-95 disabled:opacity-50 ${
                    hasPass ? 'bg-fuchsia-500/30 text-fuchsia-200' : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {!hasPass
                    ? t.friendsHome.inviteButtonLabels.locked
                    : invited
                      ? t.friendsHome.inviteButtonLabels.invited
                      : busyInviteId === friend.playerId
                        ? t.friendsHome.inviteButtonLabels.sending
                        : activeRoomCode
                          ? t.friendsHome.inviteButtonLabels.inviteToRoom
                          : t.friendsHome.inviteButtonLabels.createAndInvite}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
