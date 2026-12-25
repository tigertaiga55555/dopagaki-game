import { createD1ChallengeAttemptRepository, createD1ChallengeRepository } from './challengeRepository'
import { compareChallengePerformance, compareEndlessStreak } from '../challenge/performance'
import { isValidChallengeId, validateCreateChallengeAttemptInput, validateCreateChallengeInput, validateRankingSubmitFields } from './validation'
import { createD1BattleRepository } from './battleRepository'
import { generateBattleProblemSet } from '../battle/battleProblemSet'
import { PRIVATE_ROOM_MAX_MEMBERS } from '../battle/privateRoomEngine'
import { generateRoomCode, isValidRoomCode } from '../battle/roomCode'
import { Matchmaker } from './durableObjects/matchmaker'
import { BattleRoom } from './durableObjects/battleRoom'
import { PrivateRoom } from './durableObjects/privateRoom'
import { PresenceHub } from './durableObjects/presenceHub'
import { createD1PrivateRoomRepository } from './privateRoomRepository'
import { buildFriendSummaries, createD1FriendsRepository } from './friendsRepository'
import { buildChallengeOgpHtml, buildResultOgpHtml, isCrawlerUserAgent } from './ogpCard'
import { buildChallengeImageHtml, buildResultImageHtml } from './ogImageHtml'
import { renderOgImagePng } from './ogImageRenderer'
import { decodeResultSharePayload } from '../share/resultSharePayload'
import { buildAppleAppSiteAssociation } from './appleAppSiteAssociation'
import { buildPrivacyPolicyHtml, buildSupportPageHtml, buildTermsOfServiceHtml } from './legalPages'
import { TOKEN_TTL_MS, authenticateRequest, buildTokenForPlayer, corsHeaders, issueDeviceToken, registerDevice } from './auth'
import {
  findOrCreateAccountByProviderIdentity,
  issueAuthNonce,
  consumeAuthNonce,
  linkDeviceToAccount,
  linkProviderIdentityToAccount,
  verifyGoogleIdToken,
  verifyAppleIdToken,
  type AuthProvider,
} from './providerAuth'
import { consumeHeart, getEffectiveHeartState, getPassState, grantPass, grantShareReward, promoteDeviceToAccount } from './entitlementsRepository'
import {
  deriveAppAccountToken,
  expectedAppAccountTokenIdentity,
  recordTokenIssued,
  revokePassForOriginalTransaction,
  verifyAndGrantPurchase,
} from './appleIap'
import { createRewardSession, getRewardSessionStatus, processSsvCallback } from './admobSsv'
import { deleteAccount, deleteDevice } from './accountDeletion'
import { RANKING_TOP_LIMIT } from '../config/rankingConfig'
import {
  getBattleMyRank,
  getBattleTop,
  getRankingProfile,
  getSoloMyRank,
  getSoloTop,
  isBattleRankingCategory,
  isSoloRankingCategory,
  issueRunToken,
  mergeDeviceRankingIntoAccount,
  migrateLegacyBest,
  submitSoloRun,
} from './rankingRepository'
import type { BattleOpponentProfile, CreateRoomResponse, RoomStatusResponse } from '../battle/types'
import type { CreatePrivateRoomResponse, PrivateRoomStatusResponse } from '../battle/privateRoomTypes'
import type { FriendSummary, PublicProfileSnapshot } from '../friends/types'
import { isValidCountryCode } from '../i18n/countryCodes'
import type {
  ChallengeApiResult,
  ChallengeAttemptListResult,
  ChallengeAttemptRecord,
  ChallengeDecidedBy,
  ChallengeRecord,
  ChallengeSummary,
  ParticipatedChallengeSummary,
} from '../challenge/types'

export { Matchmaker, BattleRoom, PrivateRoom, PresenceHub }

/** Ver.6 Phase 5.3（送った挑戦状一覧）: 一括取得できるChallenge件数の上限（クライアントは直近10件しか送らない想定だが、サーバー側でも念のため上限を設ける）。 */
const MAX_SUMMARY_IDS = 50

/**
 * Ver.6 Phase 5.2: 無料ユーザー向けの履歴表示件数（DOPA PASS未実装のため、将来ここだけ変える想定）。
 * Ver.6 Phase 8: 確定仕様に合わせて10→5へ変更（D1の行自体は削除しない。無料UI表示だけの制限）。
 */
const FREE_TIER_ATTEMPT_LIMIT = 5
const MAX_ATTEMPT_LIMIT = 50

/**
 * Ver.6 Phase 5.1（Challengeバックエンド基盤）: このWorkerはCloudflare Previewの
 * 静的サイト配信に新しく追加する唯一のサーバーサイドロジック。wrangler.tomlの
 * `assets.run_worker_first = ["/api/*"]` により、`/api/*` 以外のすべてのパス
 * （既存のSPA本体一式）は従来どおり静的アセットが直接処理し、このWorkerには
 * 一切到達しない——つまりこのファイルにバグがあっても、ゲーム本体の表示・
 * プレイには何の影響も与えない（既存機能への回帰リスクをここで完全に遮断する）。
 *
 * 今回実装するのは最低目標である「Challengeを作成する／IDから取得する」の2エンドポイント
 * だけ（POST /api/challenges, GET /api/challenges/:id）。challenge_attempts（挑戦履歴）用の
 * エンドポイントは、スキーマ（migrations/）だけ用意してこのラウンドではまだ実装しない。
 *
 * env.CHALLENGE_DB（D1バインディング）が未設定の間は、すべてのエンドポイントが
 * 503 not_configured を返す。これは、このラウンドではまだ実際のD1データベースを
 * Cloudflareアカウント上に作成できていない（このサンドボックスにはCloudflare APIの
 * 認証情報が無く、wrangler d1 createを実行できない）ための暫定状態であり、仕様として
 * 意図したもの。database_idが用意されてwrangler.tomlに[[d1_databases]]を追加した
 * 瞬間、コードの変更なしにそのまま動作する。
 */

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

function errorResponse(result: Extract<ChallengeApiResult<never>, { ok: false }>): Response {
  const status = result.error === 'not_found' ? 404 : result.error === 'invalid_input' ? 400 : result.error === 'not_configured' ? 503 : 500
  return json({ ok: false, error: result.error, message: result.message } satisfies ChallengeApiResult<never>, status)
}

async function handleCreateChallenge(request: Request, db: D1Database): Promise<Response> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'request body must be valid JSON' })
  }

  const validation = validateCreateChallengeInput(raw)
  if (!validation.ok || !validation.value) {
    return errorResponse({ ok: false, error: 'invalid_input', message: validation.message ?? 'invalid input' })
  }

  try {
    const repo = createD1ChallengeRepository(db)
    const id = crypto.randomUUID()
    const record = await repo.create(id, Date.now(), validation.value)
    return json({ ok: true, value: record } satisfies ChallengeApiResult<ChallengeRecord>, 201)
  } catch {
    return errorResponse({ ok: false, error: 'internal_error', message: 'failed to create challenge' })
  }
}

async function handleGetChallenge(id: string, db: D1Database): Promise<Response> {
  if (!isValidChallengeId(id)) {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'invalid challenge id' })
  }

  try {
    const repo = createD1ChallengeRepository(db)
    const record = await repo.getById(id)
    if (!record) {
      return errorResponse({ ok: false, error: 'not_found', message: 'challenge not found' })
    }
    return json({ ok: true, value: record } satisfies ChallengeApiResult<ChallengeRecord>, 200)
  } catch {
    return errorResponse({ ok: false, error: 'internal_error', message: 'failed to fetch challenge' })
  }
}

/**
 * Ver.6 Phase 5.2（Challenge機能完成）: POST /api/challenges/:id/attempts。
 * 勝敗（result）・挑戦回数（attemptNumber）はどちらもクライアントから受け取らず、
 * ここでChallengeレコードのcreatorScoreと突き合わせてサーバー側だけで確定させる
 * （クライアントが勝敗を自己申告できる余地を残さない）。
 */
/**
 * Phase9（セキュリティ強化ラウンド、item3; コーディネーターの精査範囲で許可）: 独立レビューで
 * 発見——input.playerId（body主張）をそのまま「この挑戦を行った本人」として記録していたため、
 * 誰でも他人のplayerIdを詐称してattemptを作れた（相手の挑戦履歴を汚染できる）。
 * authenticateRequest()で検証済みのplayerIdのみを行為者として使う——nickname/avatar/
 * equippedTitle等のスナップショット項目は従来通りbodyから受け取る（勝敗判定・attempt番号
 * 計算ロジックは一切変更しない）。クライアント(remoteChallengeDataSource.ts)は既にこの
 * エンドポイントをauthFetch経由で呼んでいるため、クライアント側の変更は不要。
 */
async function handleCreateAttempt(request: Request, challengeId: string, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Challenge backend is not configured on this environment yet' })
  }
  if (!isValidChallengeId(challengeId)) {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'invalid challenge id' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'request body must be valid JSON' })
  }

  try {
    const db = env.CHALLENGE_DB
    const challengeRepo = createD1ChallengeRepository(db)
    // Ver.6 Phase 8（ENDLESS Challenge）: 入力検証にmode（performance必須か/scoreの意味）が
    // 必要になったため、検証より先にChallenge本体を取得する構成へ変更した。
    const challenge = await challengeRepo.getById(challengeId)
    if (!challenge) {
      return errorResponse({ ok: false, error: 'not_found', message: 'challenge not found' })
    }

    const validation = validateCreateChallengeAttemptInput(raw, challengeId, challenge.mode)
    if (!validation.ok || !validation.value) {
      return errorResponse({ ok: false, error: 'invalid_input', message: validation.message ?? 'invalid input' })
    }

    const attemptRepo = createD1ChallengeAttemptRepository(db)
    const input = { ...validation.value, playerId: auth.playerId }

    // Ver.6 Phase 5.3（Challenge勝敗判定強化）／Ver.6 Phase 8（ENDLESS Challenge・DRAW仕様追加）:
    // 勝敗は必ずサーバー側で確定する（クライアントのwin/lose/draw自己申告は一切信用しない。
    // そもそも入力自体にresultという項目は存在しない——validation.ts参照）。
    //   - mode==='endless': ホストのcreatorScore（STREAK数）と挑戦者のscore（STREAK数）を
    //     単純比較するcompareEndlessStreakだけを使う（performance/タイブレークは一切関与しない）。
    //   - それ以外でchallenge.performanceが存在する: compareChallengePerformanceで判定
    //     （Ver.6 Phase 8で反応速度を除外し、完全同値はDRAWへ変更済み）。
    //   - 作成者のChallengeがこのmigration以前に作られたもの（performance=null）の場合だけ、
    //     creatorScoreだけを使った旧ルールへフォールバックする（既存データにないperformance値を
    //     推測で埋めない。完全同値はここもDRAWとして扱う——ホスト防衛という意味づけ自体を廃止したため）。
    let result: 'win' | 'lose' | 'draw'
    let decidedBy: ChallengeDecidedBy
    if (challenge.mode === 'endless') {
      result = compareEndlessStreak(challenge.creatorScore, input.score)
      decidedBy = 'streak'
    } else if (challenge.performance) {
      const comparison = compareChallengePerformance(challenge.performance, input.performance!)
      result = comparison.result
      decidedBy = comparison.decidedBy
    } else {
      result = input.score > challenge.creatorScore ? 'win' : input.score === challenge.creatorScore ? 'draw' : 'lose'
      decidedBy = 'legacyScoreOnly'
    }

    const previousAttempts = await attemptRepo.countForPlayer(challengeId, input.playerId)
    const attemptNumber = previousAttempts + 1

    const record = await attemptRepo.create(crypto.randomUUID(), Date.now(), attemptNumber, result, decidedBy, input)
    return json({ ok: true, value: record } satisfies ChallengeApiResult<ChallengeAttemptRecord>, 201)
  } catch {
    return errorResponse({ ok: false, error: 'internal_error', message: 'failed to create attempt' })
  }
}

/**
 * Ver.6 Phase 5.3（送った挑戦状一覧）: POST /api/challenges/summaries。
 * createdChallengeIds（クライアントのlocalStorage）に対応するChallengeの要約
 * （基準記録・挑戦者数・総attempt数・突破者数）を一括取得する。N+1を避けるため、
 * challenges・challenge_attemptsそれぞれに対して1回のクエリで済ませる
 * （challengeRepository.getByIds / getAggregatesByChallengeIds参照）。
 *
 * playerIdによる公開検索は行わない（ログイン未実装の現段階でそれを許すと、他人の
 * player_idが分かれば一覧を覗けてしまう）。ここで要求できるのは、クライアントが
 * 既に知っているChallenge IDの集合だけ——GET /api/challenges/:idと同じ「IDを知っている
 * 人だけが見られる」信頼モデルをそのまま拡張しただけで、新しい権限上の懸念は生まれない。
 */
async function handleGetSummaries(request: Request, db: D1Database): Promise<Response> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'request body must be valid JSON' })
  }

  const body = raw as Partial<{ ids: unknown }>
  if (!Array.isArray(body.ids) || body.ids.length === 0 || !body.ids.every((id) => typeof id === 'string')) {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'ids must be a non-empty array of strings' })
  }
  const ids = (body.ids as string[]).filter(isValidChallengeId).slice(0, MAX_SUMMARY_IDS)
  if (ids.length === 0) {
    return json({ ok: true, value: [] } satisfies ChallengeApiResult<ChallengeSummary[]>, 200)
  }

  try {
    const challengeRepo = createD1ChallengeRepository(db)
    const attemptRepo = createD1ChallengeAttemptRepository(db)
    const [challenges, aggregates] = await Promise.all([challengeRepo.getByIds(ids), attemptRepo.getAggregatesByChallengeIds(ids)])

    const summaries: ChallengeSummary[] = challenges.map((challenge) => {
      const aggregate = aggregates[challenge.id] ?? { challengerCount: 0, attemptCount: 0, clearedCount: 0, defeatedCount: 0 }
      return {
        id: challenge.id,
        mode: challenge.mode,
        creatorScore: challenge.creatorScore,
        createdAt: challenge.createdAt,
        challengerCount: aggregate.challengerCount,
        attemptCount: aggregate.attemptCount,
        clearedCount: aggregate.clearedCount,
        defeatedCount: aggregate.defeatedCount,
        endlessDifficulty: challenge.conditions.endlessDifficulty,
      }
    })
    return json({ ok: true, value: summaries } satisfies ChallengeApiResult<ChallengeSummary[]>, 200)
  } catch {
    return errorResponse({ ok: false, error: 'internal_error', message: 'failed to fetch summaries' })
  }
}

/**
 * Ver.6 Phase 5.4（実機QA最終修正）: POST /api/challenges/participated-summaries。
 * participatedChallengeIds（クライアントのlocalStorage）に対応するChallengeのうち、
 * 自分（playerId）が実際に挑戦済みのものだけを対象に、ホスト情報・ホストの基準記録・
 * 自分の挑戦回数・自分の最新result（挑戦者視点のまま）を一括取得する。
 * handleGetSummariesと同じくN+1を避け、challenges・challenge_attemptsそれぞれ
 * 1回のクエリで済ませる。
 *
 * Phase9（セキュリティ強化ラウンド、item3; コーディネーターの精査範囲で許可）: 以前は
 * body主張のplayerIdをそのまま「誰の挑戦記録を見るか」として使っていたため、誰でも
 * 他人のplayerIdを指定するだけでその人の挑戦履歴（どのChallengeに挑み何回で突破したか）を
 * 覗けた。authenticateRequest()必須化+auth.playerIdのみを使う——bodyのplayerIdは
 * もう受け取らない。クライアント(remoteChallengeDataSource.ts)は既にauthFetch経由で
 * 呼んでいるため、クライアント側の変更は不要。
 */
async function handleGetParticipatedSummaries(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Challenge backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'request body must be valid JSON' })
  }

  const body = raw as Partial<{ ids: unknown }>
  if (!Array.isArray(body.ids) || body.ids.length === 0 || !body.ids.every((id) => typeof id === 'string')) {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'ids must be a non-empty array of strings' })
  }
  const playerId = auth.playerId
  const ids = (body.ids as string[]).filter(isValidChallengeId).slice(0, MAX_SUMMARY_IDS)
  if (ids.length === 0) {
    return json({ ok: true, value: [] } satisfies ChallengeApiResult<ParticipatedChallengeSummary[]>, 200)
  }

  try {
    const db = env.CHALLENGE_DB
    const challengeRepo = createD1ChallengeRepository(db)
    const attemptRepo = createD1ChallengeAttemptRepository(db)
    const [challenges, myAggregates] = await Promise.all([
      challengeRepo.getByIds(ids),
      attemptRepo.getMyAggregatesByChallengeIds(ids, playerId),
    ])

    const summaries: ParticipatedChallengeSummary[] = challenges
      .filter((challenge) => myAggregates[challenge.id] !== undefined)
      .map((challenge) => {
        const aggregate = myAggregates[challenge.id]
        return {
          id: challenge.id,
          mode: challenge.mode,
          createdAt: challenge.createdAt,
          creatorNickname: challenge.creatorNickname,
          creatorIcon: challenge.creatorIcon,
          creatorEquippedTitle: challenge.creatorEquippedTitle,
          creatorCountryCode: challenge.creatorCountryCode,
          creatorScore: challenge.creatorScore,
          hostPerformance: challenge.performance,
          myAttemptCount: aggregate.attemptCount,
          myLatestResult: aggregate.latestResult,
          endlessDifficulty: challenge.conditions.endlessDifficulty,
        }
      })
    return json({ ok: true, value: summaries } satisfies ChallengeApiResult<ParticipatedChallengeSummary[]>, 200)
  } catch {
    return errorResponse({ ok: false, error: 'internal_error', message: 'failed to fetch participated summaries' })
  }
}

/**
 * GET /api/challenges/:id/attempts?playerId=...&limit=...
 * playerIdを渡すとその挑戦者自身の履歴だけ、省略すると（Challenge作成者向けの概観として）
 * 全挑戦者ぶんの最新行を返す。limitは常に無料ユーザー既定（10）〜上限（50）でクランプし、
 * DOPA PASS等の将来実装でもこのクランプ値を変えるだけで済むようにする。
 */
/**
 * Phase9（セキュリティ強化ラウンド、item3; コーディネーターの精査範囲で許可）: このエンドポイントは
 * 元々2つの異なる用途を1つのクエリパラメータで切り替えていた——playerId省略時はChallenge作成者が
 * 「全挑戦者ぶんの最新行」を見る概観（既存の「Challenge IDを知っている人だけが見られる」信頼モデル
 * のまま、新しい懸念は無い）、playerId指定時は挑戦者本人が「自分の挑戦履歴」を見る用途。後者は
 * 以前、誰でも他人のplayerIdをクエリに指定するだけでその人の挑戦履歴を覗けた——
 * handleGetBattlePerformanceと同じ種類の欠陥。playerIdが指定された場合に限り
 * authenticateRequest()を必須化し、クエリのplayerIdは無視してauth.playerIdだけを使う
 * （認証に失敗すればunauthorized）。playerId省略時の概観パスは意図通り変更しない。
 */
async function handleGetAttempts(request: Request, challengeId: string, env: Env): Promise<Response> {
  if (!isValidChallengeId(challengeId)) {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'invalid challenge id' })
  }

  const url = new URL(request.url)
  const requestedPlayerId = url.searchParams.get('playerId')
  let playerId: string | undefined
  if (requestedPlayerId !== null) {
    const auth = await authenticateRequest(request, env)
    if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
    playerId = auth.playerId
  }
  const limitParam = Number(url.searchParams.get('limit'))
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, MAX_ATTEMPT_LIMIT) : FREE_TIER_ATTEMPT_LIMIT

  try {
    const db = env.CHALLENGE_DB!
    const challengeRepo = createD1ChallengeRepository(db)
    const challenge = await challengeRepo.getById(challengeId)
    if (!challenge) {
      return errorResponse({ ok: false, error: 'not_found', message: 'challenge not found' })
    }

    const attemptRepo = createD1ChallengeAttemptRepository(db)
    const { rows, totalCount } = await attemptRepo.list(challengeId, { playerId, limit })
    const value: ChallengeAttemptListResult = { attempts: rows, truncated: totalCount > rows.length }
    return json({ ok: true, value } satisfies ChallengeApiResult<ChallengeAttemptListResult>, 200)
  } catch {
    return errorResponse({ ok: false, error: 'internal_error', message: 'failed to fetch attempts' })
  }
}

/**
 * Ver.6 Phase 6（1対1リアルタイム対戦）: POST /api/battles/rooms。フレンド対戦の
 * ルーム作成。ProblemSetはここでサーバー側が1回だけ確定し、ホスト・ゲストの両方へ
 * 同一の配列が配布される（item 4: クライアントごとの別々生成は禁止）。
 */
async function handleCreateBattleRoom(env: Env): Promise<Response> {
  const roomCode = generateRoomCode()
  const problemSet = generateBattleProblemSet()
  const stub = env.BATTLE_ROOM!.get(env.BATTLE_ROOM!.idFromName(roomCode))
  await stub.fetch('https://battle-room.internal/internal/create', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode: 'friend', roomCode, problemSet, players: [] }),
  })
  return json({ ok: true, value: { roomCode, matchId: roomCode } satisfies CreateRoomResponse }, 201)
}

/** GET /api/battles/rooms/:roomCode。参加前の事前チェック（存在しない/満員/終了済み）。 */
async function handleBattleRoomStatus(roomCode: string, env: Env): Promise<Response> {
  if (!isValidRoomCode(roomCode)) {
    return json({ ok: false, reason: 'not_found' } satisfies RoomStatusResponse, 200)
  }
  const stub = env.BATTLE_ROOM!.get(env.BATTLE_ROOM!.idFromName(roomCode))
  const res = await stub.fetch('https://battle-room.internal/internal/status')
  const body = (await res.json()) as RoomStatusResponse
  return json(body, 200)
}

/** GET /api/battles/stats/:playerId。世界対戦の累計戦績（将来のserver rankingでもこのまま使える形）。 */
/**
 * Phase9（セキュリティ強化ラウンド、item3）: 独立レビューで発見——URLのplayerIdを
 * そのまま信用していたため、誰でも他人のplayerIdを指定するだけでその人の世界対戦戦績を
 * 覗けた。認証済みidentity自身の戦績だけを返す——URLのplayerIdはもう権限判定に使わない。
 */
async function handleGetBattleStats(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Battle backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  const repo = createD1BattleRepository(env.CHALLENGE_DB)
  const stats = await repo.getStats(auth.playerId)
  return json({ ok: true, value: stats ?? { wins: 0, losses: 0, draws: 0, currentStreak: 0, maxStreak: 0 } }, 200)
}

/**
 * 次フェーズ（DOPA PASS基盤ラウンド、item 28）: GET /api/battles/performance/:playerId。
 * PASS限定の詳細分析画面向け、世界対戦の平均パフォーマンス＋決着理由別勝利数。
 *
 * Phase9（セキュリティ強化ラウンド、item3）: 独立レビューで発見——「PASS限定」と
 * コメントにあるにも関わらず、実際にはURLのplayerIdをそのまま信用するだけで、
 * 認証もPASS所有確認も一切行っていなかった。authenticateRequest()必須化に加えて、
 * 実際にgetPassState()でPASS所有を確認し、未所持なら403 pass_requiredで拒否する。
 */
async function handleGetBattlePerformance(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Battle backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  const pass = await getPassState(env.CHALLENGE_DB, auth)
  if (!pass.owned) return json({ ok: false, error: 'pass_required' }, 403)
  const repo = createD1BattleRepository(env.CHALLENGE_DB)
  const value = await repo.getPerformanceAggregates(auth.playerId)
  return json({ ok: true, value }, 200)
}

/**
 * [世界対戦リアルタイム参加人数ラウンド] GET /api/battles/world-count。
 * 認証不要（ゲストも集計対象のため、そもそも「誰のリクエストか」を見る必要がない——
 * 返す値は全員共通の集計人数のみで、個人情報を一切含まない）。
 *
 * Matchmaker（マッチング待機中・対戦中のplayerId）とPresenceHub（世界対戦画面を
 * 開いているplayerId）、両方から実際のplayerId集合を取得し、ここで初めて
 * Setによる重複除去をかけて合計人数を出す——どちらか一方だけでは「画面を開いているが
 * まだ待機列に入っていない人」や「マッチング中かつ画面を開いている人」を正しく
 * 重複なく数えられないため。
 */
async function handleGetWorldBattleCount(env: Env): Promise<Response> {
  if (!env.MATCHMAKER || !env.PRESENCE_HUB) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Battle backend is not configured on this environment yet' })
  }
  try {
    const matchmakerStub = env.MATCHMAKER.get(env.MATCHMAKER.idFromName('global'))
    const presenceStub = env.PRESENCE_HUB.get(env.PRESENCE_HUB.idFromName('global'))
    const [countsRes, viewersRes] = await Promise.all([
      matchmakerStub.fetch('https://matchmaker.internal/internal/counts'),
      presenceStub.fetch('https://presence-hub.internal/internal/world-battle-viewers'),
    ])
    if (!countsRes.ok || !viewersRes.ok) return errorResponse({ ok: false, error: 'internal_error', message: 'failed to read live counts' })
    const counts = (await countsRes.json()) as { matchingPlayerIds: string[]; inBattlePlayerIds: string[] }
    const viewers = (await viewersRes.json()) as { playerIds: string[] }
    const total = new Set([...viewers.playerIds, ...counts.matchingPlayerIds, ...counts.inBattlePlayerIds]).size
    return json({ ok: true, total, matching: counts.matchingPlayerIds.length, inBattle: counts.inBattlePlayerIds.length }, 200)
  } catch {
    return errorResponse({ ok: false, error: 'internal_error', message: 'failed to read live counts' })
  }
}

interface CreatePrivateRoomBody {
  hostProfile: BattleOpponentProfile
}

/**
 * 次フェーズ（DOPA PASS基盤ラウンド、item 15 PRIVATE ROOM）: POST /api/rooms/private。
 *
 * 「1 active PRIVATE ROOM per PASS owner」をサーバー側で強制する唯一の場所
 * （coordinatorからの明示指示）。private_roomsテーブル（host_player_idがPRIMARY KEY）への
 * claimRoomForHostが既存行の制約違反を検出した場合、新規ルームを作らず既存のroomCodeを
 * そのまま返す——「2つ目を作ろうとしたら既存の部屋へ戻す」という仕様をここで満たす。
 *
 * Phase9（セキュリティ強化ラウンド、item3+4）: 独立レビューで発見——以前はDOPA PASS所有
 * チェックをクライアント主張のhostPlayerIdに対して行っていたため、PASSを実際に所有する
 * 他人のplayerIdをbodyに詐称するだけで、その人物になりすましてルームを作成・占有できた
 * （所有確認が「本物」になった後も、確認対象の身元自体が未確認だった）。authenticateRequest()
 * で検証済みのBearerトークンからplayerId/accountIdを取得し、それ以外のいかなる値も
 * 「このリクエストの主体は誰か」の判断には使わない——hostPlayerIdはもうbodyで受け取らない。
 */
async function handleCreatePrivateRoom(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.PRIVATE_ROOM || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Private room backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  const body = (await request.json()) as Partial<CreatePrivateRoomBody>
  if (!body.hostProfile) {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'hostProfile is required' })
  }
  const hostPlayerId = auth.playerId

  // クライアント側のpaywallゲートはUXのためのものに過ぎず、それをバイパスした直接リクエストを
  // 防げない。ルーム作成という有料機能の実際の許可判定は、必ずここ(サーバー側)で認証済み
  // identityのDOPA PASS実所有状態を見て行う（accountId連携済みなら自動的にアカウント単位）。
  const pass = await getPassState(env.CHALLENGE_DB, auth)
  if (!pass.owned) {
    return json({ ok: false, error: 'pass_required' }, 403)
  }

  const repo = createD1PrivateRoomRepository(env.CHALLENGE_DB)
  const roomCode = generateRoomCode()
  const claim = await repo.claimRoomForHost(hostPlayerId, roomCode, Date.now())
  const finalRoomCode = claim.ok ? roomCode : claim.existingRoomCode

  if (claim.ok) {
    const stub = env.PRIVATE_ROOM.get(env.PRIVATE_ROOM.idFromName(finalRoomCode))
    await stub.fetch('https://private-room.internal/internal/create', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ roomCode: finalRoomCode, hostPlayerId, hostProfile: body.hostProfile }),
    })
  }

  return json({ ok: true, value: { roomCode: finalRoomCode } satisfies CreatePrivateRoomResponse }, claim.ok ? 201 : 200)
}

/**
 * 次フェーズ（FRIENDS/ナビ刷新ラウンド、item 31）: GET /api/rooms/private/active/:hostPlayerId。
 * FriendsHomeScreenが「ルームに招待」（既存ルームあり）と「ルームを作成して招待」
 * （まだルームが無い）のどちらを出すかを判断するために使う、private_roomsの単純な参照。
 */
async function handleGetActiveRoomForHost(hostPlayerId: string, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB) return json({ ok: true, roomCode: null }, 200)
  const repo = createD1PrivateRoomRepository(env.CHALLENGE_DB)
  const roomCode = await repo.getActiveRoomForHost(hostPlayerId)
  return json({ ok: true, roomCode }, 200)
}

/**
 * 次フェーズ（FRIENDS/TABLE/ナビ追加調整ラウンド、item 46-47）: GET
 * /api/rooms/private/membership/:playerId。「友達と対戦」を開いた瞬間、ホスト/非ホストに
 * 関わらず「今まさに参加中のルームがあるか」を問い合わせ、ホーム画面に「参加中の
 * ルームに戻る」（または自分がホストなら「作成中のルームに戻る」）を優先表示するために使う。
 */
async function handleGetActiveRoomForPlayer(playerId: string, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB) return json({ ok: true, roomCode: null, isHost: false }, 200)
  const repo = createD1PrivateRoomRepository(env.CHALLENGE_DB)
  const active = await repo.getActiveRoomForPlayer(playerId)
  return json({ ok: true, roomCode: active?.roomCode ?? null, isHost: active?.isHost ?? false }, 200)
}

/** GET /api/rooms/private/:roomCode。合流前の事前チェック（存在しない/終了済み）。 */
async function handlePrivateRoomStatus(roomCode: string, env: Env): Promise<Response> {
  if (!isValidRoomCode(roomCode)) {
    return json({ ok: false, reason: 'not_found' } satisfies PrivateRoomStatusResponse, 200)
  }
  const stub = env.PRIVATE_ROOM!.get(env.PRIVATE_ROOM!.idFromName(roomCode))
  const res = await stub.fetch('https://private-room.internal/internal/status')
  const statusBody = (await res.json()) as PrivateRoomStatusResponse
  return json(statusBody, 200)
}

interface SendRoomInviteBody {
  toPlayerId: string
}

export type SendRoomInviteReason = 'not_host' | 'not_friends' | 'already_member' | 'room_closed' | 'full' | 'self_invite'

/**
 * 次フェーズ（ゲーム機能クローズラウンド、item 75-77）: POST /api/rooms/private/:roomCode/invite。
 * 実際に報告されたバグ（ロビーの「フレンドを招待」で招待ボタンが常に無効化され、誰も
 * 招待できない）の根本原因は、クライアント側のcanInvite判定が相手のオンライン状態
 * （presence !== 'offline'）だけで決まっていたこと——オフライン中の相手は構造的に
 * 一生招待できなかった。この関数が、プレゼンス状態を一切見ない正しい適格性判定
 * （ホスト本人・フレンド関係・未参加・定員未満・ルーム有効）をサーバー権威で行い、
 * 満たせば必ずD1へ永続化する（オンライン/オフラインに関わらず常に書き込む——
 * 「今すぐ気づいてもらう」ためのライブpushは、この永続化が成功した場合の追加の
 * 最適化に過ぎず、ライブpushの成否が招待そのものの成否を左右しない）。
 *
 * Phase9（セキュリティ強化ラウンド、item3）: 独立レビューで発見——以前はfromPlayerIdを
 * body主張のまま信用していたため、誰でも他人のfromPlayerIdを詐称して「ホスト本人として」
 * 招待を送信できた（not_hostチェック自体は正しくても、チェック対象の身元が未確認だった）。
 * handleCreatePrivateRoomと同じく、authenticateRequest()で検証済みのplayerIdのみを
 * 送信者の身元として使う——fromPlayerIdはもうbodyで受け取らない。
 */
async function handleSendRoomInvite(request: Request, roomCode: string, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.PRIVATE_ROOM || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Private room backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  const fromPlayerId = auth.playerId

  const body = (await request.json().catch(() => null)) as Partial<SendRoomInviteBody> | null
  if (!body || typeof body.toPlayerId !== 'string') {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'toPlayerId is required' })
  }
  if (fromPlayerId === body.toPlayerId) {
    return json({ ok: false, reason: 'self_invite' satisfies SendRoomInviteReason }, 200)
  }

  const roomRepo = createD1PrivateRoomRepository(env.CHALLENGE_DB)
  const friendsRepo = createD1FriendsRepository(env.CHALLENGE_DB)

  const hostRoomCode = await roomRepo.getActiveRoomForHost(fromPlayerId)
  if (hostRoomCode !== roomCode) {
    return json({ ok: false, reason: 'not_host' satisfies SendRoomInviteReason }, 200)
  }

  const friends = await friendsRepo.areFriends(fromPlayerId, body.toPlayerId)
  if (!friends) {
    return json({ ok: false, reason: 'not_friends' satisfies SendRoomInviteReason }, 200)
  }

  const targetActive = await roomRepo.getActiveRoomForPlayer(body.toPlayerId)
  if (targetActive?.roomCode === roomCode) {
    return json({ ok: false, reason: 'already_member' satisfies SendRoomInviteReason }, 200)
  }

  const stub = env.PRIVATE_ROOM.get(env.PRIVATE_ROOM.idFromName(roomCode))
  const statusRes = await stub.fetch('https://private-room.internal/internal/status')
  const status = (await statusRes.json()) as PrivateRoomStatusResponse
  if (!status.ok || status.closed) {
    return json({ ok: false, reason: 'room_closed' satisfies SendRoomInviteReason }, 200)
  }
  if (status.memberCount >= PRIVATE_ROOM_MAX_MEMBERS) {
    return json({ ok: false, reason: 'full' satisfies SendRoomInviteReason }, 200)
  }

  await roomRepo.createRoomInvite(roomCode, fromPlayerId, body.toPlayerId, Date.now())

  // ベストエフォートのライブpush（失敗しても招待自体の成否には影響しない——上でD1へ永続化済み）。
  if (env.PRESENCE_HUB) {
    const fromProfile = await friendsRepo.getPublicProfile(fromPlayerId)
    if (fromProfile) {
      const presenceStub = env.PRESENCE_HUB.get(env.PRESENCE_HUB.idFromName('global'))
      await presenceStub
        .fetch('https://presence-hub.internal/internal/notify-room-invite', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ toPlayerId: body.toPlayerId, fromProfile, roomCode }),
        })
        .catch(() => {})
    }
  }

  return json({ ok: true }, 200)
}

/** GET /api/rooms/private/:roomCode/invites/outgoing。ロビーの招待モーダルが「招待済み」状態を出すために使う。 */
async function handleListOutgoingRoomInvites(roomCode: string, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB) return json({ ok: true, toPlayerIds: [] }, 200)
  const repo = createD1PrivateRoomRepository(env.CHALLENGE_DB)
  const toPlayerIds = await repo.listOutgoingInvitesForRoom(roomCode)
  return json({ ok: true, toPlayerIds }, 200)
}

/**
 * GET /api/rooms/private/invites/incoming?playerId=X。FRIENDS画面を開いた時、オフライン中に
 * 届いていた招待も含めて必ず拾えるようにする（item 75-77の核心）。
 */
async function handleListIncomingRoomInvites(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB) return json({ ok: true, value: [] }, 200)
  const url = new URL(request.url)
  const playerId = url.searchParams.get('playerId')
  if (!playerId) return errorResponse({ ok: false, error: 'invalid_input', message: 'playerId is required' })
  const roomRepo = createD1PrivateRoomRepository(env.CHALLENGE_DB)
  const friendsRepo = createD1FriendsRepository(env.CHALLENGE_DB)
  const pending = await roomRepo.listPendingInvitesForPlayer(playerId)
  const value = await Promise.all(
    pending.map(async (p) => ({ roomCode: p.roomCode, fromProfile: await friendsRepo.getPublicProfile(p.fromPlayerId), createdAt: p.createdAt })),
  )
  // プロフィールを一度もアップロードしていない相手からの招待は、安全に除外する（架空のプロフィールを作らない）。
  return json({ ok: true, value: value.filter((v): v is { roomCode: string; fromProfile: PublicProfileSnapshot; createdAt: number } => v.fromProfile !== null) }, 200)
}

/**
 * 次フェーズ（FRIENDS/ナビ刷新ラウンド、item 27）: FRIENDS機能のルート群。
 * friend_codes/friend_requests/friendships/player_public_profilesはいずれも既存の
 * CHALLENGE_DB（1個のD1データベース内の別テーブル）を再利用する——private_roomsが
 * 同じCHALLENGE_DBに相乗りした既存パターンをそのまま踏襲し、新しいD1バインディングは
 * 増やさない。
 */
/**
 * Phase9（セキュリティ強化ラウンド、item 3）: 独立レビューで発見——FRIENDS関連の
 * 書き込み系エンドポイント全てが、クライアント主張のplayerId（body/query）をそのまま
 * 「このリクエストの主体」として信用していた。authenticateRequest()で検証済みの
 * playerIdのみを主体として使う——body/queryは今後、相手（target）を指すものだけに限る。
 */
async function handleGetOrCreateFriendCode(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) return errorResponse({ ok: false, error: 'not_configured', message: 'Friends backend is not configured on this environment yet' })
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  const repo = createD1FriendsRepository(env.CHALLENGE_DB)
  const code = await repo.getOrCreateFriendCode(auth.playerId, Date.now())
  return json({ ok: true, code }, 200)
}

async function handleSendFriendRequest(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) return json({ ok: false, reason: 'not_configured' }, 200)
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  const body = (await request.json().catch(() => null)) as Partial<{ toCode: string }> | null
  if (!body || typeof body.toCode !== 'string') {
    return json({ ok: false, reason: 'invalid_code' }, 200)
  }
  const repo = createD1FriendsRepository(env.CHALLENGE_DB)
  const result = await repo.sendRequestByCode(auth.playerId, body.toCode.trim().toUpperCase(), Date.now())
  if (result.status === 'rejected') return json({ ok: false, reason: result.reason }, 200)
  return json({ ok: true, status: result.status }, 200)
}

/**
 * 次フェーズ（FRIENDS/TABLE/ナビ追加調整ラウンド、item 48）: ロビーのメンバーカード→
 * プロフィールから、既に知っているplayerIdへ直接送る（コード入力を経由しない）。
 */
async function handleSendFriendRequestByPlayerId(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) return json({ ok: false, reason: 'not_configured' }, 200)
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  const body = (await request.json().catch(() => null)) as Partial<{ toPlayerId: string }> | null
  if (!body || typeof body.toPlayerId !== 'string') {
    return json({ ok: false, reason: 'invalid_code' }, 200)
  }
  const repo = createD1FriendsRepository(env.CHALLENGE_DB)
  const result = await repo.sendRequestByPlayerId(auth.playerId, body.toPlayerId, Date.now())
  if (result.status === 'rejected') return json({ ok: false, reason: result.reason }, 200)
  return json({ ok: true, status: result.status }, 200)
}

async function handleListIncomingFriendRequests(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) return json({ ok: true, value: [] }, 200)
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  const repo = createD1FriendsRepository(env.CHALLENGE_DB)
  const value = await repo.listIncomingRequests(auth.playerId)
  return json({ ok: true, value }, 200)
}

async function handleRespondToFriendRequest(request: Request, requestId: string, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) return json({ ok: false, reason: 'not_configured' }, 200)
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  const body = (await request.json().catch(() => null)) as Partial<{ action: 'accept' | 'reject' }> | null
  if (!body || (body.action !== 'accept' && body.action !== 'reject')) {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'action is required' })
  }
  const repo = createD1FriendsRepository(env.CHALLENGE_DB)
  const result = await repo.respondToRequest(requestId, auth.playerId, body.action, Date.now())
  if (!result.ok) return json({ ok: false, reason: result.reason }, 200)
  return json({ ok: true }, 200)
}

async function handleListFriends(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) return json({ ok: true, value: [] satisfies FriendSummary[] }, 200)
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  const repo = createD1FriendsRepository(env.CHALLENGE_DB)
  const summaries = await buildFriendSummaries(repo, auth.playerId)
  // presence（ONLINE/PLAYING/OFFLINE）はこのRESTレスポンス時点の推定値を'offline'で
  // 仮置きし、FriendsHomeScreen側がPresenceHubへのWebSocket購読で即座に上書きする
  // （サーバー間でDOへ問い合わせる追加ラウンドトリップをこのエンドポイントには持たせない、
  // というスコープの切り方）。
  const value: FriendSummary[] = summaries.map((s) => ({ ...s, presence: 'offline' }))
  return json({ ok: true, value }, 200)
}

async function handleGetPublicProfile(playerId: string, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB) return errorResponse({ ok: false, error: 'not_configured', message: 'Friends backend is not configured on this environment yet' })
  const repo = createD1FriendsRepository(env.CHALLENGE_DB)
  const profile = await repo.getPublicProfile(playerId)
  if (!profile) return errorResponse({ ok: false, error: 'not_found', message: 'public profile not found' })
  return json({ ok: true, value: profile }, 200)
}

/**
 * 公開プロフィールは「誰のものを見るか」が本質的にtargetであり（他人のプロフィールを
 * 見る機能自体が設計意図）、handleGetPublicProfileはこれまで通り未認証で開いたまま
 * にする。一方、書き込み（自分のプロフィールの更新）は必ず認証済みidentity自身の
 * ものでなければならない——URLのplayerIdは今後、書き込み先の決定には一切使わない。
 */
async function handleUpsertPublicProfile(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) return errorResponse({ ok: false, error: 'not_configured', message: 'Friends backend is not configured on this environment yet' })
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  const body = (await request.json().catch(() => null)) as Partial<{ profile: PublicProfileSnapshot }> | null
  if (!body || !body.profile) return errorResponse({ ok: false, error: 'invalid_input', message: 'profile is required' })
  const repo = createD1FriendsRepository(env.CHALLENGE_DB)
  // [称号3つ表示ラウンド] subTitleIdsはnickname等と違い「偽装すると実害が出る」種類の値
  // （DOPA PASS限定機能の無断利用）のため、他の自己申告スナップショット列とは異なり
  // 必ずサーバー側で検証する。クライアントが何を送ってきても、getPassState()が
  // 確認した実際のDOPA PASS所有状態がfalseなら[null, null]へ強制する(CEO指示「無料
  // ユーザーによるサブ称号偽装を防止」)。
  const passState = await getPassState(env.CHALLENGE_DB, auth)
  // [国・地域設定ラウンド] countryCodeは自己申告だが、ISO 3166-1 alpha-2の既知コードでない
  // 値はnull(未設定)へ正規化する——他のスナップショット列(nickname等)と同じく偽装の実害が
  // 無いため検証自体は不要だが、無効な文字列がそのままDBに入りIntl.DisplayNames等の
  // 表示側で予期しない値を扱わされることだけは避ける。
  const sanitizedProfile: PublicProfileSnapshot = {
    ...body.profile,
    subTitleIds: passState.owned ? (body.profile.subTitleIds ?? [null, null]) : [null, null],
    countryCode: isValidCountryCode(body.profile.countryCode) ? body.profile.countryCode : null,
  }
  await repo.upsertPublicProfile(auth.playerId, sanitizedProfile)
  return json({ ok: true }, 200)
}

/**
 * 次フェーズ（FRIENDS/TABLE/ナビ追加調整ラウンド、item 48）: GET
 * /api/friends/relationship?targetId=Y。ロビーのメンバーカード→
 * FriendProfileScreenの「フレンド申請」ボタン表示判断に使う。viewerId（自分自身）は
 * 必ず認証済みidentityから取る——targetIdのみクエリで指定するtargetとして残す。
 */
async function handleGetRelationshipStatus(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) return json({ ok: true, status: 'none' }, 200)
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  const url = new URL(request.url)
  const targetId = url.searchParams.get('targetId')
  if (!targetId) return errorResponse({ ok: false, error: 'invalid_input', message: 'targetId is required' })
  const repo = createD1FriendsRepository(env.CHALLENGE_DB)
  const status = await repo.getRelationshipStatus(auth.playerId, targetId)
  return json({ ok: true, status }, 200)
}

/**
 * 次フェーズ（ゲーム機能クローズラウンド、item 80）: POST /api/friends/remove。
 * friendshipsの正準1行だけを消す——Challenge履歴・ルーム対戦履歴・World Battle履歴は
 * どれも別テーブルのため構造的に一切触れない。削除後はどちらからでも新しいフレンド
 * 申請を送り直せる（sendRequestCoreのexistingFriendshipチェックが素通りするため）。
 * 自分自身（認証済みidentity）からのみ外せる——friendPlayerIdはtargetとして残す。
 */
async function handleRemoveFriend(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) return errorResponse({ ok: false, error: 'not_configured', message: 'Friends backend is not configured on this environment yet' })
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  const body = (await request.json().catch(() => null)) as Partial<{ friendPlayerId: string }> | null
  if (!body || typeof body.friendPlayerId !== 'string') {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'friendPlayerId is required' })
  }
  const repo = createD1FriendsRepository(env.CHALLENGE_DB)
  await repo.removeFriend(auth.playerId, body.friendPlayerId)
  return json({ ok: true }, 200)
}

/**
 * iOS化・認証基盤ラウンド（設計書§2,4）: 初回起動時に1度だけ呼ばれる、新しいplayerId+
 * deviceSecretの発行。env.AUTH_SECRETが未設定の間（CEOがまだCloudflare secretを設定して
 * いないロールアウト初期）はnot_configuredを返し、クライアント（auth/deviceAuthClient.ts）
 * 側はそれを「認証はまだ有効化されていない」として黒塗りに扱い、既存の無認証リクエストへ
 * フォールバックする——secretが設定されるまでは一切の既存動作に影響しない。
 *
 * [Phase9] 独立レビューで発見された問題への対応(item 1): 以前はクライアントが
 * 自己申告したplayerIdをそのまま受け取っていたが、これは「誰が先に登録を取るか」の
 * 競争を一切防げず、既存ゲーム機能がいくつかの経路で無認証のままplayerIdを露出させて
 * いる（GET /api/challenges/:id・友達と対戦のルーム状態broadcast等）ことと組み合わさって、
 * 実際のアカウント乗っ取りが成立し得た。playerId自体をリクエストボディから受け取らなく
 * なり、auth.registerDevice()がサーバー側でcrypto.randomUUID()により生成する
 * ——横取りの対象になるIDが登録されるまで存在しないため、競争自体が構造的に成立しない。
 */
async function handleRegisterDevice(_request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Device auth backend is not configured on this environment yet' })
  }
  const result = await registerDevice(env.CHALLENGE_DB, Date.now())
  if (!result.ok) {
    // crypto.randomUUID()の5回連続衝突は実質あり得ないが、万一のために503として返す
    // （クライアントはリトライすればよい——not_configuredと同じ「一時的、既存動作には
    // 影響しない」扱い）。
    return json({ ok: false, error: result.reason }, 503)
  }
  return json({ ok: true, playerId: result.playerId, deviceSecret: result.deviceSecret }, 200)
}

/** 登録済みのplayerId+deviceSecretから短命トークンを発行する。 */
async function handleIssueDeviceToken(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Device auth backend is not configured on this environment yet' })
  }
  const body = (await request.json().catch(() => null)) as Partial<{ playerId: string; deviceSecret: string }> | null
  if (!body || typeof body.playerId !== 'string' || typeof body.deviceSecret !== 'string') {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'playerId and deviceSecret are required' })
  }
  const result = await issueDeviceToken(env.CHALLENGE_DB, env.AUTH_SECRET, body.playerId, body.deviceSecret, Date.now())
  if (!result.ok) return json({ ok: false, error: result.reason }, 401)
  return json({ ok: true, token: result.token, expiresAtMs: result.expiresAtMs }, 200)
}

/**
 * [Phase8] CEO決定によりメールOTPを廃止し、Googleログイン/Appleサインインに置き換えた。
 *
 * サインインフロー開始時にクライアントが最初に呼ぶ。このデバイス向けの使い切りnonceを
 * 発行する——クライアントはこれをGoogle Identity Services / Sign in with Apple JSの
 * `nonce`オプションへそのまま渡し、戻ってきたIDトークンのnonceクレームと後で
 * サーバー側が照合する（リプレイ対策）。認証済みであることを要求する（まだトークンを
 * 持たない完全な初回起動時はhandleRegisterDevice→handleIssueDeviceTokenを先に
 * 呼んでいる前提——ゲストとしての最小限の認証はこの時点で既に存在する）。
 */
async function handleRequestAuthNonce(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Account backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  const nonce = await issueAuthNonce(env.CHALLENGE_DB, auth.playerId, Date.now())
  return json({ ok: true, nonce }, 200)
}

type SignInResult = { ok: true; accountId: string; token: string; expiresAtMs: number } | { ok: false; reason: string }

/**
 * Google/Apple共通の「IDトークン検証が成功した後」の処理。findOrCreateAccountByEmailの
 * 代わりにfindOrCreateAccountByProviderIdentityを使う点以外は、旧handleVerifyOtpの
 * アカウント連携・Heart/PASSコピー・新トークン発行ロジックと全く同じ。
 */
async function completeProviderSignIn(env: Env, auth: { playerId: string }, provider: AuthProvider, subject: string, email: string | null, nowMs: number): Promise<SignInResult> {
  const db = env.CHALLENGE_DB!
  const accountId = await findOrCreateAccountByProviderIdentity(db, provider, subject, email, nowMs)
  await linkDeviceToAccount(db, auth.playerId, accountId, nowMs)
  // デバイス単体で貯めていたDOPA PASS・Heartを、アカウント側へ「コピー」する（移動ではない
  // ——device側の行はIAP restore等のために残す）。既にアカウント側に実績がある場合は
  // 二重クレジットしない（promoteDeviceToAccount内部のON CONFLICT DO NOTHING等）。
  await promoteDeviceToAccount(db, auth.playerId, accountId, nowMs)
  // [オンラインランキング正式実装] ソロモードの自己ベストも、PASS/Heartと同じタイミングで
  // device→accountへ「コピー」する（device側の行は消さない）。
  await mergeDeviceRankingIntoAccount(db, auth.playerId, accountId, nowMs)

  // 連携直後、クライアントが2回目のリクエストを往復させずに済むよう、新しい状態を
  // 反映した新トークンをここで即座に発行する（直前にbumpDeviceTokenVersionしたばかりの
  // deviceTokenVersionを読み直すため、DBへ問い合わせて最新値を取得する）。
  const deviceRow = await db.prepare(`SELECT token_version FROM device_credentials WHERE player_id = ?`).bind(auth.playerId).first<{ token_version: number }>()
  const token = await buildTokenForPlayer(db, env.AUTH_SECRET!, auth.playerId, deviceRow?.token_version ?? 1, nowMs)
  return { ok: true, accountId, token, expiresAtMs: nowMs + TOKEN_TTL_MS }
}

/**
 * POST /api/auth/google。body: { idToken: string }（Google Identity Servicesの
 * credentialレスポンスがそのままこれ）。既に認証済みのBearerトークンを要求し、
 * 「どのplayerIdを連携するか」は常にこのトークンが指すplayerIdを使う
 * （bodyのplayerIdは一切信用しない——旧handleVerifyOtpと同じ理由）。
 */
async function handleSignInGoogle(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Account backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  const body = (await request.json().catch(() => null)) as Partial<{ idToken: string }> | null
  if (!body || typeof body.idToken !== 'string' || body.idToken.length === 0) {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'idToken is required' })
  }

  const nowMs = Date.now()
  const expectedNonce = (await consumeAuthNonce(env.CHALLENGE_DB, auth.playerId, nowMs)) ?? undefined
  const verification = await verifyGoogleIdToken(env, body.idToken, nowMs, expectedNonce)
  if (!verification.ok) {
    const status = verification.reason === 'not_configured' ? 503 : 401
    return json({ ok: false, error: verification.reason }, status)
  }

  const result = await completeProviderSignIn(env, auth, 'google', verification.identity.subject, verification.identity.email, nowMs)
  if (!result.ok) return json({ ok: false, error: result.reason }, 500)
  return json({ ok: true, accountId: result.accountId, token: result.token, expiresAtMs: result.expiresAtMs }, 200)
}

/** POST /api/auth/apple。handleSignInGoogleと全く同じ構造（provider判定だけが異なる）。 */
async function handleSignInApple(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Account backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  const body = (await request.json().catch(() => null)) as Partial<{ idToken: string }> | null
  if (!body || typeof body.idToken !== 'string' || body.idToken.length === 0) {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'idToken is required' })
  }

  const nowMs = Date.now()
  const expectedNonce = (await consumeAuthNonce(env.CHALLENGE_DB, auth.playerId, nowMs)) ?? undefined
  const verification = await verifyAppleIdToken(env, body.idToken, nowMs, expectedNonce)
  if (!verification.ok) {
    const status = verification.reason === 'not_configured' ? 503 : 401
    return json({ ok: false, error: verification.reason }, status)
  }

  const result = await completeProviderSignIn(env, auth, 'apple', verification.identity.subject, verification.identity.email, nowMs)
  if (!result.ok) return json({ ok: false, error: result.reason }, 500)
  return json({ ok: true, accountId: result.accountId, token: result.token, expiresAtMs: result.expiresAtMs }, 200)
}

/**
 * POST /api/auth/link。「今サインイン済みのアカウントへ、別のサインイン方法を追加で
 * 連携する」という、ユーザーの明示的な操作専用のエンドポイント（CEOの指示
 * 「メールアドレスの一致だけで別アカウントを自動統合しないでください」を満たすための、
 * 唯一の統合経路）。body: { provider: 'google'|'apple', idToken: string }。
 *
 * 呼び出し元は既にアカウント連携済みのBearerトークンを要求する（auth.accountIdが
 * 無ければ、まず/api/auth/google・/api/auth/appleでサインインしてもらう）。
 */
async function handleLinkProviderIdentity(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Account backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  if (!auth.accountId) return json({ ok: false, error: 'not_signed_in' }, 403)

  const body = (await request.json().catch(() => null)) as Partial<{ provider: string; idToken: string }> | null
  if (!body || (body.provider !== 'google' && body.provider !== 'apple') || typeof body.idToken !== 'string' || body.idToken.length === 0) {
    return errorResponse({ ok: false, error: 'invalid_input', message: "provider must be 'google' or 'apple', idToken is required" })
  }

  const nowMs = Date.now()
  const expectedNonce = (await consumeAuthNonce(env.CHALLENGE_DB, auth.playerId, nowMs)) ?? undefined
  const verification = body.provider === 'google' ? await verifyGoogleIdToken(env, body.idToken, nowMs, expectedNonce) : await verifyAppleIdToken(env, body.idToken, nowMs, expectedNonce)
  if (!verification.ok) {
    const status = verification.reason === 'not_configured' ? 503 : 401
    return json({ ok: false, error: verification.reason }, status)
  }

  const result = await linkProviderIdentityToAccount(env.CHALLENGE_DB, auth.accountId, body.provider, verification.identity.subject, verification.identity.email, nowMs)
  if (!result.ok) return json({ ok: false, error: result.reason }, 409)
  return json({ ok: true }, 200)
}

/**
 * iOS化・認証基盤ラウンド（設計書§9,10）: このユーザー（ゲスト=デバイス単位／
 * アカウント連携済み=アカウント単位）の、サーバー権威のDOPA PASS所有状態＋Heart残高。
 * クライアントのlocalStorageの値は一切参照しない——必ず認証済みのplayerId/accountIdから
 * D1上の実データだけを返す。
 */
async function handleGetMeState(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Entitlement backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  const nowMs = Date.now()
  const [pass, heart] = await Promise.all([getPassState(env.CHALLENGE_DB, auth), getEffectiveHeartState(env.CHALLENGE_DB, auth, nowMs)])
  return json({ ok: true, pass, heart }, 200)
}

/**
 * [オンラインランキング正式実装] ソロモード(DOPA RUSH/ENDLESS)の公式プレイ開始時に呼ぶ。
 * worker/rankingRepository.ts issueRunToken()のコメント参照——発行したrunTokenは
 * POST /api/ranking/submitで1回だけ消費できる。
 */
async function handleRankingStartRun(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Ranking backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'request body must be valid JSON' })
  }
  const category = (raw as { category?: unknown } | null)?.category
  if (typeof category !== 'string') return errorResponse({ ok: false, error: 'invalid_input', message: 'category is required' })

  const result = await issueRunToken(env.CHALLENGE_DB, auth, category, Date.now())
  if (!result.ok) return json({ ok: false, error: result.reason }, 400)
  return json({ ok: true, token: result.token, expiresAtMs: result.expiresAtMs }, 200)
}

/**
 * [オンラインランキング正式実装] ソロモードの自己ベスト更新時に呼ぶ。
 * worker/rankingRepository.ts submitSoloRun()が、トークン・境界値・経過時間・
 * レート制限の全検証を行う。失敗してもHTTP 200（既存のAppleサーバー通知等と同じ方針とは
 * 異なり、ここはクライアントが結果をUIに出せるよう理由を正しく返す必要があるため400で返す）
 * ではなく、理由を含むエラーレスポンスを返す。
 */
async function handleRankingSubmit(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Ranking backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'request body must be valid JSON' })
  }
  const body = raw as {
    token?: unknown
    category?: unknown
    value?: unknown
    nickname?: unknown
    avatar?: unknown
    equippedTitleId?: unknown
    countryCode?: unknown
  } | null
  if (typeof body?.token !== 'string' || typeof body.category !== 'string' || typeof body.value !== 'number') {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'token, category, value are required' })
  }

  const fields = validateRankingSubmitFields(body)
  if (!fields.ok || !fields.value) {
    return errorResponse({ ok: false, error: 'invalid_input', message: fields.message ?? 'nickname/avatar/equippedTitleId are invalid' })
  }

  const result = await submitSoloRun(
    env.CHALLENGE_DB,
    auth,
    {
      token: body.token,
      category: body.category,
      value: body.value,
      nickname: fields.value.nickname,
      avatarJson: fields.value.avatarJson,
      equippedTitleId: fields.value.equippedTitleId,
      countryCode: fields.value.countryCode,
    },
    Date.now(),
  )
  if (!result.ok) return json({ ok: false, error: result.reason }, 400)
  return json({ ok: true, isNewBest: result.isNewBest, value: result.value }, 200)
}

/**
 * [過去記録のランキング移行ラウンド] ランキング実装以前からの自己ベストを一度だけサーバーに
 * 反映する。submitSoloRun()とは別経路(旧記録は「今まさにプレイした」という前提の
 * トークン・経過時間検証とは相性が悪いため)。不正対策はrankingRepository.ts
 * migrateLegacyBest()のコメントを参照。
 */
async function handleRankingMigrateLegacy(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Ranking backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'request body must be valid JSON' })
  }
  const body = raw as {
    category?: unknown
    value?: unknown
    nickname?: unknown
    avatar?: unknown
    equippedTitleId?: unknown
    countryCode?: unknown
  } | null
  if (typeof body?.category !== 'string' || typeof body.value !== 'number') {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'category, value are required' })
  }

  const fields = validateRankingSubmitFields(body)
  if (!fields.ok || !fields.value) {
    return errorResponse({ ok: false, error: 'invalid_input', message: fields.message ?? 'nickname/avatar/equippedTitleId are invalid' })
  }

  const result = await migrateLegacyBest(
    env.CHALLENGE_DB,
    auth,
    {
      category: body.category,
      value: body.value,
      nickname: fields.value.nickname,
      avatarJson: fields.value.avatarJson,
      equippedTitleId: fields.value.equippedTitleId,
      countryCode: fields.value.countryCode,
    },
    Date.now(),
  )
  if (!result.ok) return json({ ok: false, error: result.reason }, 400)
  return json({ ok: true, applied: result.applied, value: result.value }, 200)
}

/**
 * [オンラインランキング正式実装] 指定カテゴリの上位TOP_LIMIT件(同率含む)。ログイン・DOPA PASS・
 * HEARTのいずれも不要(読み取り専用)。
 * [順位表示統一ラウンド] 件数はRANKING_TOP_LIMIT(クライアント側の「ランク外」判定閾値と同じ値)を使う。
 */
async function handleRankingTop(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Ranking backend is not configured on this environment yet' })
  }
  const category = new URL(request.url).searchParams.get('category') ?? ''
  if (isSoloRankingCategory(category)) {
    return json({ ok: true, entries: await getSoloTop(env.CHALLENGE_DB, category, RANKING_TOP_LIMIT) }, 200)
  }
  if (isBattleRankingCategory(category)) {
    return json({ ok: true, entries: await getBattleTop(env.CHALLENGE_DB, category, RANKING_TOP_LIMIT) }, 200)
  }
  return errorResponse({ ok: false, error: 'invalid_input', message: 'unknown category' })
}

/** [オンラインランキング正式実装] 自分の順位＋自己ベスト(全世界での位置)。未プレイなら両方null。 */
async function handleRankingMe(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Ranking backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  const category = new URL(request.url).searchParams.get('category') ?? ''
  if (isSoloRankingCategory(category)) {
    return json({ ok: true, ...(await getSoloMyRank(env.CHALLENGE_DB, auth, category)) }, 200)
  }
  if (isBattleRankingCategory(category)) {
    return json({ ok: true, ...(await getBattleMyRank(env.CHALLENGE_DB, auth.playerId, category)) }, 200)
  }
  return errorResponse({ ok: false, error: 'invalid_input', message: 'unknown category' })
}

/**
 * [ランキング×プロフィール連携ラウンド2] GET /api/ranking/profile?identityKey=...。
 * ランキング行をタップした際の「その他の記録を見る」向け、全6カテゴリの自己ベスト＋順位と
 * 最新の装着中称号・ニックネーム・アイコン・DOPA PASS所有状態をまとめて返す。
 *
 * 認証不要（ゲストも閲覧可能、というCEO指示）。identityKeyは既にクライアントが受け取って
 * いるランキング一覧のentry.identityKeyをそのまま渡すだけで、個人情報を含む値ではない
 * （device:<ランダムなplayerId>またはaccount:<ランダムなaccountId>の文字列）。返す内容も
 * 既存のランキング上位100件・自分の順位で既に公開済みの情報の範囲内（PASS限定の詳細分析・
 * 非公開の全履歴は一切含まない）。
 */
async function handleRankingProfile(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Ranking backend is not configured on this environment yet' })
  }
  const identityKey = new URL(request.url).searchParams.get('identityKey') ?? ''
  if (!identityKey.startsWith('device:') && !identityKey.startsWith('account:')) {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'identityKey must start with device: or account:' })
  }
  const profile = await getRankingProfile(env.CHALLENGE_DB, identityKey)
  return json({ ok: true, value: profile }, 200)
}

/**
 * countdown開始時のHeart消費。DOPA PASS所有者は残高を変更せず常に成功する
 * （entitlementsRepository.consumeHeart参照）。原子的な条件付きUPDATEのため、
 * 同じ識別子への同時リクエストが二重に消費を成功させることはない。
 */
async function handleConsumeHeart(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Entitlement backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  const result = await consumeHeart(env.CHALLENGE_DB, auth, Date.now())
  if (!result.ok) return json({ ok: false, error: result.reason, remaining: result.remaining }, 409)
  return json({ ok: true, remaining: result.remaining, bypassed: result.bypassed }, 200)
}

/**
 * 独立レビューで発見された問題への対応（item 2）: 以前はsourceが'rewarded_ad'/'share_reward'の
 * どちらでも、呼び出し元の自己申告をそのまま信じて無条件に+1していた——真正性の検証も
 * サーバー側の上限も無く、認証済みトークンさえあればcurl/devtoolsから何度でも叩いて
 * 無限に無料Heartを得られた。
 *
 * 'rewarded_ad'はこのエンドポイントからは完全に撤去した。Phase5で実装済みのAdMob SSV
 * （GET /api/ads/reward-session → 広告視聴 → GET /api/ads/ssv-callback、Googleの署名で
 * 実際の視聴イベントを検証し、recipient bindingで受取人を固定した上でgrantHeartする）が
 * 既に正規かつ唯一の「広告視聴によるHeart付与」経路であるため、ここへ重複した無検証の
 * 経路を残す理由が無い。
 *
 * 'share_reward'はX上で実際にシェアしたかどうかをサーバー側から暗号学的に証明する手段が
 * 存在しないため、client側の自己申告自体は今回も信頼するしかない——ただし
 * entitlementsRepository.grantShareReward()が、config/shareRewardConfig.tsの
 * SHARE_REWARD_DAILY_CAP（1日2回）をサーバー側で強制し、かつresultIdごとの重複付与も
 * 防ぐ。
 */
async function handleGrantHeart(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Entitlement backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  const body = (await request.json().catch(() => null)) as Partial<{ source: string; resultId: string }> | null
  if (!body || body.source !== 'share_reward') {
    return errorResponse({
      ok: false,
      error: 'invalid_input',
      message: "source must be 'share_reward' (rewarded_ad grants go through /api/ads/reward-session + /api/ads/ssv-callback instead)",
    })
  }
  if (typeof body.resultId !== 'string' || body.resultId.length === 0) {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'resultId is required for share_reward' })
  }

  const result = await grantShareReward(env.CHALLENGE_DB, auth, Date.now(), body.resultId)
  if (!result.ok) return json({ ok: false, error: result.reason }, 409)
  return json({ ok: true, remaining: result.remaining }, 200)
}

/**
 * QA専用: DOPA PASSの付与（実決済を一切介さない）。env.ENVIRONMENT !== 'preview'の間は
 * 404を返し、本番相当の環境では到達不能にする（wrangler.toml参照）。
 */
async function handleDevGrantPass(request: Request, env: Env): Promise<Response> {
  if (env.ENVIRONMENT !== 'preview') {
    return json({ ok: false, error: 'not_found' }, 404)
  }
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Entitlement backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  const body = (await request.json().catch(() => null)) as Partial<{ isLaunchCampaignPurchaser: boolean }> | null
  await grantPass(env.CHALLENGE_DB, auth, Date.now(), 'qa_dev', body?.isLaunchCampaignPurchaser === true)
  return json({ ok: true }, 200)
}

/**
 * iOS化・認証基盤ラウンド（設計書§11）: StoreKit2のpurchase()に渡すappAccountToken
 * （UUID）を、現在の認証済みidentityから決定的に導出して返す。サーバー側に
 * 「誰がどのUUIDを使っているか」を別途保存する必要がない——購入検証時に
 * 同じ計算をもう一度行うだけで期待値が得られる。
 */
async function handleGetIapAppAccountToken(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Entitlement backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  const token = await deriveAppAccountToken(expectedAppAccountTokenIdentity(auth))
  // [token_mismatch調査] 購入開始時に発行したidentity/tokenを記録しておき、検証失敗時の
  // 診断記録と突き合わせることで「購入開始から検証までの間にidentityが変化していないか」を
  // 実ログから確認できるようにする（recordTokenIssuedのコメント参照、秘密情報は含まない）。
  await recordTokenIssued(env.CHALLENGE_DB, auth, token, Date.now())
  return json({ ok: true, appAccountToken: token }, 200)
}

/**
 * 購入直後、クライアントがStoreKit2から得たtransactionIdをここへ送る。実際の検証は
 * appleIap.verifyAndGrantPurchase（Appleへの直接pull + 商品ID/バンドルID/
 * appAccountToken/リファンド状態の確認）に委譲する。restorePurchases()も、
 * 同じtransactionIdを再送するだけで同じこの関数を通る（既に処理済みなら
 * alreadyProcessed:trueを返すだけで、二重付与にはならない）。
 */
async function handleVerifyIapPurchase(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Entitlement backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  const body = (await request.json().catch(() => null)) as Partial<{ transactionId: string }> | null
  if (!body || typeof body.transactionId !== 'string' || body.transactionId.length === 0) {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'transactionId is required' })
  }

  let result: Awaited<ReturnType<typeof verifyAndGrantPurchase>>
  try {
    result = await verifyAndGrantPurchase(env.CHALLENGE_DB, env, auth, body.transactionId, Date.now())
  } catch (error) {
    // [第2回post-QA統合ラウンド P0-2深掘り] verifyAndGrantPurchase内部(署名鍵の
    // インポート/JWT署名、appleIap.ts signAppStoreServerJwt)が、鍵の形式不正等で
    // 想定外の例外を投げた場合、これまでは最上位のexport default fetch()まで
    // キャッチされずに伝播し、Cloudflareの汎用500エラー(JSONボディを持たない)に
    // なっていた。クライアント側はres.json()が失敗して body=null → reason='error'
    // のフォールバックへ丸められ、「結果整合性待ちでApple側がまだ見つけられない」
    // ケースと見分けがつかなかった——この2つは全く異なる対処(前者は自然に解消する、
    // 後者はCEOに登録してもらったApple API キー自体を再確認する必要がある)が必要。
    // ここで明示的に捕捉し、内部エラーだと分かる専用のreasonコードを返す。
    console.error('iap_verify_unexpected_error', { message: error instanceof Error ? error.message : String(error) })
    return json({ ok: false, error: 'internal_error' }, 500)
  }
  if (!result.ok) {
    // [post-QA統合ラウンド P0-1] 実機で「購入を完了できませんでした」しか出ず原因を特定できなかった
    // 問題への対応: 安全な診断情報（判定結果のreasonコードと、サインイン済みかどうかの真偽値だけ）に
    // 限定してログへ残す——transactionId・JWS・secret・個人情報は一切出力しない。
    console.error('iap_verify_failed', { reason: result.reason, hasAccountId: !!auth.accountId })
    const status = result.reason === 'not_configured' ? 503 : 400
    return json({ ok: false, error: result.reason }, status)
  }
  return json({ ok: true, alreadyProcessed: result.alreadyProcessed }, 200)
}

/**
 * Apple Server Notifications V2。届いたペイロードは信用の起点にせず、REFUND/REVOKEの
 * originalTransactionIdを「再確認のきっかけ」として使い、実際の剥奪は
 * appleIap.revokePassForOriginalTransaction（このWorker自身のiap_transactions記録に
 * 基づく）で行う。Appleはこのエンドポイントに到達性確認（テスト通知）も送ってくるため、
 * パース不能なペイロードでも常に200を返す（Appleのリトライを無駄に誘発しない）。
 */
/** JWSの中身（署名検証はしない——handleIapNotificationでの用途はauth.ts冒頭のコメント参照）をデコードするだけの関数。 */
function decodeUnverifiedJwsPayload<T>(jws: string): T | null {
  const parts = jws.split('.')
  if (parts.length !== 3) return null
  try {
    const padded = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return JSON.parse(new TextDecoder().decode(bytes)) as T
  } catch {
    return null
  }
}

async function handleIapNotification(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB) return json({ ok: true }, 200)

  const body = (await request.json().catch(() => null)) as Partial<{ signedPayload: string }> | null
  if (!body || typeof body.signedPayload !== 'string') return json({ ok: true }, 200)

  const notification = decodeUnverifiedJwsPayload<{ notificationType?: string; data?: { signedTransactionInfo?: string } }>(body.signedPayload)
  if (!notification || (notification.notificationType !== 'REFUND' && notification.notificationType !== 'REVOKE')) {
    return json({ ok: true }, 200)
  }
  const transactionInfo = notification.data?.signedTransactionInfo
  if (!transactionInfo) return json({ ok: true }, 200)
  const transactionPayload = decodeUnverifiedJwsPayload<{ originalTransactionId?: string }>(transactionInfo)
  if (transactionPayload?.originalTransactionId) {
    await revokePassForOriginalTransaction(env.CHALLENGE_DB, transactionPayload.originalTransactionId, Date.now())
  }
  return json({ ok: true }, 200)
}

/** 広告視聴**開始前**に呼ぶ。この認証済みリクエストのidentityをsession_idへ結び付けて返す。 */
async function handleCreateAdRewardSession(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Ad reward backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  const sessionId = await createRewardSession(env.CHALLENGE_DB, auth, Date.now())
  return json({ ok: true, sessionId }, 200)
}

/**
 * AdMobがGETで直接呼ぶSSVコールバック。クライアントの認証トークンは一切関与しない
 * （Google側のURLパラメータ＋署名だけで届く）——受取人の決定はsrc/worker/admobSsv.ts
 * のprocessSsvCallback内でsession_idを逆引きして行う。Appleのサーバー通知と同じ方針で、
 * 処理できない/拒否したケースでもリトライを誘発しないよう常に200を返す。
 */
async function handleAdMobSsvCallback(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB) return json({ ok: true }, 200)
  const result = await processSsvCallback(env.CHALLENGE_DB, new URL(request.url), Date.now())
  return json(result, 200)
}

/**
 * [最終ビルド準備ラウンド] クライアントが広告視聴直後の約6秒ポーリングでSSVの到着を
 * 確認できなかったsession_idについて、後から「もう付与済みになっているか」だけを
 * 安全に尋ね直すための読み取り専用エンドポイント（admobSsv.ts getRewardSessionStatus参照）。
 * 認証済みidentityと紐付かないsession_idは常にnot_found扱いにする。
 */
async function handleGetAdRewardSessionStatus(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Ad reward backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  const sessionId = new URL(request.url).searchParams.get('sessionId')
  if (!sessionId) return json({ ok: false, error: 'missing_session_id' }, 400)

  const status = await getRewardSessionStatus(env.CHALLENGE_DB, auth, sessionId)
  return json({ ok: true, status }, 200)
}

/**
 * iOS化・認証基盤ラウンド（設計書§10、Apple Guideline 5.1.1(v)）: このデバイス自身の
 * アカウント削除。アカウント未連携のゲストにとっては、これが実質的な「アカウント削除」。
 * アカウント連携済みの場合は、このデバイスの紐付けだけを外す（アカウント本体・他デバイスは
 * 残る——別のデバイスを「削除」したい時は、そのデバイス自身から呼ぶ想定）。
 */
async function handleDeleteDevice(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Account backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)

  await deleteDevice(env.CHALLENGE_DB, auth.playerId)
  return json({ ok: true }, 200)
}

/**
 * iOS化・認証基盤ラウンド（設計書§10、Apple Guideline 5.1.1(v)）: アカウント全体の削除。
 * アカウント未連携（ゲスト）の場合は400——「アカウント」自体が存在しないため、
 * DELETE /api/deviceを使うべきケース。
 */
async function handleDeleteAccount(request: Request, env: Env): Promise<Response> {
  if (!env.CHALLENGE_DB || !env.AUTH_SECRET) {
    return errorResponse({ ok: false, error: 'not_configured', message: 'Account backend is not configured on this environment yet' })
  }
  const auth = await authenticateRequest(request, env)
  if (!auth) return json({ ok: false, error: 'unauthorized' }, 401)
  if (!auth.accountId) {
    return errorResponse({ ok: false, error: 'invalid_input', message: 'this device is not linked to an account; use DELETE /api/device instead' })
  }

  await deleteAccount(env.CHALLENGE_DB, auth.accountId)
  return json({ ok: true }, 200)
}

/**
 * iOS化・認証基盤ラウンド（設計書§5）: CapacitorのWKWebView（`capacitor://localhost`）
 * からの実機fetchは、Web版（同一オリジン）とは異なりCORSの対象になる。Authorization
 * ヘッダを読むエンドポイントがあるため `*` は使わず、isAllowedOrigin()で明示的に
 * 許可したオリジンにだけAccess-Control-Allow-Originを返す。
 */
async function routeRequest(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    /**
     * 次フェーズ（ゲーム機能クローズラウンド、item 82）: /s/:id（X結果シェアURL）だけ、
     * wrangler.tomlのrun_worker_firstへ追加した分だけWorkerを必ず経由する。
     * クローラー（X等のリンクプレビュー）にはOGPカードを、それ以外の実際のユーザーには
     * 従来通りの完全なSPA（env.ASSETS.fetch経由、/api/*以外の全パスが元々受けていたのと
     * 同じ静的配信）をそのまま返す——resolveShareLandingDestination()の差し込み点や
     * ResultShareLandingScreen.tsx自体は一切変更しない。
     */
    /**
     * 次フェーズ（ゲーム機能クローズラウンド、item 90-91）: /s/:resultId/image.png——
     * その結果専用に動的生成されるog:image本体（PNG）。クローラーかどうかは問わず常に
     * 画像を返す（Xの画像取得インフラのUAはリンクプレビュー取得時のUAとは別物であり得る
     * ため、ここではUA判定を一切行わない）。壊れた/デコードできないresultIdには架空の
     * 画像を作らず404を返す。
     */
    /**
     * 次フェーズ（iOS化ラウンド、作業B-3）: Universal Links用のApple App Site Association。
     * 拡張子無し・Content-Type: application/jsonが必須（Appleの要件）のため、静的アセット
     * 配信のContent-Type推定に委ねず、ここで明示的に返す。
     */
    if (url.pathname === '/.well-known/apple-app-site-association') {
      return new Response(buildAppleAppSiteAssociation(env.APPLE_TEAM_ID), { status: 200, headers: { 'content-type': 'application/json' } })
    }

    /**
     * 次フェーズ（iOS化ラウンド、作業B-6）: App Store Connectのプライバシーポリシー/
     * サポートURL欄に使う安定した実URL。SPA（React）を経由させず、素のHTMLを直接返す
     * （審査ツール・クローラーからも確実に読めるようにするため）。
     */
    if (url.pathname === '/legal/privacy') {
      return new Response(buildPrivacyPolicyHtml(), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })
    }
    if (url.pathname === '/legal/terms') {
      return new Response(buildTermsOfServiceHtml(), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })
    }
    if (url.pathname === '/support') {
      return new Response(buildSupportPageHtml(), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })
    }

    const resultImageMatch = /^\/s\/([^/]+)\/image\.png$/.exec(url.pathname)
    if (resultImageMatch) {
      const payload = decodeResultSharePayload(decodeURIComponent(resultImageMatch[1]))
      if (!payload) return new Response('not found', { status: 404 })
      return renderOgImagePng(buildResultImageHtml(payload))
    }

    const resultShareMatch = /^\/s\/([^/]+)\/?$/.exec(url.pathname)
    if (resultShareMatch) {
      if (isCrawlerUserAgent(request.headers.get('User-Agent'))) {
        const html = buildResultOgpHtml(url.origin, decodeURIComponent(resultShareMatch[1]))
        if (html) return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })
      }
      if (env.ASSETS) return env.ASSETS.fetch(request)
    }

    /**
     * 次フェーズ（item 92）: /challenge/:id・/challenge/:id/image.png——既存のChallenge
     * ゲームロジック（作成/参加/勝敗/履歴/URL構造）には一切触れず、OGP（クローラー向け
     * メタタグ＋動的画像）だけを追加する。/s/:idと同じ構造（クローラーにはOGP、それ以外は
     * env.ASSETS.fetchで従来通りのSPA＝ChallengeReceiveScreen.tsxへフォールスルー）。
     * ChallengeはresultIdのような自己記述ペイロードではなくD1の行そのものなので、
     * CHALLENGE_DBから実際のレコードを読んでから組み立てる（架空のChallengeを作らない）。
     */
    const challengeImageMatch = /^\/challenge\/([^/]+)\/image\.png$/.exec(url.pathname)
    if (challengeImageMatch) {
      if (!env.CHALLENGE_DB) return new Response('not found', { status: 404 })
      const challengeId = decodeURIComponent(challengeImageMatch[1])
      if (!isValidChallengeId(challengeId)) return new Response('not found', { status: 404 })
      const challenge = await createD1ChallengeRepository(env.CHALLENGE_DB).getById(challengeId)
      if (!challenge) return new Response('not found', { status: 404 })
      const endlessDifficulty = challenge.mode === 'endless' ? challenge.conditions.endlessDifficulty : undefined
      return renderOgImagePng(
        buildChallengeImageHtml(challenge.creatorNickname, challenge.mode, challenge.creatorScore, endlessDifficulty, challenge.creatorLocale ?? 'ja'),
      )
    }

    const challengeShareMatch = /^\/challenge\/([^/]+)\/?$/.exec(url.pathname)
    if (challengeShareMatch) {
      if (isCrawlerUserAgent(request.headers.get('User-Agent')) && env.CHALLENGE_DB) {
        const challengeId = decodeURIComponent(challengeShareMatch[1])
        const challenge = isValidChallengeId(challengeId) ? await createD1ChallengeRepository(env.CHALLENGE_DB).getById(challengeId) : null
        if (challenge) {
          const endlessDifficulty = challenge.mode === 'endless' ? challenge.conditions.endlessDifficulty : undefined
          const html = buildChallengeOgpHtml(url.origin, challengeId, {
            creatorNickname: challenge.creatorNickname,
            mode: challenge.mode,
            creatorScore: challenge.creatorScore,
            endlessDifficulty,
            creatorLocale: challenge.creatorLocale,
          })
          return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } })
        }
      }
      if (env.ASSETS) return env.ASSETS.fetch(request)
    }

    if (!url.pathname.startsWith('/api/')) {
      return json({ ok: false, error: 'not_found', message: 'unknown endpoint' } satisfies ChallengeApiResult<never>, 404)
    }

    // iOS化・認証基盤ラウンド（設計書§2,4）: この2つだけは他のどの既存エンドポイントより前段。
    if (url.pathname === '/api/device/register' && request.method === 'POST') {
      return handleRegisterDevice(request, env)
    }
    if (url.pathname === '/api/auth/device-token' && request.method === 'POST') {
      return handleIssueDeviceToken(request, env)
    }
    // [Phase8] CEO決定によりメールOTPを撤去し、Googleログイン/Appleサインインに置き換えた。
    if (url.pathname === '/api/auth/nonce' && request.method === 'POST') {
      return handleRequestAuthNonce(request, env)
    }
    if (url.pathname === '/api/auth/google' && request.method === 'POST') {
      return handleSignInGoogle(request, env)
    }
    if (url.pathname === '/api/auth/apple' && request.method === 'POST') {
      return handleSignInApple(request, env)
    }
    if (url.pathname === '/api/auth/link' && request.method === 'POST') {
      return handleLinkProviderIdentity(request, env)
    }

    // iOS化・認証基盤ラウンド（設計書§9,10）: DOPA PASS/Heartのserver-authoritative API。
    if (url.pathname === '/api/me/state' && request.method === 'GET') {
      return handleGetMeState(request, env)
    }
    if (url.pathname === '/api/me/heart/consume' && request.method === 'POST') {
      return handleConsumeHeart(request, env)
    }
    if (url.pathname === '/api/me/heart/grant' && request.method === 'POST') {
      return handleGrantHeart(request, env)
    }
    if (url.pathname === '/api/dev/grant-pass' && request.method === 'POST') {
      return handleDevGrantPass(request, env)
    }

    // [オンラインランキング正式実装]
    if (url.pathname === '/api/ranking/top' && request.method === 'GET') {
      return handleRankingTop(request, env)
    }
    if (url.pathname === '/api/ranking/me' && request.method === 'GET') {
      return handleRankingMe(request, env)
    }
    // [ランキング×プロフィール連携ラウンド2]
    if (url.pathname === '/api/ranking/profile' && request.method === 'GET') {
      return handleRankingProfile(request, env)
    }
    if (url.pathname === '/api/ranking/start-run' && request.method === 'POST') {
      return handleRankingStartRun(request, env)
    }
    if (url.pathname === '/api/ranking/submit' && request.method === 'POST') {
      return handleRankingSubmit(request, env)
    }
    // [過去記録のランキング移行ラウンド]
    if (url.pathname === '/api/ranking/migrate-legacy' && request.method === 'POST') {
      return handleRankingMigrateLegacy(request, env)
    }

    // iOS化・認証基盤ラウンド（設計書§11）: Apple IAP。
    if (url.pathname === '/api/iap/app-account-token' && request.method === 'GET') {
      return handleGetIapAppAccountToken(request, env)
    }
    if (url.pathname === '/api/iap/verify' && request.method === 'POST') {
      return handleVerifyIapPurchase(request, env)
    }
    if (url.pathname === '/api/iap/notifications' && request.method === 'POST') {
      return handleIapNotification(request, env)
    }

    // iOS化・認証基盤ラウンド（設計書§13）: AdMob SSV。
    if (url.pathname === '/api/ads/reward-session' && request.method === 'GET') {
      return handleCreateAdRewardSession(request, env)
    }
    if (url.pathname === '/api/ads/ssv-callback' && request.method === 'GET') {
      return handleAdMobSsvCallback(request, env)
    }
    if (url.pathname === '/api/ads/reward-session-status' && request.method === 'GET') {
      return handleGetAdRewardSessionStatus(request, env)
    }

    // iOS化・認証基盤ラウンド（設計書§10、Apple Guideline 5.1.1(v)）: アカウント/デバイス削除。
    if (url.pathname === '/api/device' && request.method === 'DELETE') {
      return handleDeleteDevice(request, env)
    }
    if (url.pathname === '/api/account' && request.method === 'DELETE') {
      return handleDeleteAccount(request, env)
    }

    // Ver.6 Phase 6: Battle関連ルートはCHALLENGE_DBの有無に関係なく処理する
    // （リアルタイム対戦自体はD1を使わない。世界対戦の正式戦績保存だけがCHALLENGE_DBを使う、
    // というユーザー指示をルーティング層でも徹底する）。
    if (url.pathname === '/api/battles/queue/ws') {
      if (!env.MATCHMAKER) {
        return errorResponse({ ok: false, error: 'not_configured', message: 'Battle backend is not configured on this environment yet' })
      }
      const stub = env.MATCHMAKER.get(env.MATCHMAKER.idFromName('global'))
      return stub.fetch(request)
    }

    if (url.pathname === '/api/battles/rooms' && request.method === 'POST') {
      if (!env.BATTLE_ROOM) {
        return errorResponse({ ok: false, error: 'not_configured', message: 'Battle backend is not configured on this environment yet' })
      }
      return handleCreateBattleRoom(env)
    }

    const roomStatusMatch = /^\/api\/battles\/rooms\/([^/]+)$/.exec(url.pathname)
    if (roomStatusMatch && request.method === 'GET') {
      if (!env.BATTLE_ROOM) {
        return errorResponse({ ok: false, error: 'not_configured', message: 'Battle backend is not configured on this environment yet' })
      }
      return handleBattleRoomStatus(decodeURIComponent(roomStatusMatch[1]), env)
    }

    const battleWsMatch = /^\/api\/battles\/room\/([^/]+)\/ws$/.exec(url.pathname)
    if (battleWsMatch) {
      if (!env.BATTLE_ROOM) {
        return errorResponse({ ok: false, error: 'not_configured', message: 'Battle backend is not configured on this environment yet' })
      }
      const matchId = decodeURIComponent(battleWsMatch[1])
      const stub = env.BATTLE_ROOM.get(env.BATTLE_ROOM.idFromName(matchId))
      return stub.fetch(request)
    }

    if (/^\/api\/battles\/stats\/([^/]+)$/.test(url.pathname) && request.method === 'GET') {
      return handleGetBattleStats(request, env)
    }

    if (/^\/api\/battles\/performance\/([^/]+)$/.test(url.pathname) && request.method === 'GET') {
      return handleGetBattlePerformance(request, env)
    }

    // [世界対戦リアルタイム参加人数ラウンド]
    if (url.pathname === '/api/battles/world-count' && request.method === 'GET') {
      return handleGetWorldBattleCount(env)
    }

    // 次フェーズ（DOPA PASS基盤ラウンド、item 15 PRIVATE ROOM）: PRIVATE ROOM関連ルート。
    // CHALLENGE_DBは「1部屋/ホスト」強制のためのみ必要（ロビーのリアルタイム状態自体は
    // PRIVATE_ROOM Durable Objectのctx.storageだけで管理し、D1は使わない）。
    if (url.pathname === '/api/rooms/private' && request.method === 'POST') {
      return handleCreatePrivateRoom(request, env)
    }

    const activeRoomMatch = /^\/api\/rooms\/private\/active\/([^/]+)$/.exec(url.pathname)
    if (activeRoomMatch && request.method === 'GET') {
      return handleGetActiveRoomForHost(decodeURIComponent(activeRoomMatch[1]), env)
    }

    const membershipMatch = /^\/api\/rooms\/private\/membership\/([^/]+)$/.exec(url.pathname)
    if (membershipMatch && request.method === 'GET') {
      return handleGetActiveRoomForPlayer(decodeURIComponent(membershipMatch[1]), env)
    }

    const privateRoomStatusMatch = /^\/api\/rooms\/private\/([^/]+)$/.exec(url.pathname)
    if (privateRoomStatusMatch && request.method === 'GET') {
      if (!env.PRIVATE_ROOM) {
        return errorResponse({ ok: false, error: 'not_configured', message: 'Private room backend is not configured on this environment yet' })
      }
      return handlePrivateRoomStatus(decodeURIComponent(privateRoomStatusMatch[1]), env)
    }

    // 次フェーズ（ゲーム機能クローズラウンド、item 75-77）: ルーム招待（永続化＋ベストエフォートのライブpush）。
    if (url.pathname === '/api/rooms/private/invites/incoming' && request.method === 'GET') {
      return handleListIncomingRoomInvites(request, env)
    }
    const outgoingInvitesMatch = /^\/api\/rooms\/private\/([^/]+)\/invites\/outgoing$/.exec(url.pathname)
    if (outgoingInvitesMatch && request.method === 'GET') {
      return handleListOutgoingRoomInvites(decodeURIComponent(outgoingInvitesMatch[1]), env)
    }
    const sendInviteMatch = /^\/api\/rooms\/private\/([^/]+)\/invite$/.exec(url.pathname)
    if (sendInviteMatch && request.method === 'POST') {
      return handleSendRoomInvite(request, decodeURIComponent(sendInviteMatch[1]), env)
    }

    const privateRoomWsMatch = /^\/api\/rooms\/private\/([^/]+)\/ws$/.exec(url.pathname)
    if (privateRoomWsMatch) {
      if (!env.PRIVATE_ROOM) {
        return errorResponse({ ok: false, error: 'not_configured', message: 'Private room backend is not configured on this environment yet' })
      }
      const roomCode = decodeURIComponent(privateRoomWsMatch[1])
      const stub = env.PRIVATE_ROOM.get(env.PRIVATE_ROOM.idFromName(roomCode))
      return stub.fetch(request)
    }

    // 次フェーズ（FRIENDS/ナビ刷新ラウンド、item 28）: プレゼンス（単一グローバルDO、
    // Matchmakerと同じidFromName('global')パターン）。D1は使わない。
    if (url.pathname === '/api/presence/ws') {
      if (!env.PRESENCE_HUB) {
        return errorResponse({ ok: false, error: 'not_configured', message: 'Presence backend is not configured on this environment yet' })
      }
      const stub = env.PRESENCE_HUB.get(env.PRESENCE_HUB.idFromName('global'))
      return stub.fetch(request)
    }

    // 次フェーズ（FRIENDS/ナビ刷新ラウンド、item 27）: FRIENDS関連ルート。
    if (url.pathname === '/api/friends/code' && request.method === 'POST') {
      return handleGetOrCreateFriendCode(request, env)
    }
    if (url.pathname === '/api/friends/requests' && request.method === 'POST') {
      return handleSendFriendRequest(request, env)
    }
    if (url.pathname === '/api/friends/requests/by-player-id' && request.method === 'POST') {
      return handleSendFriendRequestByPlayerId(request, env)
    }
    if (url.pathname === '/api/friends/requests/incoming' && request.method === 'GET') {
      return handleListIncomingFriendRequests(request, env)
    }
    const respondMatch = /^\/api\/friends\/requests\/([^/]+)\/respond$/.exec(url.pathname)
    if (respondMatch && request.method === 'POST') {
      return handleRespondToFriendRequest(request, decodeURIComponent(respondMatch[1]), env)
    }
    if (url.pathname === '/api/friends' && request.method === 'GET') {
      return handleListFriends(request, env)
    }
    if (url.pathname === '/api/friends/relationship' && request.method === 'GET') {
      return handleGetRelationshipStatus(request, env)
    }
    if (url.pathname === '/api/friends/remove' && request.method === 'POST') {
      return handleRemoveFriend(request, env)
    }
    const playerProfileMatch = /^\/api\/players\/([^/]+)\/profile$/.exec(url.pathname)
    if (playerProfileMatch && request.method === 'GET') {
      return handleGetPublicProfile(decodeURIComponent(playerProfileMatch[1]), env)
    }
    if (playerProfileMatch && request.method === 'POST') {
      return handleUpsertPublicProfile(request, env)
    }

    if (!env.CHALLENGE_DB) {
      return errorResponse({ ok: false, error: 'not_configured', message: 'Challenge backend is not configured on this environment yet' })
    }

    if (url.pathname === '/api/challenges' && request.method === 'POST') {
      return handleCreateChallenge(request, env.CHALLENGE_DB)
    }

    if (url.pathname === '/api/challenges/summaries' && request.method === 'POST') {
      return handleGetSummaries(request, env.CHALLENGE_DB)
    }

    if (url.pathname === '/api/challenges/participated-summaries' && request.method === 'POST') {
      return handleGetParticipatedSummaries(request, env)
    }

    const attemptsMatch = /^\/api\/challenges\/([^/]+)\/attempts$/.exec(url.pathname)
    if (attemptsMatch) {
      const challengeId = decodeURIComponent(attemptsMatch[1])
      if (request.method === 'POST') return handleCreateAttempt(request, challengeId, env)
      if (request.method === 'GET') return handleGetAttempts(request, challengeId, env)
    }

    const getMatch = /^\/api\/challenges\/([^/]+)$/.exec(url.pathname)
    if (getMatch && request.method === 'GET') {
      return handleGetChallenge(decodeURIComponent(getMatch[1]), env.CHALLENGE_DB)
    }

    return json({ ok: false, error: 'not_found', message: 'unknown endpoint' } satisfies ChallengeApiResult<never>, 404)
}

/**
 * routeRequest()の結果へCORSヘッダを後付けする薄いラッパー。ルーティング本体のロジックには一切触れない。
 *
 * WebSocketのupgradeレスポンス（status 101、webSocketペアを積んだResponse）は素通しする。
 * `new Response(response.body, { status: ..., headers })`でstatus 101のResponseを
 * 再構築しようとすると、101は200-599の範囲外のためRangeErrorで例外になる上、そもそも
 * Cloudflare Workers固有のwebSocketプロパティは新しいResponseへコピーされず消えてしまう。
 * 実ブラウザ/iOSアプリのWebSocketハンドシェイクは同一オリジンでも必ずOriginヘッダを
 * 送るため、Preview自身のオリジン（*.workers.dev）がCORS許可リストに含まれている関係で
 * corsHeaders()がほぼ毎回非空を返し、これがそのままMatchmaker/BattleRoom/PrivateRoom/
 * PresenceHubへのWS接続を軒並み壊してしまっていた（Phase1でCORSを導入した際の見落とし）。
 */
function withCors(request: Request, response: Response): Response {
  if (response.status === 101) return response
  const extra = corsHeaders(request)
  if (Object.keys(extra).length === 0) return response
  const headers = new Headers(response.headers)
  for (const [key, value] of Object.entries(extra)) headers.set(key, value)
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) })
    }
    return withCors(request, await routeRequest(request, env))
  },
}
