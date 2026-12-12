import {
  createMatchmakerState,
  dequeue,
  endBattle,
  enqueue,
  findTimedOut,
  pruneStaleInBattle,
  startBattle,
  tryMatch,
  type MatchmakerState,
  type QueueEntry,
} from '../../battle/matchmakerEngine'
import { generateBattleProblemSet } from '../../battle/battleProblemSet'
import { isBattleClientMessage, type BattleOpponentProfile, type BattleServerMessage } from '../../battle/types'
import { verifyWsOwnership } from '../auth'

/**
 * Ver.6 Phase 6（1対1リアルタイム対戦）: 世界対戦の待機列を管理するDurable Object。
 * 1つのグローバルインスタンス（env.MATCHMAKER.idFromName('global')）として常に同じ
 * オブジェクトを使う。実際の待機順ロジックは全てbattle/matchmakerEngine.ts（純粋関数）に
 * 委譲し、このクラスはWebSocket Hibernation API・ctx.storageとの接続だけを担当する
 * （既存のuseChallenge500.ts等と同じ「pure engine + 薄いラッパー」方針をDurable Objectにも
 * 適用）。
 *
 * WebSocket Hibernation APIを使うため、DOはメッセージが来ていない間スリープしてよい
 * （常時起こし続ける設計を避ける、というユーザー指示）。そのため待機列状態は毎回
 * ctx.storageへ読み書きする（メモリ上のフィールドはhibernation後に消える前提で実装する）。
 */
const QUEUE_STATE_KEY = 'queueState'
const MATCHMAKING_TIMEOUT_MS = 15000
/**
 * [世界対戦リアルタイム参加人数ラウンド] 対戦中記録の最大保持期間。試合終了通知
 * （BattleRoom.finish()、mode==='world'のみ）が何らかの理由で永遠に届かなかった場合の
 * 安全網——通常の試合時間（カウントダウン3秒＋実プレイ＋切断許容5秒）を大きく超える
 * 十分な余裕を持たせてある。
 */
const MAX_IN_BATTLE_AGE_MS = 15 * 60 * 1000

interface SocketAttachment {
  playerId: string
  profile: BattleOpponentProfile
}

export class Matchmaker implements DurableObject {
  private readonly ctx: DurableObjectState
  private readonly env: Env

  constructor(ctx: DurableObjectState, env: Env) {
    this.ctx = ctx
    this.env = env
  }

  private async loadState(): Promise<MatchmakerState> {
    const stored = await this.ctx.storage.get<MatchmakerState>(QUEUE_STATE_KEY)
    // [世界対戦リアルタイム参加人数ラウンド] 既存デプロイのstorageにはinBattleキーが
    // 存在しない（このラウンド以前に書き込まれたまま）。デフォルト({queue:[],inBattle:{}})を
    // 先に展開した上でstoredを上書きすることで、queueは既存のまま・inBattleだけ{}で
    // 補完される（マイグレーション不要、読み取り時に自然に後方互換を保つ）。
    return { ...createMatchmakerState(), ...stored }
  }

  private async saveState(state: MatchmakerState): Promise<void> {
    await this.ctx.storage.put(QUEUE_STATE_KEY, state)
  }

  private findSocketForPlayer(playerId: string): WebSocket | undefined {
    return this.ctx.getWebSockets().find((ws) => {
      const attachment = ws.deserializeAttachment() as SocketAttachment | null
      return attachment?.playerId === playerId
    })
  }

  private send(ws: WebSocket, message: BattleServerMessage): void {
    try {
      ws.send(JSON.stringify(message))
    } catch {
      // ソケットが既に閉じている等。致命的ではないため無視する。
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)

    // [世界対戦リアルタイム参加人数ラウンド] 以下2エンドポイントはWebSocketではない
    // 単純なHTTP内部呼び出し（worker/index.tsのGET /api/battles/world-count、
    // およびbattleRoom.ts finish()からの終了通知）。
    if (url.pathname === '/internal/counts' && request.method === 'GET') {
      return this.handleGetCounts()
    }
    if (url.pathname === '/internal/battle-ended' && request.method === 'POST') {
      return this.handleBattleEnded(request)
    }

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('expected websocket', { status: 400 })
    }
    const playerId = url.searchParams.get('playerId')
    const profileRaw = url.searchParams.get('profile')
    if (!playerId || !profileRaw) {
      return new Response('playerId and profile are required', { status: 400 })
    }
    if (!(await verifyWsOwnership(request, this.env, playerId))) {
      return new Response('unauthorized', { status: 401 })
    }
    let profile: BattleOpponentProfile
    try {
      profile = JSON.parse(profileRaw) as BattleOpponentProfile
    } catch {
      return new Response('profile must be valid JSON', { status: 400 })
    }

    const pair = new WebSocketPair()
    const [client, server] = Object.values(pair)
    this.ctx.acceptWebSocket(server)
    server.serializeAttachment({ playerId, profile } satisfies SocketAttachment)
    return new Response(null, { status: 101, webSocket: client })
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

    if (parsed.type === 'join_world_queue') {
      await this.handleJoin(ws, playerId)
      return
    }
    if (parsed.type === 'cancel_world_queue') {
      const state = await this.loadState()
      await this.saveState(dequeue(state, playerId))
      return
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const attachment = ws.deserializeAttachment() as SocketAttachment | null
    if (!attachment) return
    // item 25: マッチング待機中のキャンセル（切断含む）は敗北扱いにしない。単に列から外すだけ。
    const state = await this.loadState()
    await this.saveState(dequeue(state, attachment.playerId))
  }

  private async handleJoin(ws: WebSocket, playerId: string): Promise<void> {
    // プロフィール本体はWebSocket接続時のクエリパラメータとして渡す簡易実装（既存Profileの
    // スナップショットをそのまま使い、Battle専用プロフィールDBは作らない——ユーザー指示）。
    const attachment = ws.deserializeAttachment() as SocketAttachment
    const profile = attachment.profile
    let state = await this.loadState()
    const entry: QueueEntry = { playerId, profile, joinedAt: Date.now() }
    state = enqueue(state, entry)
    this.send(ws, { v: 1, type: 'queue_joined' })

    const matched = tryMatch(state)
    if (matched) {
      state = matched.state
      // [世界対戦リアルタイム参加人数ラウンド] マッチ成立の瞬間に「対戦中」へ記録する
      // （BattleRoom側の実接続を待たない——Matchmakerが既に2人を確定させた時点で
      // 「マッチング中」から「対戦中」へ遷移したと見なす、ユーザー表示上の定義）。
      state = startBattle(state, [matched.pair.a.playerId, matched.pair.b.playerId], Date.now())
      await this.saveState(state)
      await this.createMatch(matched.pair.a, matched.pair.b)
    } else {
      await this.saveState(state)
      await this.scheduleNextTimeoutAlarm(state)
    }
  }

  private async createMatch(a: QueueEntry, b: QueueEntry): Promise<void> {
    // idFromName（任意の文字列から決定論的にDO idを導出）を世界対戦・フレンド対戦の両方で
    // 統一して使う（フレンド対戦はroomCode文字列をそのままmatchIdとして使うため、
    // Worker側のルーティングがモードを意識せず同じ導出方法で済む）。
    const matchId = crypto.randomUUID()
    const stub = this.env.BATTLE_ROOM!.get(this.env.BATTLE_ROOM!.idFromName(matchId))
    const problemSet = generateBattleProblemSet()
    await stub.fetch('https://battle-room/internal/create', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        mode: 'world',
        roomCode: null,
        problemSet,
        players: [
          { playerId: a.playerId, profile: a.profile },
          { playerId: b.playerId, profile: b.profile },
        ],
      }),
    })

    const socketA = this.findSocketForPlayer(a.playerId)
    const socketB = this.findSocketForPlayer(b.playerId)
    if (socketA) this.send(socketA, { v: 1, type: 'match_found', matchId, opponent: b.profile })
    if (socketB) this.send(socketB, { v: 1, type: 'match_found', matchId, opponent: a.profile })
  }

  private async scheduleNextTimeoutAlarm(state: MatchmakerState): Promise<void> {
    if (state.queue.length === 0) return
    const earliestJoinedAt = Math.min(...state.queue.map((e) => e.joinedAt))
    await this.ctx.storage.setAlarm(earliestJoinedAt + MATCHMAKING_TIMEOUT_MS)
  }

  /**
   * [世界対戦リアルタイム参加人数ラウンド] worker/index.ts GET /api/battles/world-count向け。
   * マッチング待機中・対戦中それぞれのplayerIdをそのまま返す（集計はWorker側で行う——
   * PresenceHubの「世界対戦画面を開いている」playerId集合と合わせて重複を除いた
   * 合算人数を出すため、この時点ではまだ件数化しない）。
   */
  private async handleGetCounts(): Promise<Response> {
    let state = await this.loadState()
    const pruned = pruneStaleInBattle(state, Date.now(), MAX_IN_BATTLE_AGE_MS)
    if (Object.keys(pruned.state.inBattle).length !== Object.keys(state.inBattle).length) {
      // 古い残骸が見つかった場合だけ書き戻す（通常は変化なし＝余計な書き込みをしない）。
      await this.saveState(pruned.state)
    }
    state = pruned.state
    return new Response(
      JSON.stringify({ matchingPlayerIds: state.queue.map((e) => e.playerId), inBattlePlayerIds: pruned.playerIds }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    )
  }

  /** [世界対戦リアルタイム参加人数ラウンド] BattleRoom.finish()（mode==='world'のみ）からの試合終了通知。 */
  private async handleBattleEnded(request: Request): Promise<Response> {
    const body = (await request.json().catch(() => null)) as { playerIds?: string[] } | null
    if (!body || !Array.isArray(body.playerIds)) return new Response('invalid body', { status: 400 })
    const state = await this.loadState()
    await this.saveState(endBattle(state, body.playerIds))
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } })
  }

  async alarm(): Promise<void> {
    const now = Date.now()
    let state = await this.loadState()
    const timedOut = findTimedOut(state, now, MATCHMAKING_TIMEOUT_MS)
    for (const entry of timedOut) {
      state = dequeue(state, entry.playerId)
      const ws = this.findSocketForPlayer(entry.playerId)
      if (ws) this.send(ws, { v: 1, type: 'queue_timeout' })
    }
    await this.saveState(state)
    await this.scheduleNextTimeoutAlarm(state)
  }
}
