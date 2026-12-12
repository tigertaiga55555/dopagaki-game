import { getWsOrigin } from '../config/apiOrigin'
import { getWsAuthQueryParam } from '../auth/deviceAuthClient'
import { isPresenceClientMessage } from './presenceTypes'
import type { PresenceClientMessage, PresenceServerMessage } from './presenceTypes'

/**
 * 次フェーズ（FRIENDS/ナビ刷新ラウンド、item 28）: battle/battleClient.ts・
 * battle/privateRoomClient.tsと完全に同じ方針の薄いクライアント層。
 * アプリが開いている間、App.tsxがこの接続を1本だけ張りっぱなしにする
 * （画面遷移ごとに繋ぎ直さない——set_stateメッセージだけで状態を伝える）。
 */
export interface PresenceSocket {
  send(message: PresenceClientMessage): void
  close(): void
}

/**
 * iOS化・認証基盤ラウンド（設計書§5）: トークン取得（getWsAuthQueryParam、非同期）が終わる
 * までWebSocket自体の生成を待つ必要があるが、呼び出し元（App.tsx）は従来通り同期的に
 * PresenceSocketを受け取れる契約を変えない——トークン取得中に来たsend()はpendingへ積み、
 * 実際のsocketが出来てopenした時点でまとめて送る（openイベント前のpending queueと
 * 同じ考え方を、socket生成前の期間にも広げただけ）。
 */
export function connectToPresenceHub(
  playerId: string,
  onMessage: (msg: PresenceServerMessage) => void,
  onClose: () => void,
): PresenceSocket {
  let socket: WebSocket | null = null
  let isOpen = false
  let closed = false
  const pending: PresenceClientMessage[] = []

  getWsAuthQueryParam().then((tokenParam) => {
    if (closed) return
    const url = `${getWsOrigin()}/api/presence/ws?playerId=${encodeURIComponent(playerId)}${tokenParam}`
    socket = new WebSocket(url)
    socket.addEventListener('open', () => {
      isOpen = true
      for (const message of pending) socket!.send(JSON.stringify(message))
      pending.length = 0
    })
    socket.addEventListener('message', (event) => {
      if (typeof event.data !== 'string') return
      let parsed: unknown
      try {
        parsed = JSON.parse(event.data)
      } catch {
        return
      }
      if (typeof parsed !== 'object' || parsed === null || typeof (parsed as { type?: unknown }).type !== 'string') return
      onMessage(parsed as PresenceServerMessage)
    })
    socket.addEventListener('close', onClose)
  })

  return {
    send(message: PresenceClientMessage) {
      if (!isPresenceClientMessage(message)) return
      if (!socket || !isOpen || socket.readyState !== WebSocket.OPEN) {
        pending.push(message)
        return
      }
      socket.send(JSON.stringify(message))
    },
    close() {
      closed = true
      socket?.close()
    },
  }
}
