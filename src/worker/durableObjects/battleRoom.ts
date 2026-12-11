import {
  addPlayer,
  applyDisconnect,
  applyForfeit,
  buildCountdownPayloadFor,
  createRoom,
  decideStartIfReady,
  finalizeEndlessResult,
  finalizeResult,
  getOpponentOf,
  getPlayer,
  isDisconnectTimedOut,
  markReady,
  submitAnswer,
  submitEndlessFinished,
  submitEndlessProgress,
  submitFinished,
  type BattleRoomState,
} from '../../battle/battleRoomEngine'
import { isBattleClientMessage, type BattleFormat, type BattleOpponentProfile, type BattleServerMessage, type BattleWinner } from '../../battle/types'
import { createD1BattleRepository } from '../battleRepository'
import { verifyWsOwnership } from '../auth'
import type { ChallengeProblemSetItem } from '../../challenge/types'

/**
 * Ver.6 Phase 6（1対1リアルタイム対戦）: 1試合ぶんのリアルタイム状態を管理するDurable
 * Object。世界対戦・フレンド対戦の両方がこの同じクラス・同じ状態機械を使う
 * （モードごとの二重実装は禁止、というユーザー指示）。実際の状態遷移・検証ロジックは
 * battle/battleRoomEngine.ts（純粋関数）に委譲し、このクラスはWebSocket Hibernation
 * API・ctx.storage・D1永続化との接続だけを担当する。
 */
const ROOM_STATE_KEY = 'roomState'
/** 次フェーズ（item 15 PRIVATE ROOM）: notifyPrivateRoomCodeの永続先。pure engineのBattleRoomStateには含めない（DOラッパー層の関心事）。 */
const NOTIFY_PRIVATE_ROOM_KEY = 'notifyPrivateRoomCode'
const COUNTDOWN_MS = 3000
const DISCONNECT_GRACE_MS = 5000
/** countdown決定直後の初回送信から、安全網としての再送までの遅延（COUNTDOWN_MSより十分短い）。 */
const COUNTDOWN_RESEND_SAFETY_NET_MS = 500

interface SocketAttachment {
  playerId: string
}

interface CreateBody {
  mode: 'world' | 'friend'
  roomCode: string | null
  problemSet: ChallengeProblemSetItem[]
  players: { playerId: string; profile: BattleOpponentProfile }[]
  /**
   * 次フェーズ（DOPA PASS基盤ラウンド、item 15）: PRIVATE ROOMのENDLESS対戦専用。
   * 省略時は既存のNORMAL形式（World/Friend Battleと完全に同一の挙動、後方互換）。
   */
  battleType?: BattleFormat
  /**
   * 次フェーズ（item 15 PRIVATE ROOM）: このマッチがPrivateRoom DOから生成された場合、
   * そのPrivateRoomのroomCode（= idFromNameのキー）。試合終了時、D1永続化より前に
   * （item 34のctx.storage.deleteAll()より前に）このPrivateRoom DOへ結果を通知する
   * ——クライアント報告ではなくDO間のサーバー間通信だけで room-scoped統計を確定させる
   * ため、WorldBattleのD1統計と同じ「サーバー権威」の原則をPRIVATE ROOMの簡易戦績にも
   * 適用できる。省略時（World/Friend Battle）は何も通知しない。
   */
  notifyPrivateRoomCode?: string
  /**
   * 次フェーズ（item 15 PRIVATE ROOM、実機/E2Eで発見した不整合の修正）: 省略時はこのDO内部で
   * 新規にcrypto.randomUUID()を生成する（既存のWorld/Friend Battleの挙動、後方互換——
   * これらはmatchIdを外部の何かと比較する必要が無く、単なる内部ラベルに過ぎないため）。
   * PRIVATE ROOMはこのDO自身をidFromName(matchId)で既に外部から特定のIDで直接アドレス
   * 指定しているため、notifyPrivateRoomIfAnyで報告するmatchId（PrivateRoom側の
   * activeMatch.matchIdと比較される）が、DOを呼び出す際に使った外部のIDと完全に一致して
   * いなければならない——ここを省略してcrypto.randomUUID()で内部的に再生成すると、
   * PrivateRoom側が待っているmatchIdと食い違い、applyMatchResultが常にno-opになる
   * （実際にPlaywright E2Eで再現した不具合）。
   */
  matchId?: string
}

export class BattleRoom implements DurableObject {
  private readonly ctx: DurableObjectState
  private readonly env: Env

  constructor(ctx: DurableObjectState, env: Env) {
    this.ctx = ctx
    this.env = env
  }

  private async loadState(): Promise<BattleRoomState | null> {
    return (await this.ctx.storage.get<BattleRoomState>(ROOM_STATE_KEY)) ?? null
  }

  private async saveState(state: BattleRoomState): Promise<void> {
    await this.ctx.storage.put(ROOM_STATE_KEY, state)
  }

  private socketFor(playerId: string): WebSocket | undefined {
    return this.ctx.getWebSockets().find((ws) => (ws.deserializeAttachment() as SocketAttachment | null)?.playerId === playerId)
  }

  private send(ws: WebSocket | undefined, message: BattleServerMessage): void {
    if (!ws) return
    try {
      ws.send(JSON.stringify(message))
    } catch {
      // 既に閉じているソケット等。致命的ではない。
    }
  }

  private broadcastExcept(state: BattleRoomState, excludePlayerId: string, message: BattleServerMessage): void {
    for (const p of state.players) {
      if (p.playerId === excludePlayerId) continue
      this.send(this.socketFor(p.playerId), message)
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname === '/internal/create' && request.method === 'POST') {
      return this.handleCreate(request)
    }
    if (url.pathname === '/internal/status' && request.method === 'GET') {
      return this.handleStatus()
    }

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('expected websocket', { status: 400 })
    }
    return this.handleWebSocketUpgrade(request)
  }

  private async handleCreate(request: Request): Promise<Response> {
    const existing = await this.loadState()
    if (existing) return new Response(JSON.stringify({ ok: true }), { status: 200 })

    const body = (await request.json()) as CreateBody
    let state = createRoom(body.matchId ?? crypto.randomUUID(), body.mode, body.roomCode, body.problemSet, body.battleType ?? 'normal')
    for (const p of body.players) {
      // この時点ではまだ誰の実WebSocketも開いていない（Matchmakerが2人を確定させた
      // 直後のロスター事前登録、またはフレンド対戦ホストの部屋作成直後）ため、
      // connected=falseで登録する。実接続はhandleWebSocketUpgrade側で初めてtrueになる。
      const result = addPlayer(state, p.playerId, p.profile, body.mode === 'world', false)
      if (result.ok) state = result.state
    }
    await this.saveState(state)
    if (body.notifyPrivateRoomCode) {
      await this.ctx.storage.put(NOTIFY_PRIVATE_ROOM_KEY, body.notifyPrivateRoomCode)
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 })
  }

  private async handleStatus(): Promise<Response> {
    const state = await this.loadState()
    if (!state) return new Response(JSON.stringify({ ok: false, reason: 'not_found' }), { status: 200 })
    if (state.phase === 'finished' || state.phase === 'aborted') {
      return new Response(JSON.stringify({ ok: false, reason: 'ended' }), { status: 200 })
    }
    if (state.players.length >= 2) {
      return new Response(JSON.stringify({ ok: false, reason: 'full' }), { status: 200 })
    }
    const host = state.players[0]
    return new Response(JSON.stringify({ ok: true, hostProfile: host?.profile ?? null }), { status: 200 })
  }

  private async handleWebSocketUpgrade(request: Request): Promise<Response> {
    const url = new URL(request.url)
    const playerId = url.searchParams.get('playerId')
    const profileRaw = url.searchParams.get('profile')
    if (!playerId || !profileRaw) return new Response('playerId and profile are required', { status: 400 })
    if (!(await verifyWsOwnership(request, this.env, playerId))) {
      return new Response('unauthorized', { status: 401 })
    }
    let profile: BattleOpponentProfile
    try {
      profile = JSON.parse(profileRaw) as BattleOpponentProfile
    } catch {
      return new Response('profile must be valid JSON', { status: 400 })
    }

    let state = await this.loadState()
    if (!state) return new Response('room not found', { status: 404 })
    if (state.phase === 'finished' || state.phase === 'aborted') return new Response('room has ended', { status: 410 })

    const isExisting = getPlayer(state, playerId) !== undefined
    const result = addPlayer(state, playerId, profile, state.mode === 'world')
    if (!result.ok) return new Response(result.reason, { status: result.reason === 'full' ? 409 : 410 })
    state = result.state
    await this.saveState(state)

    const pair = new WebSocketPair()
    const [client, server] = Object.values(pair)
    this.ctx.acceptWebSocket(server)
    server.serializeAttachment({ playerId } satisfies SocketAttachment)

    const opponent = getOpponentOf(state, playerId)
    if (opponent) {
      if (!isExisting) {
        this.send(server, { v: 1, type: 'opponent_joined', opponent: opponent.profile })
        this.broadcastExcept(state, playerId, { v: 1, type: 'opponent_joined', opponent: profile })
      } else {
        this.broadcastExcept(state, playerId, { v: 1, type: 'opponent_reconnected' })
      }
    }
    await this.maybeStartCountdown()

    // 次フェーズ（世界対戦countdown(B) timeoutの根治、battleRoomEngine.ts
    // buildCountdownPayloadFor参照）: 上のmaybeStartCountdown()内のbroadcastは
    // ctx.getWebSockets()経由のソケット検索（socketFor）に依存しており、「たった今
    // acceptしたばかりの自分自身のソケット」の検索だけが稀に取り落とされる可能性がある。
    // ここでは検索を一切経由せず、このリクエストの中で直接accept済みのローカル変数
    // `server`へ、最新状態から見て今まさに送るべきcountdown payloadがあれば直接送る
    // （既にbroadcast側で届いていた場合も、クライアント側は同一startAtの再設定を
    // 安全に無視するため、二重送信は害にならない）。試合開始後に切断→再接続した
    // プレイヤーに対しても、この同じ経路でstartAt/problemSetが正しく復元される。
    const latestState = await this.loadState()
    if (latestState) {
      const payload = buildCountdownPayloadFor(latestState, playerId)
      if (payload) this.send(server, { v: 1, type: 'countdown', ...payload })
    }

    return new Response(null, { status: 101, webSocket: client })
  }

  private async maybeStartCountdown(): Promise<void> {
    let state = await this.loadState()
    if (!state) return
    const before = state.startAt
    state = decideStartIfReady(state, Date.now(), COUNTDOWN_MS)
    if (state.startAt !== before && state.startAt !== null) {
      await this.saveState(state)
      for (const p of state.players) {
        const opponent = getOpponentOf(state, p.playerId)
        if (!opponent) continue
        this.send(this.socketFor(p.playerId), {
          v: 1,
          type: 'countdown',
          startAt: state.startAt,
          problemSet: state.problemSet,
          opponent: opponent.profile,
        })
      }
      // 次フェーズ（世界対戦countdown timeoutの根治、追加の安全網）: handleWebSocketUpgrade
      // 側の直接送信（buildCountdownPayloadFor参照）は「自分自身がちょうど今acceptした
      // ソケット」への配信を確実にするが、このループ（まさに今above）が行っている
      // 「既に別のリクエストで確立されていた相手のソケット」をctx.getWebSockets()経由で
      // 検索して送る配信は、実Preview上での検証で稀に失敗することが確認された
      // （ホスト側Player Aが一度もcountdownを受信できなかった実際の事例。恐らく
      // Hibernatable WebSocketの登録が別リクエストの実行タイミングと競合する）。
      // ctx.waitUntil()でこのレスポンスを返した後も少し生存させ、短い遅延を空けて複数回、
      // 同じcountdownを両者へ再送する（既に届いていた場合も、クライアント側は同一startAtの
      // 再設定を安全に無視するため、何度再送しても害にならない——buildCountdownPayloadFor
      // 参照）。
      const finalState = state
      this.ctx.waitUntil(this.resendCountdownAfterDelay(finalState, COUNTDOWN_RESEND_SAFETY_NET_MS))
      this.ctx.waitUntil(this.resendCountdownAfterDelay(finalState, COUNTDOWN_RESEND_SAFETY_NET_MS * 3))
    } else {
      await this.saveState(state)
    }
  }

  private async resendCountdownAfterDelay(state: BattleRoomState, delayMs: number): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, delayMs))
    for (const p of state.players) {
      const payload = buildCountdownPayloadFor(state, p.playerId)
      if (payload) this.send(this.socketFor(p.playerId), { v: 1, type: 'countdown', ...payload })
    }
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    if (typeof raw !== 'string') return
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      return
    }
    if (!isBattleClientMessage(parsed)) return
    const attachment = ws.deserializeAttachment() as SocketAttachment | null
    if (!attachment) return
    const { playerId } = attachment

    if (parsed.type === 'ready') {
      let state = await this.loadState()
      if (!state) return
      state = markReady(state, playerId)
      await this.saveState(state)
      await this.maybeStartCountdown()
      // handleWebSocketUpgradeと同じ理由（battleRoomEngine.ts buildCountdownPayloadFor参照）で、
      // readyを送った本人（フレンド対戦のゲスト等）へも、既に確立済みの`ws`へ直接確実に送る。
      const latestState = await this.loadState()
      if (latestState) {
        const payload = buildCountdownPayloadFor(latestState, playerId)
        if (payload) this.send(ws, { v: 1, type: 'countdown', ...payload })
      }
      return
    }

    if (parsed.type === 'answer') {
      const state = await this.loadState()
      if (!state) return
      const result = submitAnswer(state, playerId, {
        questionIndex: parsed.questionIndex,
        correct: parsed.correct,
        reactionMs: parsed.reactionMs,
        scoreDelta: parsed.scoreDelta,
        bonusGainDelta: parsed.bonusGainDelta,
      })
      if (result.ok) {
        await this.saveState(result.state)
      } else {
        this.send(ws, { v: 1, type: 'error', message: result.reason })
      }
      return
    }

    if (parsed.type === 'progress') {
      const state = await this.loadState()
      if (!state) return
      this.broadcastExcept(state, playerId, { v: 1, type: 'opponent_progress', percent: parsed.percent })
      return
    }

    if (parsed.type === 'finished') {
      let state = await this.loadState()
      if (!state) return
      const { state: nextState, bothFinished } = submitFinished(state, playerId, parsed.performance)
      state = nextState
      await this.saveState(state)
      if (bothFinished) await this.finish(state)
      return
    }

    if (parsed.type === 'forfeit') {
      let state = await this.loadState()
      if (!state) return
      state = applyForfeit(state, playerId)
      await this.saveState(state)
      await this.finish(state)
      return
    }

    // 次フェーズ（DOPA PASS基盤ラウンド、item 15 PRIVATE ROOM ENDLESS）: answer/progress/finished
    // （DOPA%ベース、既存のNORMAL形式専用）とは完全に別の2メッセージ。既存の分岐は一切変更しない。
    if (parsed.type === 'endless_progress') {
      const state = await this.loadState()
      if (!state) return
      const next = submitEndlessProgress(state, playerId, parsed.streak)
      await this.saveState(next)
      this.broadcastExcept(next, playerId, { v: 1, type: 'opponent_endless_progress', streak: parsed.streak })
      return
    }

    if (parsed.type === 'endless_finished') {
      let state = await this.loadState()
      if (!state) return
      const { state: nextState, bothFinished } = submitEndlessFinished(state, playerId, parsed.streak)
      state = nextState
      await this.saveState(state)
      if (bothFinished) await this.finish(state)
      return
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const attachment = ws.deserializeAttachment() as SocketAttachment | null
    if (!attachment) return
    let state = await this.loadState()
    if (!state) return

    if (state.phase === 'waiting') {
      // item 25: 試合開始前（まだstartAt確定前）の退出は公式敗北にしない。単に部屋から外す。
      // friend対戦のホスト待機中キャンセル・ゲスト未合流時の切断はここに該当する。
      state = { ...state, players: state.players.filter((p) => p.playerId !== attachment.playerId) }
      await this.saveState(state)
      return
    }

    state = applyDisconnect(state, attachment.playerId, Date.now())
    await this.saveState(state)
    this.broadcastExcept(state, attachment.playerId, { v: 1, type: 'opponent_disconnected', graceMs: DISCONNECT_GRACE_MS })
    await this.ctx.storage.setAlarm(Date.now() + DISCONNECT_GRACE_MS)
  }

  async alarm(): Promise<void> {
    const state = await this.loadState()
    if (!state || state.phase !== 'in_progress') return
    const timedOut = state.players.find((p) => isDisconnectTimedOut(p, Date.now(), DISCONNECT_GRACE_MS))
    if (timedOut) await this.finish(state)
  }

  /**
   * 次フェーズ（DOPA PASS基盤ラウンド、item 15 PRIVATE ROOM）: このマッチがPrivateRoom DOから
   * 生成されていた場合（notifyPrivateRoomCode保存済み）、D1永続化・storage.deleteAll()より
   * 前にそのPrivateRoom DOへ結果を通知する。クライアント報告ではなくDO間のサーバー間呼び出し
   * だけで room-scoped統計を確定させる（WorldBattleのD1統計と同じ「サーバー権威」の原則）。
   * PRIVATE_ROOMバインディングが無い環境（未デプロイ時）やnotify先が無い通常の
   * World/Friend Battleでは何もしない。
   */
  /**
   * 次フェーズ（FRIENDS/TABLE/ナビ追加調整ラウンド、item 44）: PRIVATE ROOMの試合履歴
   * フィードに実データ（DOPA%／STREAK）を残せるよう、戦績の加算だけでなく、
   * 試合の詳細（normal=両者のfinalDopaPercent、endless=両者のstreak）も一緒に通知する。
   * detailを省略しても既存のWorld/Friend Battle呼び出しには一切影響しない
   * （PrivateRoom側のdetailは任意フィールドのため、undefinedで埋まるだけ）。
   */
  private async notifyPrivateRoomIfAny(
    matchId: string,
    winner: BattleWinner,
    detail?: { playerAFinalDopaPercent?: number; playerBFinalDopaPercent?: number; playerAStreak?: number; playerBStreak?: number },
  ): Promise<void> {
    const roomCode = await this.ctx.storage.get<string>(NOTIFY_PRIVATE_ROOM_KEY)
    if (!roomCode || !this.env.PRIVATE_ROOM) return
    const outcome: 'a' | 'b' | 'draw' = winner === 'playerA' ? 'a' : winner === 'playerB' ? 'b' : 'draw'
    const stub = this.env.PRIVATE_ROOM.get(this.env.PRIVATE_ROOM.idFromName(roomCode))
    try {
      await stub.fetch('https://private-room.internal/internal/match-finished', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ matchId, outcome, detail }),
      })
    } catch {
      // PrivateRoom DOが既に閉じられている等。BattleRoom側の正式な終了処理は継続する。
    }
  }

  /**
   * [世界対戦リアルタイム参加人数ラウンド] Matchmakerが「マッチ成立の瞬間」に記録した
   * 対戦中playerId集合（matchmakerEngine.ts startBattle参照）を、試合終了時に取り除く
   * よう通知する。mode==='world'の試合のみが対象——Matchmakerが作る試合は常にworldのため、
   * friend（PRIVATE ROOM含む）はそもそもMatchmaker側に記録が無く、この呼び出し自体が
   * 無意味になるだけで害はない（が、呼び出し自体を省略して余計なリクエストを増やさない）。
   */
  private async notifyMatchmakerBattleEndedIfWorld(state: BattleRoomState): Promise<void> {
    if (state.mode !== 'world' || !this.env.MATCHMAKER) return
    const stub = this.env.MATCHMAKER.get(this.env.MATCHMAKER.idFromName('global'))
    try {
      await stub.fetch('https://matchmaker.internal/internal/battle-ended', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerIds: state.players.map((p) => p.playerId) }),
      })
    } catch {
      // Matchmaker DOへの通知失敗は表示用人数の一時的なズレにしかならない
      // （countFreshInBattle/pruneStaleInBattleの時刻ベースの安全網で後から自然に解消する）。
      // 試合結果そのものの確定処理（D1保存・クライアントへの結果送信）は継続する。
    }
  }

  private async finish(state: BattleRoomState): Promise<void> {
    if (state.phase === 'finished' || state.phase === 'aborted') return
    await this.notifyMatchmakerBattleEndedIfWorld(state)

    // 次フェーズ（item 15）: ENDLESS形式（PRIVATE ROOM専用）。常にmode:'friend'で生成される
    // ため、以下のmode==='world'分岐には絶対に到達せず、WorldBattleのD1統計を一切汚染しない。
    if (state.battleType === 'endless') {
      const result = finalizeEndlessResult(state)
      const finishedState: BattleRoomState = { ...state, phase: 'finished', finishReason: result.finishReason, endlessResult: result }
      await this.saveState(finishedState)
      // 次フェーズ（item 15 PRIVATE ROOM、実機/E2Eで発見した競合の修正）: PrivateRoom DOへの
      // 通知は、プレイヤーへのbattle_finish送信より必ず先に完了させる。逆順だと、クライアントが
      // 結果画面を見て即座に「ロビーへ戻る」を押した場合、ロビー再接続時にPrivateRoom側の
      // activeMatchがまだこのmatchIdを指したまま（通知が未到達）になり、同じ終了済みマッチへ
      // 再入室してしまう（実際にPlaywright E2Eで再現した不具合）。通知を先に完了させておけば、
      // クライアントがどれだけ速く反応しても、ロビー側は既にactiveMatch=nullを返す。
      await this.notifyPrivateRoomIfAny(state.matchId, result.winner, { playerAStreak: result.playerAStreak, playerBStreak: result.playerBStreak })
      const [playerA, playerB] = state.players
      if (playerA) this.send(this.socketFor(playerA.playerId), { v: 1, type: 'endless_battle_finish', result, viewerIsPlayerA: true })
      if (playerB) this.send(this.socketFor(playerB.playerId), { v: 1, type: 'endless_battle_finish', result, viewerIsPlayerA: false })
      await this.ctx.storage.deleteAll()
      return
    }

    const result = finalizeResult(state)
    const finishedState: BattleRoomState = { ...state, phase: 'finished', finishReason: result.finishReason, result }
    await this.saveState(finishedState)

    // 次フェーズ（item 15 PRIVATE ROOM、実機/E2Eで発見した競合の修正）: ENDLESS分岐と同じ理由で、
    // PrivateRoom DOへの通知をプレイヤーへのbattle_finish送信より必ず先に完了させる
    // （World Battleのmode==='world'分岐ではroomCode未設定のため、この呼び出し自体が
    // 何もしない早期returnになるだけで、既存のWorld Battle挙動には一切影響しない）。
    await this.notifyPrivateRoomIfAny(state.matchId, result.winner, {
      playerAFinalDopaPercent: result.playerA.performance.finalDopaPercent,
      playerBFinalDopaPercent: result.playerB.performance.finalDopaPercent,
    })

    const [playerA, playerB] = state.players
    if (playerA) this.send(this.socketFor(playerA.playerId), { v: 1, type: 'battle_finish', result, viewerIsPlayerA: true })
    if (playerB) this.send(this.socketFor(playerB.playerId), { v: 1, type: 'battle_finish', result, viewerIsPlayerA: false })

    if (state.mode === 'world' && this.env.CHALLENGE_DB && playerA && playerB) {
      const repo = createD1BattleRepository(this.env.CHALLENGE_DB)
      await repo.recordMatch({
        matchId: state.matchId,
        mode: state.mode,
        player1Id: playerA.playerId,
        player2Id: playerB.playerId,
        player1Performance: result.playerA.performance,
        player2Performance: result.playerB.performance,
        winner: result.winner,
        decidedBy: result.decidedBy,
        startedAt: state.startAt ?? Date.now(),
        finishedAt: Date.now(),
        finishReason: result.finishReason,
      })
      if (result.finishReason !== 'invalid') {
        await repo.applyWorldResult(playerA.playerId, result.winner === 'playerA' ? 'win' : result.winner === 'draw' ? 'draw' : 'lose')
        await repo.applyWorldResult(playerB.playerId, result.winner === 'playerB' ? 'win' : result.winner === 'draw' ? 'draw' : 'lose')
      }
    }

    // item 34（Durable Object cleanup）: 正式データはD1へ保存済みのため、一時stateは
    // 試合終了後すぐに消す（終了済みBattleRoomの状態を永遠に保持しない）。
    await this.ctx.storage.deleteAll()
  }
}
