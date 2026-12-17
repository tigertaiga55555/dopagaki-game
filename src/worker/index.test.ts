import { describe, expect, it, vi } from 'vitest'

/**
 * 次フェーズ（item 90-92）: index.tsはogImageRenderer.ts（workers-og、.wasmのimportを
 * 含む、Cloudflare Workersランタイム専用）をimportするようになった。vitest（Node環境）
 * は.wasmのimportを解決できないため、ここで`workers-og`自体をモックし、実際のwasm
 * ロードへ到達させない——動的og:image生成の実際のラスタライズはwrangler dev実機で検証する
 * （ogImageHtml.test.tsはHTML文字列の内容だけをNode環境で検証済み）。index.test.ts側では
 * 「正しいPNG Responseが返ってくる」ことだけを、このフェイク実装で確認する。
 */
vi.mock('workers-og', () => ({
  loadGoogleFont: async () => new ArrayBuffer(0),
  ImageResponse: class FakeImageResponse extends Response {
    constructor(html: unknown) {
      super(typeof html === 'string' ? html : '', { status: 200, headers: { 'content-type': 'image/png' } })
    }
  },
}))

import worker from './index'
import { createFakeD1Database } from './testFakeD1'
import { createAuthFakeD1Database } from './authTestFakeD1'
import { createFriendsFakeD1Database } from './friendsTestFakeD1'
import { createBattleFakeD1Database } from './battleTestFakeD1'
import { createD1PrivateRoomRepository } from './privateRoomRepository'
import { buildEndlessSharePayload, buildRushSharePayload, encodeResultSharePayload } from '../share/resultSharePayload'
import type { ChallengeApiResult, ChallengeAttemptListResult, ChallengeAttemptRecord, ChallengePerformance, ChallengeRecord } from '../challenge/types'

function samplePerformance(overrides: Partial<ChallengePerformance> = {}): ChallengePerformance {
  return { finalDopaPercent: 420, baseDopaPercent: 400, accuracy: 0.72, maxCombo: 18, medianCorrectReactionMs: 540, ...overrides }
}

function sampleCreateBody(overrides: { performance?: Partial<ChallengePerformance> } & Record<string, unknown> = {}) {
  const { performance, ...rest } = overrides
  return {
    creatorPlayerId: 'pid-abc123',
    creatorNickname: 'ドパ太郎',
    creatorIcon: { kind: 'preset', iconId: 'flame' },
    creatorEquippedTitle: 'dopa100',
    creatorSubTitleIds: [null, null],
    creatorHasPass: false,
    mode: 'challenge500',
    problemSet: { version: 1, items: [{ type: 'numberPick', data: { answer: 3 } }] },
    conditions: { mode: 'challenge500' },
    creatorScore: 420,
    performance: samplePerformance(performance),
    ...rest,
  }
}

function sampleAttemptBody(overrides: { performance?: Partial<ChallengePerformance> } & Record<string, unknown> = {}) {
  const { performance, ...rest } = overrides
  return {
    playerId: 'pid-challenger-1',
    nickname: '挑戦者太郎',
    avatar: { kind: 'preset', iconId: 'star' },
    equippedTitle: null,
    score: 350,
    performance: samplePerformance(performance),
    ...rest,
  }
}

async function createSampleChallenge(
  env: { CHALLENGE_DB: never },
  overrides: { performance?: Partial<ChallengePerformance> } & Record<string, unknown> = {},
): Promise<ChallengeRecord> {
  const res = await worker.fetch(
    new Request('https://example.com/api/challenges', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(sampleCreateBody(overrides)),
    }),
    env,
  )
  const body = (await res.json()) as ChallengeApiResult<ChallengeRecord>
  if (!body.ok) throw new Error('expected create to succeed')
  return body.value
}

/**
 * Phase9（セキュリティ強化ラウンド、item3; コーディネーターの精査範囲で許可）: handleCreateAttemptが
 * authenticateRequest()必須になったため、overrides.playerId（従来は単にbodyの自己申告だった値）を
 * 今度は「この呼び出しを認証するidentity」としても使う——authenticateRequest()後はbodyのplayerIdが
 * 無視され、トークンのplayerIdだけが行為者になるため、既存の呼び出し元の意図（"このplayerIdからの
 * 挑戦"）をそのまま保つにはこうする必要がある。
 */
async function postAttempt(
  env: { CHALLENGE_DB: never },
  challengeId: string,
  overrides: { performance?: Partial<ChallengePerformance> } & Record<string, unknown> = {},
): Promise<ChallengeAttemptRecord> {
  const playerId = (overrides.playerId as string | undefined) ?? 'pid-challenger-1'
  const authedEnv = { CHALLENGE_DB: env.CHALLENGE_DB, AUTH_SECRET: 'test-secret' }
  const token = await issueTestAuthToken(authedEnv, playerId)
  const res = await worker.fetch(
    new Request(`https://example.com/api/challenges/${challengeId}/attempts`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(sampleAttemptBody(overrides)),
    }),
    authedEnv as never,
  )
  const body = (await res.json()) as ChallengeApiResult<ChallengeAttemptRecord>
  if (!body.ok) throw new Error(`expected attempt create to succeed, got: ${JSON.stringify(body)}`)
  return body.value
}

describe('worker fetch handler (Ver.6 Phase 5.1: Challenge API routing)', () => {
  it('/api/* 以外のパスは404 JSON（通常は静的アセット側が処理するため、ここに来ること自体が想定外パス）', async () => {
    const res = await worker.fetch(new Request('https://example.com/'), {})
    expect(res.status).toBe(404)
  })

  it('CHALLENGE_DBが未設定の間は、/api/*がすべて503 not_configuredを返す（既存サイトには影響しない）', async () => {
    const res = await worker.fetch(new Request('https://example.com/api/challenges/some-id'), {})
    expect(res.status).toBe(503)
    const body = (await res.json()) as ChallengeApiResult<never>
    expect(body.ok).toBe(false)
    expect(!body.ok && body.error).toBe('not_configured')
  })

  it('POST /api/challenges → GET /api/challenges/:id で同じ内容が取得できる（クロスデバイス取得のコア要件）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }

    const createRes = await worker.fetch(
      new Request('https://example.com/api/challenges', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(sampleCreateBody()),
      }),
      env,
    )
    expect(createRes.status).toBe(201)
    const created = (await createRes.json()) as ChallengeApiResult<ChallengeRecord>
    expect(created.ok).toBe(true)
    if (!created.ok) throw new Error('expected create to succeed')
    const id = created.value.id
    expect(typeof id).toBe('string')

    // 別のfetch呼び出し（別デバイスからの取得を模す）。
    const getRes = await worker.fetch(new Request(`https://example.com/api/challenges/${id}`), env)
    expect(getRes.status).toBe(200)
    const fetched = (await getRes.json()) as ChallengeApiResult<ChallengeRecord>
    expect(fetched.ok).toBe(true)
    if (!fetched.ok) throw new Error('expected fetch to succeed')
    expect(fetched.value).toEqual(created.value)
    expect(fetched.value.performance).toEqual(samplePerformance())
  })

  it('POST /api/challenges に不正な入力を送ると400 invalid_inputを返し、D1へは書き込まれない', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }

    const res = await worker.fetch(
      new Request('https://example.com/api/challenges', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ bad: 'data' }),
      }),
      env,
    )
    expect(res.status).toBe(400)
    expect(db._rows.size).toBe(0)
  })

  it('Ver.6 Phase 5.3: POST /api/challenges はperformanceが欠けていると400 invalid_inputを返す', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const { performance, ...bodyWithoutPerformance } = sampleCreateBody()
    void performance

    const res = await worker.fetch(
      new Request('https://example.com/api/challenges', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(bodyWithoutPerformance),
      }),
      env,
    )
    expect(res.status).toBe(400)
  })

  it('GET /api/challenges/:id で存在しないIDは404 not_foundを返す', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const res = await worker.fetch(new Request('https://example.com/api/challenges/does-not-exist'), env)
    expect(res.status).toBe(404)
  })

  it('GET /api/challenges/:id に不正な形式のIDを渡すと400を返す（SQLへ渡る前に拒否する）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const res = await worker.fetch(new Request(`https://example.com/api/challenges/${encodeURIComponent("1'; DROP TABLE challenges; --")}`), env)
    expect(res.status).toBe(400)
  })

  it('未定義のHTTPメソッドの組み合わせ（例: DELETE /api/challenges）は404を返す', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const res = await worker.fetch(new Request('https://example.com/api/challenges', { method: 'DELETE' }), env)
    expect(res.status).toBe(404)
  })
})

describe('worker fetch handler: /.well-known/apple-app-site-association（iOS化ラウンド、作業B-3: Universal Links準備）', () => {
  it('200・Content-Type application/jsonで、challenge/url.ts・share/resultShareUrl.tsと同じ2つのパスプレフィックスを含む', async () => {
    const res = await worker.fetch(new Request('https://example.com/.well-known/apple-app-site-association'), {})
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('application/json')
    const body = (await res.json()) as { applinks: { details: { appID: string; paths: string[] }[] } }
    expect(body.applinks.details[0].paths).toEqual(['/challenge/*', '/s/*'])
    expect(body.applinks.details[0].appID).toContain('com.yugonakai.dopagakigame')
  })

  it('CHALLENGE_DBが未設定でも（/api/*とは無関係のため）200を返す', async () => {
    const res = await worker.fetch(new Request('https://example.com/.well-known/apple-app-site-association'), {})
    expect(res.status).toBe(200)
  })
})

describe('worker fetch handler: プライバシーポリシー・利用規約・サポートページ（iOS化ラウンド、作業B-6）', () => {
  it('/legal/privacy, /legal/terms, /supportはいずれも200・text/html（ドラフト表記は含まない、内容監査済み）', async () => {
    for (const path of ['/legal/privacy', '/legal/terms']) {
      const res = await worker.fetch(new Request(`https://example.com${path}`), {})
      expect(res.status).toBe(200)
      expect(res.headers.get('content-type')).toContain('text/html')
      const html = await res.text()
      expect(html).not.toContain('この文書はドラフトです')
    }
    const supportRes = await worker.fetch(new Request('https://example.com/support'), {})
    expect(supportRes.status).toBe(200)
    expect(supportRes.headers.get('content-type')).toContain('text/html')
  })

  it('[第2回post-QA統合ラウンド P3-11] プライバシーポリシー・利用規約は、退会・データ削除の実際の挙動を明記している', async () => {
    const privacyHtml = await (await worker.fetch(new Request('https://example.com/legal/privacy'), {})).text()
    expect(privacyHtml).toContain('退会・データ削除について')
    expect(privacyHtml).toContain('この端末のデータを削除')
    expect(privacyHtml).toContain('アカウントを完全に削除')

    const termsHtml = await (await worker.fetch(new Request('https://example.com/legal/terms'), {})).text()
    expect(termsHtml).toContain('アカウント・データの削除について')
  })

  it('[Phase12] プライバシーポリシーは、実装済みのDOPA PASS(IAP)・AdMob・サインインの情報取り扱いを明記している(未実装扱いの記載を残さない)', async () => {
    const res = await worker.fetch(new Request('https://example.com/legal/privacy'), {})
    const html = await res.text()
    expect(html).toContain('AdMob')
    expect(html).toContain('DOPA PASS')
    expect(html).not.toContain('今後追加予定')
  })
})

describe('worker fetch handler: challenge_attempts API (Ver.6 Phase 5.2/5.3: Challenge機能完成・勝敗判定強化)', () => {
  it('WIN判定: finalDopaPercent(420)を超える値で挑戦するとresult=win、decidedBy=finalDopaPercentが返る', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)

    const attempt = await postAttempt(env, challenge.id, { score: 450, performance: { finalDopaPercent: 450 } })
    expect(attempt.result).toBe('win')
    expect(attempt.decidedBy).toBe('finalDopaPercent')
    expect(attempt.attemptNumber).toBe(1)
  })

  it('LOSE判定: finalDopaPercent(420)未満はLOSEになる', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)

    const loseAttempt = await postAttempt(env, challenge.id, { score: 400, performance: { finalDopaPercent: 400 } })
    expect(loseAttempt.result).toBe('lose')
    expect(loseAttempt.decidedBy).toBe('finalDopaPercent')
  })

  it('Ver.6 Phase 8: 作成者とperformanceが完全に同値ならDRAW・decidedBy=exactTie（ホスト防衛は廃止）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)

    const tieAttempt = await postAttempt(env, challenge.id, {})
    expect(tieAttempt.result).toBe('draw')
    expect(tieAttempt.decidedBy).toBe('exactTie')
  })

  it('タイブレーク: finalDopaPercentが同値ならbaseDopaPercentで決まる', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env) // finalDopaPercent=420, baseDopaPercent=400

    const win = await postAttempt(env, challenge.id, { performance: { baseDopaPercent: 410 } })
    expect(win.result).toBe('win')
    expect(win.decidedBy).toBe('baseDopaPercent')

    const lose = await postAttempt(env, challenge.id, { performance: { baseDopaPercent: 390 } })
    expect(lose.result).toBe('lose')
    expect(lose.decidedBy).toBe('baseDopaPercent')
  })

  it('タイブレーク: finalDopaPercent/baseDopaPercentが同値ならaccuracyで決まる（UI表示と同じ%精度で比較する）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env) // accuracy=0.72 → 表示上72%

    const win = await postAttempt(env, challenge.id, { performance: { accuracy: 0.8 } })
    expect(win.result).toBe('win')
    expect(win.decidedBy).toBe('accuracy')

    // 0.721は丸めると72%で創作者と同じ表示になるため、ここでは決着せず次の項目（maxCombo）へ進む。
    const tieRoundedAccuracy = await postAttempt(env, challenge.id, { performance: { accuracy: 0.721, maxCombo: 30 } })
    expect(tieRoundedAccuracy.decidedBy).toBe('maxCombo')
  })

  it('タイブレーク: ここまで同値ならmaxComboで決まる', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env) // maxCombo=18

    const win = await postAttempt(env, challenge.id, { performance: { maxCombo: 25 } })
    expect(win.result).toBe('win')
    expect(win.decidedBy).toBe('maxCombo')
  })

  it('Ver.6 Phase 8: 反応速度中央値はタイブレークから除外される（finalDopaPercent〜maxComboが同値なら反応速度に関わらずDRAW）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env) // medianCorrectReactionMs=540

    const fasterButTied = await postAttempt(env, challenge.id, { performance: { medianCorrectReactionMs: 300 } })
    expect(fasterButTied.result).toBe('draw')
    expect(fasterButTied.decidedBy).toBe('exactTie')

    const slowerButTied = await postAttempt(env, challenge.id, { performance: { medianCorrectReactionMs: 900 } })
    expect(slowerButTied.result).toBe('draw')
    expect(slowerButTied.decidedBy).toBe('exactTie')
  })

  it('4項目すべて一致（finalDopaPercent/baseDopaPercent/accuracy/maxCombo）はDRAW・decidedBy=exactTie', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)
    const attempt = await postAttempt(env, challenge.id, {})
    expect(attempt.result).toBe('draw')
    expect(attempt.decidedBy).toBe('exactTie')
  })

  it('Ver.6 Phase 5.3: 既存Challenge（performance無し）への挑戦はcreatorScoreだけの旧ルールへフォールバックし、decidedBy=legacyScoreOnlyになる', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)

    // このmigration以前のレコードを模すため、performance列だけをnullへ書き換える
    // （実際のmigration直後の既存行と同じ状態。推測で埋めずnullのまま扱う）。
    const row = db._rows.get(challenge.id)
    if (!row) throw new Error('row not found')
    row.performance_final_dopa_percent = null
    row.performance_base_dopa_percent = null
    row.performance_accuracy = null
    row.performance_max_combo = null
    row.performance_median_reaction_ms = null

    const winAttempt = await postAttempt(env, challenge.id, { score: 500, performance: { finalDopaPercent: 500 } })
    expect(winAttempt.result).toBe('win')
    expect(winAttempt.decidedBy).toBe('legacyScoreOnly')

    const loseAttempt = await postAttempt(env, challenge.id, { score: 400, performance: { finalDopaPercent: 400 } })
    expect(loseAttempt.result).toBe('lose')
    expect(loseAttempt.decidedBy).toBe('legacyScoreOnly')
  })

  it('Ver.6 Phase 8: legacyScoreOnlyフォールバックでもcreatorScoreと完全同値ならDRAWになる（ホスト防衛の廃止を旧ルールにも一貫適用）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env) // creatorScore=420

    const row = db._rows.get(challenge.id)
    if (!row) throw new Error('row not found')
    row.performance_final_dopa_percent = null
    row.performance_base_dopa_percent = null
    row.performance_accuracy = null
    row.performance_max_combo = null
    row.performance_median_reaction_ms = null

    const tieAttempt = await postAttempt(env, challenge.id, { score: 420, performance: { finalDopaPercent: 420 } })
    expect(tieAttempt.result).toBe('draw')
    expect(tieAttempt.decidedBy).toBe('legacyScoreOnly')
  })

  it('attemptNumber increment: 同一playerIdが同じChallengeへ何度挑戦しても保存され、回数が増える（例: LOSE→LOSE→WIN）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)

    const first = await postAttempt(env, challenge.id, { performance: { finalDopaPercent: 100 } })
    const second = await postAttempt(env, challenge.id, { performance: { finalDopaPercent: 200 } })
    const third = await postAttempt(env, challenge.id, { performance: { finalDopaPercent: 500 } })

    expect([first.attemptNumber, first.result]).toEqual([1, 'lose'])
    expect([second.attemptNumber, second.result]).toEqual([2, 'lose'])
    expect([third.attemptNumber, third.result]).toEqual([3, 'win'])
  })

  it('クライアントがresultやattemptNumber、decidedByを自己申告しても無視される（サーバー側だけが確定する）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)
    const authedEnv = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(authedEnv, 'pid-challenger-1')

    const res = await worker.fetch(
      new Request(`https://example.com/api/challenges/${challenge.id}/attempts`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...sampleAttemptBody({ score: 10, performance: { finalDopaPercent: 10 } }),
          result: 'win',
          attemptNumber: 999,
          decidedBy: 'maxCombo',
        }),
      }),
      authedEnv as never,
    )
    const body = (await res.json()) as ChallengeApiResult<ChallengeAttemptRecord>
    expect(body.ok).toBe(true)
    if (!body.ok) throw new Error('expected attempt to succeed')
    // finalDopaPercent(10) < creatorの420なので、クライアントが'win'/'maxCombo'を自己申告してもサーバーは正しく判定する。
    expect(body.value.result).toBe('lose')
    expect(body.value.decidedBy).toBe('finalDopaPercent')
    expect(body.value.attemptNumber).toBe(1)
  })

  it('POST attempts: 存在しないChallengeIdには404 not_foundを返す', async () => {
    const db = createFakeD1Database()
    const authedEnv = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(authedEnv, 'pid-challenger-1')
    const res = await worker.fetch(
      new Request('https://example.com/api/challenges/does-not-exist/attempts', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(sampleAttemptBody()),
      }),
      authedEnv as never,
    )
    expect(res.status).toBe(404)
  })

  it('POST attempts: 不正な入力（avatar不正）は400 invalid_inputを返す', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)
    const authedEnv = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(authedEnv, 'pid-challenger-1')
    const res = await worker.fetch(
      new Request(`https://example.com/api/challenges/${challenge.id}/attempts`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(sampleAttemptBody({ avatar: { kind: 'preset', iconId: 'not-a-real-icon' } })),
      }),
      authedEnv as never,
    )
    expect(res.status).toBe(400)
  })

  it('POST attempts: performanceが欠けていると400 invalid_inputを返す', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)
    const { performance, ...bodyWithoutPerformance } = sampleAttemptBody()
    void performance
    const authedEnv = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(authedEnv, 'pid-challenger-1')
    const res = await worker.fetch(
      new Request(`https://example.com/api/challenges/${challenge.id}/attempts`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(bodyWithoutPerformance),
      }),
      authedEnv as never,
    )
    expect(res.status).toBe(400)
  })

  it('GET attempts: playerId指定で自分自身の履歴だけを新しい順に取得できる', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)

    await postAttempt(env, challenge.id, { playerId: 'pid-a', score: 100 })
    await postAttempt(env, challenge.id, { playerId: 'pid-b', score: 500 })

    const authedEnv = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(authedEnv, 'pid-a')
    const res = await worker.fetch(
      new Request(`https://example.com/api/challenges/${challenge.id}/attempts?playerId=pid-a`, { method: 'GET', headers: { Authorization: `Bearer ${token}` } }),
      authedEnv as never,
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as ChallengeApiResult<ChallengeAttemptListResult>
    expect(body.ok).toBe(true)
    if (!body.ok) throw new Error('expected attempts fetch to succeed')
    expect(body.value.attempts).toHaveLength(1)
    expect(body.value.attempts[0].playerId).toBe('pid-a')
  })

  it('GET attempts: playerIdを指定するのに認証が無ければ401（他人のplayerIdを指定しても覗けない）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)
    await postAttempt(env, challenge.id, { playerId: 'pid-a', score: 100 })

    const res = await worker.fetch(new Request(`https://example.com/api/challenges/${challenge.id}/attempts?playerId=pid-a`, { method: 'GET' }), env as never)
    expect(res.status).toBe(401)
  })

  it('GET attempts: 認証済みでもクエリのplayerIdは無視され、必ず自分自身(トークンの持ち主)の履歴になる（なりすまし不可）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)
    await postAttempt(env, challenge.id, { playerId: 'pid-a', score: 100 })
    await postAttempt(env, challenge.id, { playerId: 'pid-b', score: 500 })

    const authedEnv = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const tokenForB = await issueTestAuthToken(authedEnv, 'pid-b')
    // クエリでpid-aを指定しても、トークンの持ち主(pid-b)自身の履歴が返る。
    const res = await worker.fetch(
      new Request(`https://example.com/api/challenges/${challenge.id}/attempts?playerId=pid-a`, { method: 'GET', headers: { Authorization: `Bearer ${tokenForB}` } }),
      authedEnv as never,
    )
    const body = (await res.json()) as ChallengeApiResult<ChallengeAttemptListResult>
    expect(body.ok).toBe(true)
    if (!body.ok) throw new Error('expected attempts fetch to succeed')
    expect(body.value.attempts).toHaveLength(1)
    expect(body.value.attempts[0].playerId).toBe('pid-b')
  })

  it('Ver.6 Phase 8: 無料履歴表示制限は5件（10→5に変更）。limit未指定だと既定の5件までしか返らず、truncated=trueになる', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)

    for (let i = 0; i < 15; i++) {
      await postAttempt(env, challenge.id, { playerId: 'pid-a', score: 100 + i })
    }

    const authedEnv = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(authedEnv, 'pid-a')
    const res = await worker.fetch(
      new Request(`https://example.com/api/challenges/${challenge.id}/attempts?playerId=pid-a`, { method: 'GET', headers: { Authorization: `Bearer ${token}` } }),
      authedEnv as never,
    )
    const body = (await res.json()) as ChallengeApiResult<ChallengeAttemptListResult>
    expect(body.ok).toBe(true)
    if (!body.ok) throw new Error('expected attempts fetch to succeed')
    expect(body.value.attempts).toHaveLength(5)
    expect(body.value.truncated).toBe(true)
  })

  it('GET attempts: 存在しないChallengeIdには404 not_foundを返す', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const res = await worker.fetch(new Request('https://example.com/api/challenges/does-not-exist/attempts', { method: 'GET' }), env)
    expect(res.status).toBe(404)
  })
})

describe('worker fetch handler: ENDLESS Challenge (Ver.6 Phase 8)', () => {
  function sampleEndlessCreateBody(overrides: Record<string, unknown> = {}) {
    return {
      creatorPlayerId: 'pid-host-1',
      creatorNickname: 'ホスト太郎',
      creatorIcon: { kind: 'preset', iconId: 'flame' },
      creatorEquippedTitle: null,
      creatorSubTitleIds: [null, null],
      creatorHasPass: false,
      mode: 'endless',
      problemSet: { version: 1, items: [{ type: 'numberPick', data: { answer: 3 } }] },
      conditions: { mode: 'endless', endlessDifficulty: 'advanced' },
      creatorScore: 37,
      performance: null,
      ...overrides,
    }
  }

  async function createEndlessChallenge(env: { CHALLENGE_DB: never }, overrides: Record<string, unknown> = {}): Promise<ChallengeRecord> {
    const res = await worker.fetch(
      new Request('https://example.com/api/challenges', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(sampleEndlessCreateBody(overrides)),
      }),
      env,
    )
    const body = (await res.json()) as ChallengeApiResult<ChallengeRecord>
    if (!body.ok) throw new Error(`expected endless create to succeed, got: ${JSON.stringify(body)}`)
    return body.value
  }

  async function postEndlessAttempt(
    env: { CHALLENGE_DB: never },
    challengeId: string,
    overrides: Record<string, unknown> = {},
  ): Promise<ChallengeAttemptRecord> {
    const playerId = (overrides.playerId as string | undefined) ?? 'pid-challenger-1'
    const authedEnv = { CHALLENGE_DB: env.CHALLENGE_DB, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(authedEnv, playerId)
    const res = await worker.fetch(
      new Request(`https://example.com/api/challenges/${challengeId}/attempts`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          playerId: 'pid-challenger-1',
          nickname: '挑戦者太郎',
          avatar: { kind: 'preset', iconId: 'star' },
          equippedTitle: null,
          score: 38,
          ...overrides,
        }),
      }),
      authedEnv as never,
    )
    const body = (await res.json()) as ChallengeApiResult<ChallengeAttemptRecord>
    if (!body.ok) throw new Error(`expected endless attempt to succeed, got: ${JSON.stringify(body)}`)
    return body.value
  }

  it('POST /api/challenges: Ver.6 Phase 10（実績拡張ラウンド）最低STREAK条件は完全撤廃済み。0 STREAKでも201でmode=endless・performance=nullが保存される', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }

    const challenge = await createEndlessChallenge(env, { creatorScore: 0 })
    expect(challenge.mode).toBe('endless')
    expect(challenge.performance).toBeNull()
    expect(challenge.creatorScore).toBe(0)
    expect(challenge.conditions).toEqual({ mode: 'endless', endlessDifficulty: 'advanced' })
  })

  /**
   * 次フェーズ（実機不具合修正）: 実機で「初級6 STREAKで挑戦状の作成に失敗」が報告された。
   * 根本原因はこのWorkerハンドラ/validation.ts側の論理ではなく、migrations/0005が
   * 実リモートD1上で一度も成功していなかったこと（FOREIGN KEY constraint failed、
   * PRAGMA foreign_keys=OFFがトランザクション内では無効というSQLite仕様による）。
   * このfakeD1（testFakeD1.ts）は手書きのJS実装でCHECK/FK制約を一切検証しないため、
   * この種のmigration実行順序バグはvitestのユニットテストでは原理的に検知できない
   * ——.github/workflows/cloudflare-preview-ver6.ymlに追加した
   * 「Verify ENDLESS Challenge creation on the real Preview」ステップが、実リモートD1に
   * 対して0/6 STREAKの両方を実際に作成し、二度と見落とさないようにする（唯一の
   * 権威的な検証はそちら）。ここでは純粋に「6のような非ゼロSTREAKでもWorkerの
   * アプリケーションロジック自体は正しく201を返す」ことの回帰防止として残す。
   */
  it('POST /api/challenges: 6のような非ゼロSTREAKでも201でmode=endless・creatorScore=6が保存される', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }

    const challenge = await createEndlessChallenge(env, { creatorScore: 6 })
    expect(challenge.mode).toBe('endless')
    expect(challenge.performance).toBeNull()
    expect(challenge.creatorScore).toBe(6)
  })

  it('POST /api/challenges: Ver.6 Phase 10: 初級・中級とも0 STREAKで作成できる（最低条件は全難易度で撤廃済み）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }

    const beginnerZero = await worker.fetch(
      new Request('https://example.com/api/challenges', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(sampleEndlessCreateBody({ conditions: { mode: 'endless', endlessDifficulty: 'beginner' }, creatorScore: 0 })),
      }),
      env,
    )
    expect(beginnerZero.status).toBe(201)

    const intermediateZero = await worker.fetch(
      new Request('https://example.com/api/challenges', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(sampleEndlessCreateBody({ conditions: { mode: 'endless', endlessDifficulty: 'intermediate' }, creatorScore: 0 })),
      }),
      env,
    )
    expect(intermediateZero.status).toBe(201)
  })

  it('WIN/DRAW判定（TARGET 0）: ホスト0 STREAKに対し、挑戦者0 STREAKはDRAW、1 STREAKは即WIN', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createEndlessChallenge(env, { creatorScore: 0 })

    const drawAttempt = await postEndlessAttempt(env, challenge.id, { score: 0 })
    expect(drawAttempt.result).toBe('draw')
    expect(drawAttempt.decidedBy).toBe('streak')

    const winAttempt = await postEndlessAttempt(env, challenge.id, { score: 1 })
    expect(winAttempt.result).toBe('win')
    expect(winAttempt.decidedBy).toBe('streak')
  })

  it('GET /api/challenges/:id: 作成したENDLESS Challengeを同じ内容で取得できる', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const created = await createEndlessChallenge(env)
    const res = await worker.fetch(new Request(`https://example.com/api/challenges/${created.id}`), env)
    const body = (await res.json()) as ChallengeApiResult<ChallengeRecord>
    expect(body.ok).toBe(true)
    if (!body.ok) throw new Error('expected fetch to succeed')
    expect(body.value).toEqual(created)
  })

  it('WIN判定: 挑戦者のSTREAKがホストを超えるとresult=win・decidedBy=streak', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createEndlessChallenge(env) // hostStreak=37
    const attempt = await postEndlessAttempt(env, challenge.id, { score: 38 })
    expect(attempt.result).toBe('win')
    expect(attempt.decidedBy).toBe('streak')
    expect(attempt.performance).toBeNull()
  })

  it('DRAW判定: 挑戦者のSTREAKがホストと同数ならresult=draw・decidedBy=streak（タイブレークなし）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createEndlessChallenge(env) // hostStreak=37
    const attempt = await postEndlessAttempt(env, challenge.id, { score: 37 })
    expect(attempt.result).toBe('draw')
    expect(attempt.decidedBy).toBe('streak')
  })

  it('LOSE判定: 挑戦者のSTREAKがホスト未満ならresult=lose・decidedBy=streak', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createEndlessChallenge(env) // hostStreak=37
    const attempt = await postEndlessAttempt(env, challenge.id, { score: 20 })
    expect(attempt.result).toBe('lose')
    expect(attempt.decidedBy).toBe('streak')
  })

  it('POST attempts: mode=endlessのChallengeへの挑戦はscoreが整数でないと400を返す', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createEndlessChallenge(env)
    const authedEnv = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(authedEnv, 'pid-challenger-1')
    const res = await worker.fetch(
      new Request(`https://example.com/api/challenges/${challenge.id}/attempts`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          playerId: 'pid-challenger-1',
          nickname: '挑戦者太郎',
          avatar: { kind: 'preset', iconId: 'star' },
          equippedTitle: null,
          score: 38.5,
        }),
      }),
      authedEnv as never,
    )
    expect(res.status).toBe(400)
  })
})

describe('worker fetch handler: POST /api/challenges/summaries (Ver.6 Phase 5.3: 送った挑戦状一覧)', () => {
  it('複数idぶんの要約（基準記録・挑戦者数・総attempt数・突破者数）を一括取得できる', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challengeA = await createSampleChallenge(env, { creatorScore: 100 })
    const challengeB = await createSampleChallenge(env, { creatorScore: 200 })

    await postAttempt(env, challengeA.id, { playerId: 'pid-a', performance: { finalDopaPercent: 50 } })
    await postAttempt(env, challengeA.id, { playerId: 'pid-a', performance: { finalDopaPercent: 500 } })
    await postAttempt(env, challengeA.id, { playerId: 'pid-b', performance: { finalDopaPercent: 10 } })

    const res = await worker.fetch(
      new Request('https://example.com/api/challenges/summaries', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ids: [challengeA.id, challengeB.id, 'does-not-exist'] }),
      }),
      env,
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as ChallengeApiResult<
      { id: string; creatorScore: number; challengerCount: number; attemptCount: number; clearedCount: number; defeatedCount: number }[]
    >
    expect(body.ok).toBe(true)
    if (!body.ok) throw new Error('expected summaries fetch to succeed')
    const summaryA = body.value.find((s) => s.id === challengeA.id)
    const summaryB = body.value.find((s) => s.id === challengeB.id)
    expect(summaryA).toEqual({
      id: challengeA.id,
      mode: 'challenge500',
      creatorScore: 100,
      createdAt: challengeA.createdAt,
      challengerCount: 2,
      attemptCount: 3,
      clearedCount: 1,
      defeatedCount: 2,
    })
    expect(summaryB).toEqual({
      id: challengeB.id,
      mode: 'challenge500',
      creatorScore: 200,
      createdAt: challengeB.createdAt,
      challengerCount: 0,
      attemptCount: 0,
      clearedCount: 0,
      defeatedCount: 0,
    })
    expect(body.value.find((s) => s.id === 'does-not-exist')).toBeUndefined()
  })

  it('idsが空配列・非配列・非文字列混入のいずれも400 invalid_inputを返す', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }

    const empty = await worker.fetch(
      new Request('https://example.com/api/challenges/summaries', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ids: [] }),
      }),
      env,
    )
    expect(empty.status).toBe(400)

    const notArray = await worker.fetch(
      new Request('https://example.com/api/challenges/summaries', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ids: 'not-an-array' }),
      }),
      env,
    )
    expect(notArray.status).toBe(400)
  })
})

describe('worker fetch handler: POST /api/challenges/participated-summaries (Ver.6 Phase 5.4: 参加したChallenge一覧)', () => {
  it('指定したplayerIdの挑戦だけを対象に、ホスト情報・ホスト基準記録・自分の挑戦回数・最新resultを返す（挑戦者視点のまま、反転しない）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challengeA = await createSampleChallenge(env, { creatorNickname: 'ホストA', creatorScore: 100 })
    const challengeB = await createSampleChallenge(env, { creatorNickname: 'ホストB', creatorScore: 999 })

    // pid-meはchallengeAへ2回挑戦（LOSE→WIN）。pid-otherの挑戦は自分の集計に混ざらないこと。
    await postAttempt(env, challengeA.id, { playerId: 'pid-me', performance: { finalDopaPercent: 10 } })
    await postAttempt(env, challengeA.id, { playerId: 'pid-me', performance: { finalDopaPercent: 500 } })
    await postAttempt(env, challengeA.id, { playerId: 'pid-other', performance: { finalDopaPercent: 500 } })
    // challengeBはpid-meが未挑戦（一覧に含まれないこと）。

    const authedEnv = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(authedEnv, 'pid-me')
    const res = await worker.fetch(
      new Request('https://example.com/api/challenges/participated-summaries', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ids: [challengeA.id, challengeB.id, 'does-not-exist'] }),
      }),
      authedEnv as never,
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as ChallengeApiResult<
      {
        id: string
        creatorNickname: string
        creatorScore: number
        myAttemptCount: number
        myLatestResult: 'win' | 'lose'
        hostPerformance: ChallengePerformance | null
      }[]
    >
    expect(body.ok).toBe(true)
    if (!body.ok) throw new Error('expected participated-summaries fetch to succeed')
    expect(body.value.length).toBe(1)
    expect(body.value[0]).toMatchObject({
      id: challengeA.id,
      creatorNickname: 'ホストA',
      creatorScore: 100,
      myAttemptCount: 2,
      myLatestResult: 'win',
    })
    expect(body.value[0].hostPerformance).toEqual(challengeA.performance)
    // challengeB（未挑戦）・存在しないidはどちらも結果に含まれない。
    expect(body.value.find((s) => s.id === challengeB.id)).toBeUndefined()
  })

  it('DB上のresultは常に挑戦者視点のまま返る（ホスト視点への反転はクライアント側の表示専用ロジックの責務）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env, { creatorScore: 100 })
    // 挑戦者が意図的にホストより低い記録でLOSEする。
    await postAttempt(env, challenge.id, { playerId: 'pid-me', performance: { finalDopaPercent: 1 } })

    const authedEnv = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(authedEnv, 'pid-me')
    const res = await worker.fetch(
      new Request('https://example.com/api/challenges/participated-summaries', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ids: [challenge.id] }),
      }),
      authedEnv as never,
    )
    const body = (await res.json()) as ChallengeApiResult<{ myLatestResult: 'win' | 'lose' }[]>
    if (!body.ok) throw new Error('expected fetch to succeed')
    expect(body.value[0].myLatestResult).toBe('lose')
  })

  it('認証無しでは401（bodyのplayerIdはもう受け取らない——詐称できない）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }

    const res = await worker.fetch(
      new Request('https://example.com/api/challenges/participated-summaries', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ids: ['some-id'] }),
      }),
      env as never,
    )
    expect(res.status).toBe(401)
  })

  it('idsが空配列は400 invalid_inputを返す', async () => {
    const db = createFakeD1Database()
    const authedEnv = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(authedEnv, 'pid-me')

    const emptyIds = await worker.fetch(
      new Request('https://example.com/api/challenges/participated-summaries', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ids: [] }),
      }),
      authedEnv as never,
    )
    expect(emptyIds.status).toBe(400)
  })
})

/**
 * 次フェーズ（DOPA PASS基盤ラウンド、item 15 PRIVATE ROOM）: POST/GET /api/rooms/private
 * のルーティング層テスト。PRIVATE_ROOM（Durable Object binding）自体は実際のDOではなく、
 * 「渡されたinternal/* パスへfetchが来たら200を返すだけ」の最小フェイクを使う
 * ——ここでの検証対象はPrivateRoom DOの内部ロジックではなく、ルーティング・
 * 「1部屋/ホスト」制限のD1連携（claimRoomForHost）だけ。
 */
function fakePrivateRoomNamespace() {
  return {
    idFromName: (name: string) => name,
    get: () => ({
      fetch: async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
    }),
  }
}

/**
 * Phase9（セキュリティ強化ラウンド、item 3）: 認証必須になった各エンドポイントのテストが、
 * 本物の/api/auth/device-tokenエンドポイントを経由してBearerトークンを発行するための
 * 共通ヘルパー。testFakeD1.ts/friendsTestFakeD1.ts双方に追加したdevice_credentials最小実装
 * （_seedDevice）を使う——authTestFakeD1.tsのregisterAndGetDeviceTokenと同じ発想。
 */
async function issueTestAuthToken(env: { CHALLENGE_DB: never; AUTH_SECRET: string }, playerId: string): Promise<string> {
  const { generateDeviceSecret, sha256Hex } = await import('./auth')
  const deviceSecret = generateDeviceSecret()
  const deviceSecretHash = await sha256Hex(deviceSecret)
  ;(env.CHALLENGE_DB as unknown as { _seedDevice(playerId: string, deviceSecretHash: string): void })._seedDevice(playerId, deviceSecretHash)
  const tokenRes = await worker.fetch(
    new Request('https://example.com/api/auth/device-token', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerId, deviceSecret }),
    }),
    env,
  )
  const { token } = (await tokenRes.json()) as { token: string }
  return token
}

describe('worker fetch handler: POST/GET /api/rooms/private (DOPA PASS基盤ラウンド item 15 PRIVATE ROOM)', () => {
  it('CHALLENGE_DB/PRIVATE_ROOM/AUTH_SECRETのいずれかが無ければnot_configuredを返す', async () => {
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ hostProfile: { nickname: 'A', avatar: { kind: 'preset', iconId: 'star' }, equippedTitleId: null } }),
      }),
      {} as never,
    )
    const body = (await res.json()) as ChallengeApiResult<never>
    expect(body.ok).toBe(false)
    if (!body.ok) expect(body.error).toBe('not_configured')
  })

  it('認証無しでは401 unauthorized（hostPlayerIdをbodyで詐称できない）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomNamespace() as never, AUTH_SECRET: 'test-secret' as never }
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ hostProfile: { nickname: 'A', avatar: { kind: 'preset', iconId: 'star' }, equippedTitleId: null } }),
      }),
      env,
    )
    expect(res.status).toBe(401)
  })

  it('hostProfile欠落は400 invalid_input', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomNamespace() as never, AUTH_SECRET: 'test-secret' }
    db._seedDeviceEntitlement('host1', 1000)
    const token = await issueTestAuthToken(env, 'host1')
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      }),
      env as never,
    )
    expect(res.status).toBe(400)
  })

  it('DOPA PASS未所持の認証済みplayerIdは403 pass_required（クライアント側のpaywallゲートに依存しない）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomNamespace() as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(env, 'no-pass-host')
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ hostProfile: { nickname: 'A', avatar: { kind: 'preset', iconId: 'star' }, equippedTitleId: null } }),
      }),
      env as never,
    )
    expect(res.status).toBe(403)
    const body = (await res.json()) as ChallengeApiResult<never>
    expect(body.ok).toBe(false)
    if (!body.ok) expect(body.error).toBe('pass_required')
  })

  it('他人のhostPlayerIdをbodyで送っても無視され、自分自身の認証済みplayerIdでルームが作られる（なりすまし不可）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomNamespace() as never, AUTH_SECRET: 'test-secret' }
    db._seedDeviceEntitlement('real-pass-owner', 1000) // 攻撃者が詐称しようとする、PASSを本当に持つ別人
    const attackerToken = await issueTestAuthToken(env, 'attacker') // 攻撃者自身はPASS未所持
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${attackerToken}` },
        body: JSON.stringify({ hostPlayerId: 'real-pass-owner', hostProfile: { nickname: 'A', avatar: { kind: 'preset', iconId: 'star' }, equippedTitleId: null } }),
      }),
      env as never,
    )
    // bodyのhostPlayerId(='real-pass-owner')は無視され、トークンのplayerId(='attacker')で判定されるため403になる。
    expect(res.status).toBe(403)
  })

  it('新規ホストの作成は201・roomCodeを返す（DOPA PASS所持者）', async () => {
    const db = createFakeD1Database()
    db._seedDeviceEntitlement('host1', 1000)
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomNamespace() as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(env, 'host1')
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ hostProfile: { nickname: 'A', avatar: { kind: 'preset', iconId: 'star' }, equippedTitleId: null } }),
      }),
      env as never,
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as ChallengeApiResult<{ roomCode: string }>
    if (!body.ok) throw new Error('expected success')
    expect(typeof body.value.roomCode).toBe('string')
  })

  it('アカウント連携済みplayerIdはアカウント単位のDOPA PASSでも作成できる', async () => {
    const db = createFakeD1Database()
    db._seedAccount('acct-1')
    db._linkDeviceToAccount('host-linked', 'acct-1')
    db._seedAccountEntitlement('acct-1', 1000)
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomNamespace() as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(env, 'host-linked')
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ hostProfile: { nickname: 'A', avatar: { kind: 'preset', iconId: 'star' }, equippedTitleId: null } }),
      }),
      env as never,
    )
    expect(res.status).toBe(201)
  })

  it('同じホストが2回目に作成を試みると、既存roomCodeへ戻す（新規作成しない）', async () => {
    const db = createFakeD1Database()
    db._seedDeviceEntitlement('host1', 1000)
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomNamespace() as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(env, 'host1')
    const profile = { nickname: 'A', avatar: { kind: 'preset', iconId: 'star' }, equippedTitleId: null }

    const first = await worker.fetch(
      new Request('https://example.com/api/rooms/private', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ hostProfile: profile }),
      }),
      env as never,
    )
    const firstBody = (await first.json()) as ChallengeApiResult<{ roomCode: string }>
    if (!firstBody.ok) throw new Error('expected success')

    const second = await worker.fetch(
      new Request('https://example.com/api/rooms/private', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ hostProfile: profile }),
      }),
      env as never,
    )
    expect(second.status).toBe(200)
    const secondBody = (await second.json()) as ChallengeApiResult<{ roomCode: string }>
    if (!secondBody.ok) throw new Error('expected success')
    expect(secondBody.value.roomCode).toBe(firstBody.value.roomCode)
  })

  it('GET /api/rooms/private/:roomCode: 不正な形式のroomCodeはnot_found', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomNamespace() as never }
    const res = await worker.fetch(new Request('https://example.com/api/rooms/private/!!!'), env)
    const body = await res.json()
    expect(body).toEqual({ ok: false, reason: 'not_found' })
  })

  it('GET /api/rooms/private/active/:hostPlayerId: 作成前はnull、作成後はそのroomCode', async () => {
    const db = createFakeD1Database()
    db._seedDeviceEntitlement('host1', 1000)
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomNamespace() as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(env, 'host1')

    const before = await worker.fetch(new Request('https://example.com/api/rooms/private/active/host1'), env as never)
    expect(await before.json()).toEqual({ ok: true, roomCode: null })

    const profile = { nickname: 'A', avatar: { kind: 'preset', iconId: 'star' }, equippedTitleId: null }
    const created = await worker.fetch(
      new Request('https://example.com/api/rooms/private', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ hostProfile: profile }),
      }),
      env as never,
    )
    const createdBody = (await created.json()) as ChallengeApiResult<{ roomCode: string }>
    if (!createdBody.ok) throw new Error('expected success')

    const after = await worker.fetch(new Request('https://example.com/api/rooms/private/active/host1'), env as never)
    expect(await after.json()).toEqual({ ok: true, roomCode: createdBody.value.roomCode })
  })

  it('GET /api/rooms/private/membership/:playerId: 参加していなければroomCode=null、参加中ならroomCode/isHostを返す（item 46-47）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }

    const before = await worker.fetch(new Request('https://example.com/api/rooms/private/membership/p1'), env)
    expect(await before.json()).toEqual({ ok: true, roomCode: null, isHost: false })

    const repo = createD1PrivateRoomRepository(db as never)
    await repo.claimRoomForHost('p1', 'ABCDEF', 1000)
    await repo.recordMembership('p1', 'ABCDEF', 1000)
    await repo.recordMembership('p2', 'ABCDEF', 2000)

    const hostRes = await worker.fetch(new Request('https://example.com/api/rooms/private/membership/p1'), env)
    expect(await hostRes.json()).toEqual({ ok: true, roomCode: 'ABCDEF', isHost: true })

    const guestRes = await worker.fetch(new Request('https://example.com/api/rooms/private/membership/p2'), env)
    expect(await guestRes.json()).toEqual({ ok: true, roomCode: 'ABCDEF', isHost: false })
  })

  it('GET /api/rooms/private/membership/:playerId: CHALLENGE_DB未設定時はroomCode=nullで安全に失敗する', async () => {
    const res = await worker.fetch(new Request('https://example.com/api/rooms/private/membership/p1'), {} as never)
    expect(await res.json()).toEqual({ ok: true, roomCode: null, isHost: false })
  })
})

/**
 * 次フェーズ（FRIENDS/ナビ刷新ラウンド、item 27）: FRIENDSルート群のルーティング層テスト。
 * friendsRepository.test.tsが既に（repository単体で）申請→承認/拒否・重複ガード等の
 * ロジック自体を検証済みのため、ここではHTTPルーティング・入力検証・ステータスコードだけを見る。
 */
describe('worker fetch handler: FRIENDSルート群 (FRIENDS/ナビ刷新ラウンド item 27; Phase9 item3で認証必須化)', () => {
  function friendsEnv() {
    return { CHALLENGE_DB: createFriendsFakeD1Database() as never, AUTH_SECRET: 'test-secret' }
  }
  function authHeader(token: string) {
    return { 'content-type': 'application/json', Authorization: `Bearer ${token}` }
  }

  it('POST /api/friends/code: 認証無しでは401（playerIdをbodyで詐称できない）', async () => {
    const res = await worker.fetch(
      new Request('https://example.com/api/friends/code', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }),
      friendsEnv() as never,
    )
    expect(res.status).toBe(401)
  })

  it('POST /api/friends/code: 同じ認証済みplayerIdに同じコードを返す', async () => {
    const env = friendsEnv()
    const token = await issueTestAuthToken(env, 'p1')
    const first = await worker.fetch(new Request('https://example.com/api/friends/code', { method: 'POST', headers: authHeader(token) }), env as never)
    const second = await worker.fetch(new Request('https://example.com/api/friends/code', { method: 'POST', headers: authHeader(token) }), env as never)
    const firstBody = (await first.json()) as { ok: true; code: string }
    const secondBody = (await second.json()) as { ok: true; code: string }
    expect(firstBody.code).toBe(secondBody.code)
  })

  it('POST /api/friends/requests → GET incoming → POST respond の一連の流れ', async () => {
    const env = friendsEnv()
    const tokenP1 = await issueTestAuthToken(env, 'p1')
    const tokenP2 = await issueTestAuthToken(env, 'p2')

    await worker.fetch(
      new Request('https://example.com/api/players/p1/profile', {
        method: 'POST',
        headers: authHeader(tokenP1),
        body: JSON.stringify({
          profile: {
            nickname: 'Alice',
            avatar: { kind: 'preset', iconId: 'star' },
            equippedTitleId: null,
            hasDopaPass: false,
            bestDopaPercent: 0,
            endlessBeginnerBest: 0,
            endlessIntermediateBest: 0,
            endlessAdvancedBest: 0,
            worldBattleWins: 0,
            achievementCount: 0,
            updatedAt: 1000,
          },
        }),
      }),
      env as never,
    )

    const codeRes = await worker.fetch(new Request('https://example.com/api/friends/code', { method: 'POST', headers: authHeader(tokenP2) }), env as never)
    const { code } = (await codeRes.json()) as { code: string }

    const sendRes = await worker.fetch(
      new Request('https://example.com/api/friends/requests', { method: 'POST', headers: authHeader(tokenP1), body: JSON.stringify({ toCode: code }) }),
      env as never,
    )
    expect(await sendRes.json()).toEqual({ ok: true, status: 'pending' })

    const incomingRes = await worker.fetch(new Request('https://example.com/api/friends/requests/incoming', { headers: authHeader(tokenP2) }), env as never)
    const incomingBody = (await incomingRes.json()) as { ok: true; value: { requestId: string; fromPlayerId: string }[] }
    expect(incomingBody.value).toHaveLength(1)
    expect(incomingBody.value[0].fromPlayerId).toBe('p1')

    const respondRes = await worker.fetch(
      new Request(`https://example.com/api/friends/requests/${incomingBody.value[0].requestId}/respond`, {
        method: 'POST',
        headers: authHeader(tokenP2),
        body: JSON.stringify({ action: 'accept' }),
      }),
      env as never,
    )
    expect(await respondRes.json()).toEqual({ ok: true })

    const friendsRes = await worker.fetch(new Request('https://example.com/api/friends', { headers: authHeader(tokenP2) }), env as never)
    const friendsBody = (await friendsRes.json()) as { ok: true; value: { playerId: string; presence: string }[] }
    expect(friendsBody.value).toEqual([expect.objectContaining({ playerId: 'p1', presence: 'offline' })])
  })

  it('他人のfromPlayerIdをbodyで送っても無視され、自分自身の認証済みplayerIdとして申請される（なりすまし不可）', async () => {
    const env = friendsEnv()
    const victimToken = await issueTestAuthToken(env, 'victim')
    const attackerToken = await issueTestAuthToken(env, 'attacker')
    // listIncomingRequestsは公開プロフィールが無い相手からの申請を一覧に出さない仕様
    // （架空のプロフィールを合成しない誠実さ方針）のため、確認のためattacker側に用意する。
    await worker.fetch(
      new Request('https://example.com/api/players/attacker/profile', {
        method: 'POST',
        headers: authHeader(attackerToken),
        body: JSON.stringify({
          profile: {
            nickname: 'Attacker',
            avatar: { kind: 'preset', iconId: 'star' },
            equippedTitleId: null,
            hasDopaPass: false,
            bestDopaPercent: 0,
            endlessBeginnerBest: 0,
            endlessIntermediateBest: 0,
            endlessAdvancedBest: 0,
            worldBattleWins: 0,
            achievementCount: 0,
            updatedAt: 1000,
          },
        }),
      }),
      env as never,
    )
    const codeRes = await worker.fetch(new Request('https://example.com/api/friends/code', { method: 'POST', headers: authHeader(victimToken) }), env as never)
    const { code } = (await codeRes.json()) as { code: string }

    // 攻撃者が、bodyにvictimのplayerIdを詐称してvictim自身として申請を送ろうとする。
    const res = await worker.fetch(
      new Request('https://example.com/api/friends/requests', {
        method: 'POST',
        headers: authHeader(attackerToken),
        body: JSON.stringify({ fromPlayerId: 'victim', toCode: code }),
      }),
      env as never,
    )
    // bodyのfromPlayerId(='victim')は無視され、トークンのplayerId(='attacker')がfromとして使われる
    // ——victim宛の自己宛て申請にはならず、通常どおりpendingになる（attacker→victim）。
    expect(await res.json()).toEqual({ ok: true, status: 'pending' })

    const incomingRes = await worker.fetch(new Request('https://example.com/api/friends/requests/incoming', { headers: authHeader(victimToken) }), env as never)
    const incomingBody = (await incomingRes.json()) as { ok: true; value: { fromPlayerId: string }[] }
    expect(incomingBody.value.some((r) => r.fromPlayerId === 'attacker')).toBe(true)
  })

  it('POST /api/friends/requests/by-player-id: playerIdを直接指定して申請を送れる（item 48）', async () => {
    const env = friendsEnv()
    const tokenP1 = await issueTestAuthToken(env, 'p1')
    const res = await worker.fetch(
      new Request('https://example.com/api/friends/requests/by-player-id', {
        method: 'POST',
        headers: authHeader(tokenP1),
        body: JSON.stringify({ toPlayerId: 'p2' }),
      }),
      env as never,
    )
    expect(await res.json()).toEqual({ ok: true, status: 'pending' })

    const tokenP2 = await issueTestAuthToken(env, 'p2')
    const incomingRes = await worker.fetch(new Request('https://example.com/api/friends/requests/incoming', { headers: authHeader(tokenP2) }), env as never)
    const incomingBody = (await incomingRes.json()) as { ok: true; value: { fromPlayerId: string }[] }
    expect(incomingBody.value).toHaveLength(0) // p1の公開プロフィールが無いため一覧には出ないが、申請行自体は作られている

    const selfRes = await worker.fetch(
      new Request('https://example.com/api/friends/requests/by-player-id', {
        method: 'POST',
        headers: authHeader(tokenP1),
        body: JSON.stringify({ toPlayerId: 'p1' }),
      }),
      env as never,
    )
    expect(await selfRes.json()).toEqual({ ok: false, reason: 'self_request' })
  })

  it('GET /api/players/:playerId/profile: 未登録ならnot_found（公開プロフィールの参照は未認証のまま開いている——targetを見る機能自体が意図通り）', async () => {
    const res = await worker.fetch(new Request('https://example.com/api/players/nobody/profile'), friendsEnv() as never)
    expect(res.status).toBe(404)
  })

  it('GET /api/friends/relationship: 何の関係もなければnone、申請中はpending_outgoing/incoming（item 48; viewerIdは認証済みplayerIdから取る）', async () => {
    const env = friendsEnv()
    const tokenP1 = await issueTestAuthToken(env, 'p1')
    const tokenP2 = await issueTestAuthToken(env, 'p2')

    const noneRes = await worker.fetch(new Request('https://example.com/api/friends/relationship?targetId=p2', { headers: authHeader(tokenP1) }), env as never)
    expect(await noneRes.json()).toEqual({ ok: true, status: 'none' })

    const codeRes = await worker.fetch(new Request('https://example.com/api/friends/code', { method: 'POST', headers: authHeader(tokenP2) }), env as never)
    const { code } = (await codeRes.json()) as { code: string }
    await worker.fetch(
      new Request('https://example.com/api/friends/requests', { method: 'POST', headers: authHeader(tokenP1), body: JSON.stringify({ toCode: code }) }),
      env as never,
    )

    const outgoingRes = await worker.fetch(new Request('https://example.com/api/friends/relationship?targetId=p2', { headers: authHeader(tokenP1) }), env as never)
    expect(await outgoingRes.json()).toEqual({ ok: true, status: 'pending_outgoing' })
    const incomingRes = await worker.fetch(new Request('https://example.com/api/friends/relationship?targetId=p1', { headers: authHeader(tokenP2) }), env as never)
    expect(await incomingRes.json()).toEqual({ ok: true, status: 'pending_incoming' })
  })

  it('POST /api/friends/remove: 認証済みplayerId自身からのみ外せる（bodyのplayerIdは詐称しても無視される）', async () => {
    const env = friendsEnv()
    const tokenP1 = await issueTestAuthToken(env, 'p1')
    const tokenP2 = await issueTestAuthToken(env, 'p2')
    // listIncomingRequestsは公開プロフィールが無い相手からの申請を一覧に出さない仕様のため用意する。
    await worker.fetch(
      new Request('https://example.com/api/players/p1/profile', {
        method: 'POST',
        headers: authHeader(tokenP1),
        body: JSON.stringify({
          profile: {
            nickname: 'P1',
            avatar: { kind: 'preset', iconId: 'star' },
            equippedTitleId: null,
            hasDopaPass: false,
            bestDopaPercent: 0,
            endlessBeginnerBest: 0,
            endlessIntermediateBest: 0,
            endlessAdvancedBest: 0,
            worldBattleWins: 0,
            achievementCount: 0,
            updatedAt: 1000,
          },
        }),
      }),
      env as never,
    )
    const codeRes = await worker.fetch(new Request('https://example.com/api/friends/code', { method: 'POST', headers: authHeader(tokenP2) }), env as never)
    const { code } = (await codeRes.json()) as { code: string }
    await worker.fetch(
      new Request('https://example.com/api/friends/requests', { method: 'POST', headers: authHeader(tokenP1), body: JSON.stringify({ toCode: code }) }),
      env as never,
    )
    const incomingRes = await worker.fetch(new Request('https://example.com/api/friends/requests/incoming', { headers: authHeader(tokenP2) }), env as never)
    const { value } = (await incomingRes.json()) as { value: { requestId: string }[] }
    await worker.fetch(
      new Request(`https://example.com/api/friends/requests/${value[0].requestId}/respond`, {
        method: 'POST',
        headers: authHeader(tokenP2),
        body: JSON.stringify({ action: 'accept' }),
      }),
      env as never,
    )

    // 認証無しでは401。
    const unauthRes = await worker.fetch(
      new Request('https://example.com/api/friends/remove', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ friendPlayerId: 'p2' }) }),
      env as never,
    )
    expect(unauthRes.status).toBe(401)

    // playerId(=actor)をbodyで詐称しても無視され、必ずトークンの持ち主自身からの解除になる。
    await worker.fetch(
      new Request('https://example.com/api/friends/remove', {
        method: 'POST',
        headers: authHeader(tokenP1),
        body: JSON.stringify({ playerId: 'someone-else', friendPlayerId: 'p2' }),
      }),
      env as never,
    )

    const friendsRes = await worker.fetch(new Request('https://example.com/api/friends', { headers: authHeader(tokenP1) }), env as never)
    expect((await friendsRes.json()) as { value: unknown[] }).toEqual({ ok: true, value: [] })
  })

  it('CHALLENGE_DB/AUTH_SECRET未設定時はnot_configured/空配列で安全に失敗する', async () => {
    const env = {} as never
    const codeRes = await worker.fetch(
      new Request('https://example.com/api/friends/code', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }),
      env,
    )
    expect((await codeRes.json() as { ok: boolean }).ok).toBe(false)

    const listRes = await worker.fetch(new Request('https://example.com/api/friends'), env)
    expect(await listRes.json()).toEqual({ ok: true, value: [] })
  })
})

describe('worker fetch handler: GET /api/battles/stats・/api/battles/performance (Phase9 item3で認証必須化; performanceはPASS必須化)', () => {
  function battleEnv() {
    return { CHALLENGE_DB: createBattleFakeD1Database() as never, AUTH_SECRET: 'test-secret' }
  }
  function authHeader(token: string) {
    return { Authorization: `Bearer ${token}` }
  }

  it('GET /api/battles/stats/:playerId: 認証無しでは401（URLのplayerIdを指定しても他人の戦績は見られない）', async () => {
    const env = battleEnv()
    const res = await worker.fetch(new Request('https://example.com/api/battles/stats/victim'), env as never)
    expect(res.status).toBe(401)
  })

  it('GET /api/battles/stats/:playerId: 認証済みなら自分自身の戦績を返す（URLのplayerIdは権限判定に使わない）', async () => {
    const env = battleEnv()
    const token = await issueTestAuthToken(env, 'p1')
    // URLに他人（victim）を指定しても、トークンの持ち主(p1)自身の戦績が返る。
    const res = await worker.fetch(new Request('https://example.com/api/battles/stats/victim', { headers: authHeader(token) }), env as never)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, value: { wins: 0, losses: 0, draws: 0, currentStreak: 0, maxStreak: 0 } })
  })

  it('GET /api/battles/performance/:playerId: 認証無しでは401', async () => {
    const env = battleEnv()
    const res = await worker.fetch(new Request('https://example.com/api/battles/performance/victim'), env as never)
    expect(res.status).toBe(401)
  })

  it('GET /api/battles/performance/:playerId: DOPA PASS未所持なら403 pass_required（「PASS限定」機能がAPIレベルでも実際に強制される）', async () => {
    const env = battleEnv()
    const token = await issueTestAuthToken(env, 'p1')
    const res = await worker.fetch(new Request('https://example.com/api/battles/performance/p1', { headers: authHeader(token) }), env as never)
    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ ok: false, error: 'pass_required' })
  })

  it('GET /api/battles/performance/:playerId: DOPA PASS所持者は認証済みidentity自身のパフォーマンスを返す', async () => {
    const env = battleEnv()
    const token = await issueTestAuthToken(env, 'p1')
    ;(env.CHALLENGE_DB as unknown as { _seedDeviceEntitlement(playerId: string, grantedAt: number): void })._seedDeviceEntitlement('p1', 1000)
    const res = await worker.fetch(new Request('https://example.com/api/battles/performance/victim', { headers: authHeader(token) }), env as never)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: true; value: unknown }
    expect(body.ok).toBe(true)
  })
})

describe('worker fetch handler: /api/presence/ws (FRIENDS/ナビ刷新ラウンド item 28)', () => {
  it('PRESENCE_HUB未設定ならnot_configured', async () => {
    const res = await worker.fetch(new Request('https://example.com/api/presence/ws'), {} as never)
    const body = (await res.json()) as ChallengeApiResult<never>
    expect(body.ok).toBe(false)
    if (!body.ok) expect(body.error).toBe('not_configured')
  })

  it('PRESENCE_HUB設定時は単一グローバルDO（idFromName("global")）へそのままfetchを渡す', async () => {
    let capturedName: string | null = null
    const env = {
      PRESENCE_HUB: {
        idFromName: (name: string) => {
          capturedName = name
          return name
        },
        get: () => ({ fetch: async () => new Response(null, { status: 200 }) }),
      } as never,
    }
    const res = await worker.fetch(new Request('https://example.com/api/presence/ws'), env as never)
    expect(capturedName).toBe('global')
    expect(res.status).toBe(200)
  })

  /**
   * コーディネーターから報告された実バグの再現テスト（Phase7後の追加レビュー）:
   * withCors()が、WebSocketのupgradeレスポンス（status 101、webSocketペア付き）も
   * 他の通常レスポンスと同じく`new Response(body, {status, headers})`で再構築していた。
   * status 101は200-599の範囲外のためRangeErrorで例外になり（Previewアプリ自身の
   * オリジンがCORS許可リストに含まれているため、実ブラウザ/iOSアプリは同一オリジンでも
   * 必ずOriginヘッダを送る＝corsHeaders()がほぼ毎回非空を返す）、Matchmaker/BattleRoom/
   * PrivateRoom/PresenceHubへの実際のWS接続が軒並み壊れていた。
   * ここでは実際にOriginヘッダ付きのリクエストを送り、DOがstatus 101を返した場合に
   * 例外を投げず、そのレスポンスをそのまま(status 101のまま)返すことを確認する。
   */
  it('Originヘッダ付きのWS upgradeリクエストでも、DOが返すstatus 101のレスポンスをそのまま(例外を投げずに)返す', async () => {
    // 本物のCloudflare Workers（workerd）ランタイムでは`new Response(null, {status:101, webSocket})`
    // は正当に構築できるが、このテストが動くNode/vitest環境のfetch実装（undici）は
    // コンストラクタの時点でstatus 101を拒否する（200-599の範囲外というRangeError）。
    // そのため、ここではwithCors()が実際に読む`status`プロパティだけを持つダミー値で
    // 代用する——本物のResponseかどうかより、withCors()がstatus 101を見て即座に
    // そのまま返す（再構築しない）ことの検証が目的。
    const wsUpgradeResponse = { status: 101, headers: new Headers() } as unknown as Response
    const env = {
      PRESENCE_HUB: {
        idFromName: (name: string) => name,
        get: () => ({ fetch: async () => wsUpgradeResponse }),
      } as never,
    }
    const request = new Request('https://example.com/api/presence/ws', {
      headers: { Upgrade: 'websocket', Origin: 'https://ver6-dopagaki-game.tiger-taiga-55555.workers.dev' },
    })
    const res = await worker.fetch(request, env as never)
    expect(res.status).toBe(101)
    // withCors()がResponseを再構築していない(=同一参照のまま)ことも確認する。
    expect(res).toBe(wsUpgradeResponse)
  })
})

/**
 * [世界対戦リアルタイム参加人数ラウンド] GET /api/battles/world-count。
 * MatchmakerとPresenceHubそれぞれのplayerId集合を、ここ(worker/index.ts)で初めて
 * Setによる重複除去をかけて合計を出す——その重複除去ロジック自体をルート層でテストする
 * （Matchmaker/PresenceHub DO自体はauth.test.ts等と同じ理由でここでは実体化しない。
 * pure engine部分はmatchmakerEngine.test.tsで別途検証済み）。
 */
describe('worker fetch handler: /api/battles/world-count (世界対戦リアルタイム参加人数ラウンド)', () => {
  it('MATCHMAKERまたはPRESENCE_HUB未設定ならnot_configured', async () => {
    const res = await worker.fetch(new Request('https://example.com/api/battles/world-count'), {} as never)
    const body = (await res.json()) as ChallengeApiResult<never>
    expect(body.ok).toBe(false)
    if (!body.ok) expect(body.error).toBe('not_configured')
  })

  function fakeNamespace(responseBody: unknown) {
    return {
      idFromName: (name: string) => name,
      get: () => ({ fetch: async () => new Response(JSON.stringify(responseBody), { status: 200, headers: { 'content-type': 'application/json' } }) }),
    }
  }

  it('マッチング待機中・対戦中・画面を開いているユーザーを重複なく合算する', async () => {
    const env = {
      MATCHMAKER: fakeNamespace({ matchingPlayerIds: ['a', 'b'], inBattlePlayerIds: ['c', 'd'] }) as never,
      PRESENCE_HUB: fakeNamespace({ playerIds: ['b', 'c', 'e'] }) as never,
    }
    const res = await worker.fetch(new Request('https://example.com/api/battles/world-count'), env as never)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: true; total: number; matching: number; inBattle: number }
    expect(body.ok).toBe(true)
    // a,b,c,d,e の5人（bとcは2箇所に出現するが1人として数える）。
    expect(body.total).toBe(5)
    expect(body.matching).toBe(2)
    expect(body.inBattle).toBe(2)
  })

  it('誰も参加していなければ0人として正確に返す（架空の人数を出さない）', async () => {
    const env = {
      MATCHMAKER: fakeNamespace({ matchingPlayerIds: [], inBattlePlayerIds: [] }) as never,
      PRESENCE_HUB: fakeNamespace({ playerIds: [] }) as never,
    }
    const res = await worker.fetch(new Request('https://example.com/api/battles/world-count'), env as never)
    const body = (await res.json()) as { ok: true; total: number; matching: number; inBattle: number }
    expect(body).toEqual({ ok: true, total: 0, matching: 0, inBattle: 0 })
  })

  it('DO呼び出しが失敗した場合はinternal_errorを返す(架空の人数を返さない)', async () => {
    const env = {
      MATCHMAKER: { idFromName: (n: string) => n, get: () => ({ fetch: async () => new Response(null, { status: 500 }) }) } as never,
      PRESENCE_HUB: fakeNamespace({ playerIds: [] }) as never,
    }
    const res = await worker.fetch(new Request('https://example.com/api/battles/world-count'), env as never)
    const body = (await res.json()) as ChallengeApiResult<never>
    expect(body.ok).toBe(false)
    if (!body.ok) expect(body.error).toBe('internal_error')
  })
})

/**
 * 次フェーズ（ゲーム機能クローズラウンド、item 75-77）: POST /api/rooms/private/:roomCode/invite
 * 等のルート層テスト。実際に報告されたバグ（招待ボタンが相手のオンライン状態だけで
 * 無効化され、オフラインの相手には一生招待できなかった）の修正——ここではプレゼンスを
 * 一切見ない、サーバー権威の適格性判定（ホスト本人・フレンド関係・未参加・定員未満・
 * ルーム有効）が正しく機能することを検証する。
 */
function fakePrivateRoomStatusNamespace(memberCount: number, closed = false) {
  return {
    idFromName: (name: string) => name,
    get: () => ({
      fetch: async (input: RequestInfo) => {
        const url = typeof input === 'string' ? input : (input as Request).url
        if (url.endsWith('/internal/status')) {
          return new Response(JSON.stringify({ ok: true, closed, memberCount }), { status: 200 })
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200 })
      },
    }),
  }
}

async function seedHostedRoom(db: ReturnType<typeof createFakeD1Database>, hostPlayerId: string, roomCode: string) {
  const repo = createD1PrivateRoomRepository(db as never)
  await repo.claimRoomForHost(hostPlayerId, roomCode, 1000)
}

describe('worker fetch handler: POST /api/rooms/private/:roomCode/invite (item 75-77)', () => {
  it('ホスト本人・フレンド・未参加・定員未満なら成功し、D1へ永続化される（相手がOFFLINEでも成功する——実際に報告されたバグの修正）', async () => {
    const db = createFakeD1Database()
    await seedHostedRoom(db, 'host1', 'ABCDEF')
    db._seedFriendship('host1', 'friend1')
    db._seedPublicProfile('host1', 'ホスト太郎')
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomStatusNamespace(1) as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(env, 'host1')
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private/ABCDEF/invite', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ toPlayerId: 'friend1' }),
      }),
      env as never,
    )
    expect(await res.json()).toEqual({ ok: true })
    const repo = createD1PrivateRoomRepository(db as never)
    expect(await repo.listPendingInvitesForPlayer('friend1')).toEqual([{ roomCode: 'ABCDEF', fromPlayerId: 'host1', createdAt: expect.any(Number) }])
  })

  it('認証無しでは401 unauthorized（fromPlayerIdをbodyで詐称できない）', async () => {
    const db = createFakeD1Database()
    await seedHostedRoom(db, 'host1', 'ABCDEF')
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomStatusNamespace(1) as never, AUTH_SECRET: 'test-secret' as never }
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private/ABCDEF/invite', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ toPlayerId: 'friend1' }),
      }),
      env,
    )
    expect(res.status).toBe(401)
  })

  it('ホストでない人が送ろうとするとnot_host（他人のfromPlayerIdを詐称してもトークンのplayerIdが使われるので無意味）', async () => {
    const db = createFakeD1Database()
    await seedHostedRoom(db, 'host1', 'ABCDEF')
    db._seedFriendship('guest1', 'friend1')
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomStatusNamespace(1) as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(env, 'guest1')
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private/ABCDEF/invite', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ toPlayerId: 'friend1' }),
      }),
      env as never,
    )
    expect(await res.json()).toEqual({ ok: false, reason: 'not_host' })
  })

  it('フレンドでない相手にはnot_friends', async () => {
    const db = createFakeD1Database()
    await seedHostedRoom(db, 'host1', 'ABCDEF')
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomStatusNamespace(1) as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(env, 'host1')
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private/ABCDEF/invite', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ toPlayerId: 'stranger1' }),
      }),
      env as never,
    )
    expect(await res.json()).toEqual({ ok: false, reason: 'not_friends' })
  })

  it('既にそのルームのメンバーにはalready_member', async () => {
    const db = createFakeD1Database()
    await seedHostedRoom(db, 'host1', 'ABCDEF')
    db._seedFriendship('host1', 'friend1')
    const repo = createD1PrivateRoomRepository(db as never)
    await repo.recordMembership('friend1', 'ABCDEF', 1000)
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomStatusNamespace(2) as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(env, 'host1')
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private/ABCDEF/invite', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ toPlayerId: 'friend1' }),
      }),
      env as never,
    )
    expect(await res.json()).toEqual({ ok: false, reason: 'already_member' })
  })

  it('定員（8人）に達したルームへはfull', async () => {
    const db = createFakeD1Database()
    await seedHostedRoom(db, 'host1', 'ABCDEF')
    db._seedFriendship('host1', 'friend1')
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomStatusNamespace(8) as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(env, 'host1')
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private/ABCDEF/invite', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ toPlayerId: 'friend1' }),
      }),
      env as never,
    )
    expect(await res.json()).toEqual({ ok: false, reason: 'full' })
  })

  it('終了済みのルームへはroom_closed', async () => {
    const db = createFakeD1Database()
    await seedHostedRoom(db, 'host1', 'ABCDEF')
    db._seedFriendship('host1', 'friend1')
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomStatusNamespace(1, true) as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(env, 'host1')
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private/ABCDEF/invite', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ toPlayerId: 'friend1' }),
      }),
      env as never,
    )
    expect(await res.json()).toEqual({ ok: false, reason: 'room_closed' })
  })

  it('自分自身へはself_invite', async () => {
    const db = createFakeD1Database()
    await seedHostedRoom(db, 'host1', 'ABCDEF')
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomStatusNamespace(1) as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(env, 'host1')
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private/ABCDEF/invite', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ toPlayerId: 'host1' }),
      }),
      env as never,
    )
    expect(await res.json()).toEqual({ ok: false, reason: 'self_invite' })
  })

  it('同じ招待を二重送信しても1件しか残らない（二重送信防止）', async () => {
    const db = createFakeD1Database()
    await seedHostedRoom(db, 'host1', 'ABCDEF')
    db._seedFriendship('host1', 'friend1')
    const env = { CHALLENGE_DB: db as never, PRIVATE_ROOM: fakePrivateRoomStatusNamespace(1) as never, AUTH_SECRET: 'test-secret' }
    const token = await issueTestAuthToken(env, 'host1')
    const send = () =>
      worker.fetch(
        new Request('https://example.com/api/rooms/private/ABCDEF/invite', {
          method: 'POST',
          headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ toPlayerId: 'friend1' }),
        }),
        env as never,
      )
    await send()
    const second = await send()
    expect(await second.json()).toEqual({ ok: true })
    const repo = createD1PrivateRoomRepository(db as never)
    expect(await repo.listPendingInvitesForPlayer('friend1')).toHaveLength(1)
  })

  it('CHALLENGE_DB/PRIVATE_ROOM/AUTH_SECRETのいずれかが無ければnot_configured', async () => {
    const res = await worker.fetch(
      new Request('https://example.com/api/rooms/private/ABCDEF/invite', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ toPlayerId: 'friend1' }),
      }),
      {} as never,
    )
    const body = (await res.json()) as ChallengeApiResult<never>
    expect(body.ok).toBe(false)
    if (!body.ok) expect(body.error).toBe('not_configured')
  })
})

describe('worker fetch handler: GET /api/rooms/private/:roomCode/invites/outgoing (item 75-77)', () => {
  it('そのルームから招待済みのplayerId一覧を返す（ロビーの「招待済み」表示用）', async () => {
    const db = createFakeD1Database()
    const repo = createD1PrivateRoomRepository(db as never)
    await repo.createRoomInvite('ABCDEF', 'host1', 'friend1', 1000)
    const env = { CHALLENGE_DB: db as never }
    const res = await worker.fetch(new Request('https://example.com/api/rooms/private/ABCDEF/invites/outgoing'), env)
    expect(await res.json()).toEqual({ ok: true, toPlayerIds: ['friend1'] })
  })
})

describe('worker fetch handler: GET /api/rooms/private/invites/incoming (item 75-77)', () => {
  it('自分宛ての未処理招待（fromProfile込み）を返す——オフライン中に届いていたものも含めて拾える', async () => {
    const db = createFakeD1Database()
    db._seedPublicProfile('host1', 'ホスト太郎')
    const repo = createD1PrivateRoomRepository(db as never)
    await repo.createRoomInvite('ABCDEF', 'host1', 'friend1', 1000)
    const env = { CHALLENGE_DB: db as never }
    const res = await worker.fetch(new Request('https://example.com/api/rooms/private/invites/incoming?playerId=friend1'), env)
    const body = (await res.json()) as { ok: boolean; value: { roomCode: string; fromProfile: { nickname: string }; createdAt: number }[] }
    expect(body.ok).toBe(true)
    expect(body.value).toHaveLength(1)
    expect(body.value[0].roomCode).toBe('ABCDEF')
    expect(body.value[0].fromProfile.nickname).toBe('ホスト太郎')
  })

  it('playerId未指定は400', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const res = await worker.fetch(new Request('https://example.com/api/rooms/private/invites/incoming'), env)
    expect(res.status).toBe(400)
  })

  it('招待の無いplayerIdは空配列', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const res = await worker.fetch(new Request('https://example.com/api/rooms/private/invites/incoming?playerId=nobody'), env)
    expect(await res.json()).toEqual({ ok: true, value: [] })
  })
})

/**
 * 次フェーズ（ゲーム機能クローズラウンド、item 82）: /s/:id（X結果シェアURL）のルーティング
 * テスト。クローラーUAにはOGPカードを、それ以外（実際のユーザー）にはenv.ASSETS.fetch経由の
 * 通常のSPAをそのまま返す——resolveShareLandingDestination()・ResultShareLandingScreen.tsx
 * 自体は一切変更していないことも、ASSETSへフォールスルーする経路で間接的に裏付ける。
 */
function fakeAssetsFetcher() {
  const calls: Request[] = []
  return {
    calls,
    fetch: async (request: Request) => {
      calls.push(request)
      return new Response('<!doctype html><html><body>SPA</body></html>', { status: 200, headers: { 'content-type': 'text/html' } })
    },
  }
}

describe('worker fetch handler: GET /s/:id（item 82: OGP/X Card）', () => {
  it('Xクローラー（Twitterbot UA）には、実際の数値入りOGPカードHTMLを返す（ASSETSへは渡さない）', async () => {
    const resultId = encodeResultSharePayload(buildRushSharePayload(428, 'nonce-route-1'))
    const assets = fakeAssetsFetcher()
    const res = await worker.fetch(
      new Request(`https://example.workers.dev/s/${resultId}`, { headers: { 'User-Agent': 'Twitterbot/1.0' } }),
      { ASSETS: assets as never } as never,
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/html')
    const html = await res.text()
    expect(html).toContain('og:title')
    expect(html).toContain('428')
    expect(assets.calls).toHaveLength(0)
  })

  it('通常のブラウザUAには、env.ASSETS.fetch経由でいつも通りのSPAをそのまま返す', async () => {
    const resultId = encodeResultSharePayload(buildRushSharePayload(428, 'nonce-route-2'))
    const assets = fakeAssetsFetcher()
    const res = await worker.fetch(
      new Request(`https://example.workers.dev/s/${resultId}`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' },
      }),
      { ASSETS: assets as never } as never,
    )
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toBe('<!doctype html><html><body>SPA</body></html>')
    expect(assets.calls).toHaveLength(1)
  })

  it('クローラーUAでも、resultIdが壊れている場合はASSETSへフォールスルーする（架空の結果をでっち上げない）', async () => {
    const assets = fakeAssetsFetcher()
    const res = await worker.fetch(
      new Request('https://example.workers.dev/s/not-a-valid-payload', { headers: { 'User-Agent': 'Twitterbot/1.0' } }),
      { ASSETS: assets as never } as never,
    )
    expect(assets.calls).toHaveLength(1)
    const html = await res.text()
    expect(html).not.toContain('og:title')
  })

  it('[多言語対応OGP追加ラウンド] resultIdにlocale付きpayloadを渡すと、その言語のOGPカードを返す', async () => {
    const resultId = encodeResultSharePayload(buildRushSharePayload(428, 'nonce-route-locale-1', 'en'))
    const assets = fakeAssetsFetcher()
    const res = await worker.fetch(
      new Request(`https://example.workers.dev/s/${resultId}`, { headers: { 'User-Agent': 'Twitterbot/1.0' } }),
      { ASSETS: assets as never } as never,
    )
    const html = await res.text()
    expect(html).toContain('428')
    expect(html).toContain('DOPA GAME')
    expect(html).not.toContain('ドパガキゲーム')
    expect(html).toContain('lang="en"')
  })

  it('ASSETSバインディングが無い環境では、404 JSONへ安全にフォールバックする', async () => {
    const resultId = encodeResultSharePayload(buildRushSharePayload(428, 'nonce-route-3'))
    const res = await worker.fetch(new Request(`https://example.workers.dev/s/${resultId}`), {} as never)
    expect(res.status).toBe(404)
  })
})

/**
 * 次フェーズ（item 90-91）: /s/:resultId/image.png——動的og:image本体（PNG）のルーティング
 * テスト。index.test.ts冒頭のvi.mock('workers-og', ...)により、実際のラスタライズ処理は
 * フェイクに置き換わっている（HTML文字列の内容そのものはogImageHtml.test.tsで検証済み）。
 * ここでは「正しいパスへ正しくルーティングされ、image/png相当のResponseが返る」ことだけを確認する。
 */
describe('worker fetch handler: GET /s/:id/image.png（item 90-91: 動的og:image）', () => {
  it('正しいresultId（RUSH）なら200でPNG Responseを返す（UAに関わらず）', async () => {
    const resultId = encodeResultSharePayload(buildRushSharePayload(49, 'nonce-image-1'))
    const res = await worker.fetch(new Request(`https://example.workers.dev/s/${resultId}/image.png`), {} as never)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('image/png')
  })

  it('正しいresultId（ENDLESS）でも200でPNG Responseを返す', async () => {
    const resultId = encodeResultSharePayload(buildEndlessSharePayload('beginner', 16, 'nonce-image-2'))
    const res = await worker.fetch(new Request(`https://example.workers.dev/s/${resultId}/image.png`), {} as never)
    expect(res.status).toBe(200)
  })

  it('壊れた/改ざんされたresultIdには404を返す（架空の画像を作らない）', async () => {
    const res = await worker.fetch(new Request('https://example.workers.dev/s/not-a-valid-payload/image.png'), {} as never)
    expect(res.status).toBe(404)
  })
})

/**
 * 次フェーズ（item 92）: /challenge/:id・/challenge/:id/image.png——「挑戦状」OGPのルーティング
 * テスト。既存のChallenge作成/参加API自体のテストは変更しない——ここで作ったChallengeを
 * そのままOGPルートで読めることだけを確認する。
 */
describe('worker fetch handler: GET /challenge/:id（item 92: 挑戦状のOGP/X Card）', () => {
  it('Xクローラーには「挑戦状」フレーミングのOGPカードHTMLを返す（ASSETSへは渡さない）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)
    const assets = fakeAssetsFetcher()
    const res = await worker.fetch(
      new Request(`https://example.com/challenge/${challenge.id}`, { headers: { 'User-Agent': 'Twitterbot/1.0' } }),
      { ...env, ASSETS: assets as never } as never,
    )
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('挑戦状')
    expect(html).toContain(String(challenge.creatorScore))
    expect(assets.calls).toHaveLength(0)
  })

  it('通常のブラウザUAには、env.ASSETS.fetch経由でいつも通りのChallenge受信SPAをそのまま返す', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)
    const assets = fakeAssetsFetcher()
    const res = await worker.fetch(
      new Request(`https://example.com/challenge/${challenge.id}`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' },
      }),
      { ...env, ASSETS: assets as never } as never,
    )
    expect(res.status).toBe(200)
    expect(assets.calls).toHaveLength(1)
  })

  it('存在しないChallenge idの場合、クローラーUAでもASSETSへフォールスルーする（架空のChallengeを作らない）', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const assets = fakeAssetsFetcher()
    const res = await worker.fetch(
      new Request('https://example.com/challenge/does-not-exist', { headers: { 'User-Agent': 'Twitterbot/1.0' } }),
      { ...env, ASSETS: assets as never } as never,
    )
    expect(assets.calls).toHaveLength(1)
    const html = await res.text()
    expect(html).not.toContain('挑戦状')
  })

  it('[多言語対応OGP追加ラウンド] creatorLocaleが設定されたChallengeは、その言語のOGPカードを返す', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env, { creatorLocale: 'en' })
    const assets = fakeAssetsFetcher()
    const res = await worker.fetch(
      new Request(`https://example.com/challenge/${challenge.id}`, { headers: { 'User-Agent': 'Twitterbot/1.0' } }),
      { ...env, ASSETS: assets as never } as never,
    )
    const html = await res.text()
    expect(html).toContain('CHALLENGE')
    expect(html).toContain('DOPA GAME')
    expect(html).not.toContain('挑戦状')
    expect(html).toContain('lang="en"')
  })

  it('[多言語対応OGP追加ラウンド] creatorLocale未設定（このmigration以前相当）のChallengeは従来通り日本語のOGPカードを返す', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)
    const assets = fakeAssetsFetcher()
    const res = await worker.fetch(
      new Request(`https://example.com/challenge/${challenge.id}`, { headers: { 'User-Agent': 'Twitterbot/1.0' } }),
      { ...env, ASSETS: assets as never } as never,
    )
    const html = await res.text()
    expect(html).toContain('挑戦状')
    expect(html).toContain('lang="ja"')
  })

  it('GET /challenge/:id/image.pngは200でPNG Responseを返す', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const challenge = await createSampleChallenge(env)
    const res = await worker.fetch(new Request(`https://example.com/challenge/${challenge.id}/image.png`), env)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('image/png')
  })

  it('存在しないChallenge idのimage.pngには404を返す', async () => {
    const db = createFakeD1Database()
    const env = { CHALLENGE_DB: db as never }
    const res = await worker.fetch(new Request('https://example.com/challenge/does-not-exist/image.png'), env)
    expect(res.status).toBe(404)
  })
})

describe('worker fetch handler: POST /api/device/register・POST /api/auth/device-token（iOS化・認証基盤ラウンド、[Phase9] item1でサーバー発行IDへ変更）', () => {
  it('AUTH_SECRETが未設定の間は503 not_configuredを返す（既存のロールアウト前の動作に影響を与えない）', async () => {
    const db = createFakeD1Database()
    const res = await worker.fetch(new Request('https://example.com/api/device/register', { method: 'POST' }), { CHALLENGE_DB: db as never, AUTH_SECRET: undefined } as never)
    expect(res.status).toBe(503)
  })

  /**
   * [Phase9] 独立レビューで発見された問題への対応(item 1): 以前はクライアントが
   * リクエストボディで自己申告したplayerIdをそのまま登録していた——これは
   * 「誰が先に登録を取るか」の競争（横取り）を一切防げなかった。サーバーが
   * playerId自体を生成するようになったことで、リクエストボディはもう無視される
   * （bodyを一切送らなくても200になることも、ここで確認する）。
   */
  it('初回登録(bodyは不要/無視される)→サーバーが生成したplayerId+トークン発行→Authorizationヘッダでの認証まで一連の流れが成立する', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' } as never

    const registerRes = await worker.fetch(new Request('https://example.com/api/device/register', { method: 'POST' }), env)
    expect(registerRes.status).toBe(200)
    const registerBody = (await registerRes.json()) as { ok: boolean; playerId: string; deviceSecret: string }
    expect(registerBody.ok).toBe(true)
    expect(typeof registerBody.playerId).toBe('string')
    expect(registerBody.playerId.length).toBeGreaterThan(0)

    const tokenRes = await worker.fetch(
      new Request('https://example.com/api/auth/device-token', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: registerBody.playerId, deviceSecret: registerBody.deviceSecret }),
      }),
      env,
    )
    expect(tokenRes.status).toBe(200)
    const tokenBody = (await tokenRes.json()) as { ok: boolean; token: string }
    expect(tokenBody.ok).toBe(true)
    expect(typeof tokenBody.token).toBe('string')
  })

  it('クライアントがbodyにplayerIdを送っても無視され、サーバーが別のplayerIdを生成する（横取り経路が無いことの直接確認）', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' } as never
    const res = await worker.fetch(
      new Request('https://example.com/api/device/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: 'victim-pid' }),
      }),
      env,
    )
    const body = (await res.json()) as { ok: boolean; playerId: string }
    expect(body.playerId).not.toBe('victim-pid')
  })

  it('同じクライアントが2回登録すると、毎回別々の新しいplayerIdが発行される(1回目を"取り戻す"手段は無い——サーバー発行IDの設計上、再登録は常に新規デバイスとして扱われる)', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' } as never
    const first = await worker.fetch(new Request('https://example.com/api/device/register', { method: 'POST' }), env)
    const second = await worker.fetch(new Request('https://example.com/api/device/register', { method: 'POST' }), env)
    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
    const firstBody = (await first.json()) as { playerId: string }
    const secondBody = (await second.json()) as { playerId: string }
    expect(firstBody.playerId).not.toBe(secondBody.playerId)
  })

  it('誤ったdeviceSecretでのトークン発行は401になる', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' } as never
    const registerRes = await worker.fetch(new Request('https://example.com/api/device/register', { method: 'POST' }), env)
    const { playerId } = (await registerRes.json()) as { playerId: string }
    const res = await worker.fetch(
      new Request('https://example.com/api/auth/device-token', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId, deviceSecret: 'wrong-secret' }),
      }),
      env,
    )
    expect(res.status).toBe(401)
  })
})

function toBase64UrlForSignIn(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function generateTestRsaKeyPairForSignIn() {
  const { privateKey, publicKey } = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )
  const jwk = (await crypto.subtle.exportKey('jwk', publicKey)) as { kty: string; n: string; e: string }
  return { privateKey, jwk }
}

async function signTestRs256IdToken(privateKey: CryptoKey, kid: string, payload: Record<string, unknown>): Promise<string> {
  const headerB64 = toBase64UrlForSignIn(new TextEncoder().encode(JSON.stringify({ alg: 'RS256', kid, typ: 'JWT' })))
  const payloadB64 = toBase64UrlForSignIn(new TextEncoder().encode(JSON.stringify(payload)))
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, new TextEncoder().encode(`${headerB64}.${payloadB64}`))
  return `${headerB64}.${payloadB64}.${toBase64UrlForSignIn(new Uint8Array(signature))}`
}

function stubSignInJwksServer(kid: string, jwk: { kty: string; n: string; e: string }): void {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ keys: [{ kid, kty: jwk.kty, n: jwk.n, e: jwk.e }] }), { status: 200 })))
}

describe('worker fetch handler: POST /api/auth/nonce・POST /api/auth/google・POST /api/auth/apple・POST /api/auth/link（[Phase8] メールOTPをGoogle/Appleサインインに置き換え）', () => {
  it('認証無しでPOST /api/auth/nonceは401', async () => {
    const db = createAuthFakeD1Database()
    const res = await worker.fetch(new Request('https://example.com/api/auth/nonce', { method: 'POST' }), { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' } as never)
    expect(res.status).toBe(401)
  })

  it('GOOGLE_CLIENT_IDS未設定の間はPOST /api/auth/googleが503(例外にならない)', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await registerAndGetDeviceToken(env, 'pid-1')
    const res = await worker.fetch(
      new Request('https://example.com/api/auth/google', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ idToken: 'anything' }),
      }),
      env as never,
    )
    expect(res.status).toBe(503)
  })

  it('正しいnonce+正しく署名されたGoogle IDトークンで、アカウント作成・デバイス連携・新トークン発行まで一連の流れが成立する', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret', GOOGLE_CLIENT_IDS: 'web-client-id' }
    const token = await registerAndGetDeviceToken(env as never, 'pid-1')

    const nonceRes = await worker.fetch(new Request('https://example.com/api/auth/nonce', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }), env as never)
    const { nonce } = (await nonceRes.json()) as { nonce: string }

    const { privateKey, jwk } = await generateTestRsaKeyPairForSignIn()
    stubSignInJwksServer('kid-1', jwk)
    const now = Date.now()
    const idToken = await signTestRs256IdToken(privateKey, 'kid-1', {
      iss: 'https://accounts.google.com',
      aud: 'web-client-id',
      sub: 'google-sub-1',
      email: 'user@example.com',
      nonce,
      exp: Math.floor(now / 1000) + 3600,
    })

    const signInRes = await worker.fetch(
      new Request('https://example.com/api/auth/google', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ idToken }),
      }),
      env as never,
    )
    vi.unstubAllGlobals()
    expect(signInRes.status).toBe(200)
    const body = (await signInRes.json()) as { ok: boolean; accountId: string; token: string }
    expect(body.ok).toBe(true)
    expect(typeof body.accountId).toBe('string')
    expect(typeof body.token).toBe('string')
  })

  it('nonceが一致しない(リプレイ)IDトークンは401で拒否される', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret', GOOGLE_CLIENT_IDS: 'web-client-id' }
    const token = await registerAndGetDeviceToken(env as never, 'pid-1')
    await worker.fetch(new Request('https://example.com/api/auth/nonce', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }), env as never)

    const { privateKey, jwk } = await generateTestRsaKeyPairForSignIn()
    stubSignInJwksServer('kid-1', jwk)
    const now = Date.now()
    const idToken = await signTestRs256IdToken(privateKey, 'kid-1', {
      iss: 'https://accounts.google.com',
      aud: 'web-client-id',
      sub: 'google-sub-1',
      nonce: 'completely-different-nonce',
      exp: Math.floor(now / 1000) + 3600,
    })

    const signInRes = await worker.fetch(
      new Request('https://example.com/api/auth/google', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ idToken }),
      }),
      env as never,
    )
    vi.unstubAllGlobals()
    expect(signInRes.status).toBe(401)
  })

  it('他人のplayerIdを名乗ってサインインしようとはできない（Authorizationのplayeridが常に優先される）', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret', GOOGLE_CLIENT_IDS: 'web-client-id' }
    const attackerToken = await registerAndGetDeviceToken(env as never, 'attacker-pid')
    const nonceRes = await worker.fetch(new Request('https://example.com/api/auth/nonce', { method: 'POST', headers: { Authorization: `Bearer ${attackerToken}` } }), env as never)
    const { nonce } = (await nonceRes.json()) as { nonce: string }

    const { privateKey, jwk } = await generateTestRsaKeyPairForSignIn()
    stubSignInJwksServer('kid-1', jwk)
    const now = Date.now()
    const idToken = await signTestRs256IdToken(privateKey, 'kid-1', {
      iss: 'https://accounts.google.com',
      aud: 'web-client-id',
      sub: 'google-sub-victim',
      nonce,
      exp: Math.floor(now / 1000) + 3600,
    })

    await worker.fetch(
      new Request('https://example.com/api/auth/google', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${attackerToken}` },
        // bodyにvictim-pidを混ぜて送っても、実際にリンクされるのは常にAuthorizationトークンの
        // playerId（attacker-pid）——このテストは「bodyのplayerIdは一切使われない」ことの確認。
        body: JSON.stringify({ idToken, playerId: 'victim-pid' }),
      }),
      env as never,
    )
    vi.unstubAllGlobals()

    const { lookupLinkedAccountId } = await import('./auth')
    const victimLink = await lookupLinkedAccountId(db as never, 'victim-pid')
    expect(victimLink).toBeNull()
  })

  it('サインイン済みでなければPOST /api/auth/linkは403', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret', APPLE_AUDIENCES: 'com.yugonakai.dopagakigame' }
    const token = await registerAndGetDeviceToken(env as never, 'pid-1') // アカウント未連携のゲスト
    const res = await worker.fetch(
      new Request('https://example.com/api/auth/link', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ provider: 'apple', idToken: 'anything' }),
      }),
      env as never,
    )
    expect(res.status).toBe(403)
  })
})

/**
 * [Phase9] item 1の変更（/api/device/registerはもうクライアント指定のplayerIdを
 * 受け付けず、サーバーがcrypto.randomUUID()で生成する——registerDevice自体の挙動は
 * auth.test.tsで直接検証済み）により、このテストファイルの数十箇所がこれまで前提に
 * していた「好きな文字列をplayerIdとして登録できる」が成り立たなくなった。
 *
 * ここでは実際の/api/device/registerエンドポイントを経由せず、fake D1へ
 * 直接device_credentials行を用意してから、本物の/api/auth/device-tokenエンドポイント
 * （実際のissueDeviceToken・buildTokenForPlayer・署名ロジック）でトークンを発行する
 * ——このファイルの大半のテストが実際に検証したいのは「指定したplayerIdの有効な
 * トークンを持つ状態」であり、登録エンドポイント自体の挙動ではないため、これで
 * 等価かつ全ての既存呼び出し側（文字列リテラルのplayerIdをそのまま期待する）を
 * 変更せずに済む。
 */
async function registerAndGetDeviceToken(env: { CHALLENGE_DB: never; AUTH_SECRET: string }, playerId: string): Promise<string> {
  const { generateDeviceSecret, sha256Hex } = await import('./auth')
  const deviceSecret = generateDeviceSecret()
  const deviceSecretHash = await sha256Hex(deviceSecret)
  ;(env.CHALLENGE_DB as unknown as ReturnType<typeof createAuthFakeD1Database>)._seedDevice(playerId, deviceSecretHash)
  const tokenRes = await worker.fetch(
    new Request('https://example.com/api/auth/device-token', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerId, deviceSecret }),
    }),
    env,
  )
  const { token } = (await tokenRes.json()) as { token: string }
  return token
}

describe('worker fetch handler: /api/me/state・/api/me/heart/*・/api/dev/grant-pass（iOS化・認証基盤ラウンド、設計書§9,10）', () => {
  it('認証無しでは/api/me/stateは401', async () => {
    const db = createAuthFakeD1Database()
    const res = await worker.fetch(new Request('https://example.com/api/me/state'), { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' } as never)
    expect(res.status).toBe(401)
  })

  it('新規デバイスは所持PASS無し・Heart5個から始まる', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await registerAndGetDeviceToken(env, 'pid-1')
    const res = await worker.fetch(new Request('https://example.com/api/me/state', { headers: { Authorization: `Bearer ${token}` } }), env as never)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; pass: { owned: boolean }; heart: { count: number } }
    expect(body.pass.owned).toBe(false)
    expect(body.heart.count).toBe(5)
  })

  it('/api/dev/grant-passでPASSを付与できる(Previewのみ)。付与後は/api/me/heart/consumeが残高を変えない', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret', ENVIRONMENT: 'preview' }
    const token = await registerAndGetDeviceToken(env, 'pid-1')

    const grantRes = await worker.fetch(
      new Request('https://example.com/api/dev/grant-pass', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isLaunchCampaignPurchaser: false }),
      }),
      env as never,
    )
    expect(grantRes.status).toBe(200)

    const consumeRes = await worker.fetch(
      new Request('https://example.com/api/me/heart/consume', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }),
      env as never,
    )
    const consumeBody = (await consumeRes.json()) as { ok: boolean; bypassed: boolean; remaining: number }
    expect(consumeBody).toEqual({ ok: true, bypassed: true, remaining: 5 })
  })

  it('/api/dev/grant-passはENVIRONMENT!==previewの間は404（本番相当では到達不能）', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' } // ENVIRONMENT未設定
    const token = await registerAndGetDeviceToken(env, 'pid-1')
    const res = await worker.fetch(
      new Request('https://example.com/api/dev/grant-pass', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      }),
      env as never,
    )
    expect(res.status).toBe(404)
  })

  it('非所有者がHeart0個の状態で消費しようとすると409になる', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await registerAndGetDeviceToken(env, 'pid-1')
    db._seedDeviceHeart('pid-1', 0, Date.now())
    const res = await worker.fetch(
      new Request('https://example.com/api/me/heart/consume', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }),
      env as never,
    )
    expect(res.status).toBe(409)
  })

  it('/api/me/heart/grantはsourceがshare_rewardでなければ400', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await registerAndGetDeviceToken(env, 'pid-1')
    const res = await worker.fetch(
      new Request('https://example.com/api/me/heart/grant', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ source: 'something_else' }),
      }),
      env as never,
    )
    expect(res.status).toBe(400)
  })

  /**
   * 独立レビューで発見された問題への対応: 'rewarded_ad'はこのエンドポイントから撤去済み
   * （正規の経路はAdMob SSV: GET /api/ads/reward-session + GET /api/ads/ssv-callback）。
   * ここでsource: 'rewarded_ad'を送っても、無条件に+1していた以前の挙動ではなく400になる
   * ことを確認する。
   */
  it('/api/me/heart/grant(source: rewarded_ad)はもう受け付けない(400) ——正規の経路はAdMob SSV', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await registerAndGetDeviceToken(env, 'pid-1')
    db._seedDeviceHeart('pid-1', 5, Date.now())
    const res = await worker.fetch(
      new Request('https://example.com/api/me/heart/grant', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ source: 'rewarded_ad' }),
      }),
      env as never,
    )
    expect(res.status).toBe(400)
    expect(db._getDeviceHeart('pid-1')?.count).toBe(5)
  })

  it('/api/me/heart/grant(source: share_reward)はresultId必須で、+1する', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await registerAndGetDeviceToken(env, 'pid-1')
    db._seedDeviceHeart('pid-1', 5, Date.now())

    const missingResultId = await worker.fetch(
      new Request('https://example.com/api/me/heart/grant', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ source: 'share_reward' }),
      }),
      env as never,
    )
    expect(missingResultId.status).toBe(400)

    const res = await worker.fetch(
      new Request('https://example.com/api/me/heart/grant', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ source: 'share_reward', resultId: 'result-1' }),
      }),
      env as never,
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; remaining: number }
    expect(body.remaining).toBe(6)
  })

  it('/api/me/heart/grant(source: share_reward)は同じresultIdの2回目を付与しない(409)', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await registerAndGetDeviceToken(env, 'pid-1')
    db._seedDeviceHeart('pid-1', 5, Date.now())

    const request = () =>
      worker.fetch(
        new Request('https://example.com/api/me/heart/grant', {
          method: 'POST',
          headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ source: 'share_reward', resultId: 'same-result' }),
        }),
        env as never,
      )
    expect((await request()).status).toBe(200)
    const second = await request()
    expect(second.status).toBe(409)
    expect(db._getDeviceHeart('pid-1')?.count).toBe(6)
  })

  it('/api/me/heart/grant(source: share_reward)は1日2回の上限を超えると409(curl/devtoolsで無限に叩けない)', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await registerAndGetDeviceToken(env, 'pid-1')
    db._seedDeviceHeart('pid-1', 5, Date.now())

    const grant = (resultId: string) =>
      worker.fetch(
        new Request('https://example.com/api/me/heart/grant', {
          method: 'POST',
          headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ source: 'share_reward', resultId }),
        }),
        env as never,
      )
    expect((await grant('r1')).status).toBe(200)
    expect((await grant('r2')).status).toBe(200)
    const third = await grant('r3')
    expect(third.status).toBe(409)
    expect(db._getDeviceHeart('pid-1')?.count).toBe(7)
  })
})

describe('worker fetch handler: /api/iap/*（iOS化・認証基盤ラウンド、設計書§11）', () => {
  it('認証無しで/api/iap/app-account-tokenは401', async () => {
    const db = createAuthFakeD1Database()
    const res = await worker.fetch(new Request('https://example.com/api/iap/app-account-token'), { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' } as never)
    expect(res.status).toBe(401)
  })

  it('認証済みなら決定的なappAccountTokenを返す', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await registerAndGetDeviceToken(env, 'pid-1')
    const res = await worker.fetch(new Request('https://example.com/api/iap/app-account-token', { headers: { Authorization: `Bearer ${token}` } }), env as never)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; appAccountToken: string }
    expect(body.appAccountToken).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('APPLE_IAP_*未設定の間は/api/iap/verifyが503 not_configuredを返す', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await registerAndGetDeviceToken(env, 'pid-1')
    const res = await worker.fetch(
      new Request('https://example.com/api/iap/verify', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ transactionId: 'txn-1' }),
      }),
      env as never,
    )
    expect(res.status).toBe(503)
  })

  /**
   * [第2回post-QA統合ラウンド P0-2深掘り] 署名鍵の形式不正(APPLE_IAP_KEY_CONTENTの中身が
   * 有効なPKCS8 EC鍵ではない、CEOの登録ミス等を想定)でsignAppStoreServerJwt内部が
   * 例外を投げた場合、最上位まで伝播してCloudflareの汎用500(JSONボディ無し)になり、
   * クライアントからは「Apple側がまだ見つけられない(結果整合性待ち)」ケースと見分けが
   * つかなくなる問題への対応。handleVerifyIapPurchaseが明示的に捕捉し、専用のreason
   * コード'internal_error'を持つJSONを返すことを確認する。
   */
  it('APPLE_IAP_KEY_CONTENTが有効なPKCS8鍵でない場合、/api/iap/verifyは汎用500ではなくinternal_errorを返す', async () => {
    const db = createAuthFakeD1Database()
    const env = {
      CHALLENGE_DB: db as never,
      AUTH_SECRET: 'test-secret',
      APPLE_IAP_KEY_ID: 'KEYID123',
      APPLE_IAP_ISSUER_ID: 'issuer-123',
      APPLE_IAP_KEY_CONTENT: btoa('-----BEGIN PRIVATE KEY-----\nnotarealkeycontent\n-----END PRIVATE KEY-----'),
      APPLE_BUNDLE_ID: 'com.yugonakai.dopagakigame',
    }
    const token = await registerAndGetDeviceToken(env, 'pid-1')
    const res = await worker.fetch(
      new Request('https://example.com/api/iap/verify', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ transactionId: 'txn-1' }),
      }),
      env as never,
    )
    expect(res.status).toBe(500)
    const body = (await res.json()) as { ok: boolean; error: string }
    expect(body).toEqual({ ok: false, error: 'internal_error' })
  })

  it('/api/iap/notificationsはパース不能なペイロードでも常に200を返す(Appleの到達性確認通知を含む)', async () => {
    const db = createAuthFakeD1Database()
    const res = await worker.fetch(
      new Request('https://example.com/api/iap/notifications', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ signedPayload: 'not-a-real-jws' }),
      }),
      { CHALLENGE_DB: db as never } as never,
    )
    expect(res.status).toBe(200)
  })
})

describe('worker fetch handler: /api/ads/*（iOS化・認証基盤ラウンド、設計書§13）', () => {
  it('認証無しで/api/ads/reward-sessionは401', async () => {
    const db = createAuthFakeD1Database()
    const res = await worker.fetch(new Request('https://example.com/api/ads/reward-session'), { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' } as never)
    expect(res.status).toBe(401)
  })

  it('認証済みならsessionIdを発行する', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await registerAndGetDeviceToken(env, 'pid-1')
    const res = await worker.fetch(new Request('https://example.com/api/ads/reward-session', { headers: { Authorization: `Bearer ${token}` } }), env as never)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; sessionId: string }
    expect(typeof body.sessionId).toBe('string')
  })

  it('/api/ads/ssv-callbackは不正な署名でも常に200を返す(Googleのリトライを誘発しない)', async () => {
    const db = createAuthFakeD1Database()
    const res = await worker.fetch(new Request('https://example.com/api/ads/ssv-callback?signature=bad&key_id=1'), { CHALLENGE_DB: db as never } as never)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; reason?: string }
    expect(body.ok).toBe(false)
  })
})

describe('worker fetch handler: DELETE /api/device・DELETE /api/account（iOS化・認証基盤ラウンド、設計書§10、Apple 5.1.1(v)）', () => {
  it('認証無しでDELETE /api/deviceは401', async () => {
    const db = createAuthFakeD1Database()
    const res = await worker.fetch(new Request('https://example.com/api/device', { method: 'DELETE' }), { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' } as never)
    expect(res.status).toBe(401)
  })

  it('DELETE /api/device後、そのトークンでは何も認証できなくなる(行自体が消えるため即時失効)', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await registerAndGetDeviceToken(env, 'pid-1')

    const deleteRes = await worker.fetch(new Request('https://example.com/api/device', { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }), env as never)
    expect(deleteRes.status).toBe(200)

    const afterRes = await worker.fetch(new Request('https://example.com/api/me/state', { headers: { Authorization: `Bearer ${token}` } }), env as never)
    expect(afterRes.status).toBe(401)
  })

  it('アカウント未連携のゲストがDELETE /api/accountを呼ぶと400(DELETE /api/deviceを使うべき)', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }
    const token = await registerAndGetDeviceToken(env, 'pid-1')
    const res = await worker.fetch(new Request('https://example.com/api/account', { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }), env as never)
    expect(res.status).toBe(400)
  })

  it('アカウント連携済みでDELETE /api/accountを呼ぶと、そのアカウント自体が消え、紐づくトークンも失効する', async () => {
    const db = createAuthFakeD1Database()
    const env = { CHALLENGE_DB: db as never, AUTH_SECRET: 'test-secret' }

    const registerRes = await worker.fetch(new Request('https://example.com/api/device/register', { method: 'POST' }), env as never)
    const { playerId, deviceSecret } = (await registerRes.json()) as { playerId: string; deviceSecret: string }

    // [Phase8] メールOTPを撤去したため、ここではGoogle/Appleサインインの全フローを
    // 再現する必要は無く（それはPOST /api/auth/google等の専用テストで確認済み）、
    // fake D1のヘルパーで直接「既にアカウント連携済み」の状態を作ってから、
    // 同じdeviceSecretで改めてトークンを取得する（issueDeviceTokenは常に最新の
    // account連携状態を反映するため、これが実際のサインインフローと等価になる）。
    db._seedAccount('account-1', 'user@example.com')
    db._linkDeviceToAccount(playerId, 'account-1')
    const tokenRes = await worker.fetch(
      new Request('https://example.com/api/auth/device-token', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId, deviceSecret }),
      }),
      env as never,
    )
    const { token: linkedToken } = (await tokenRes.json()) as { token: string }

    const deleteRes = await worker.fetch(new Request('https://example.com/api/account', { method: 'DELETE', headers: { Authorization: `Bearer ${linkedToken}` } }), env as never)
    expect(deleteRes.status).toBe(200)

    const afterRes = await worker.fetch(new Request('https://example.com/api/me/state', { headers: { Authorization: `Bearer ${linkedToken}` } }), env as never)
    expect(afterRes.status).toBe(401)
  })
})

describe('worker fetch handler: CORS（iOS化・認証基盤ラウンド、設計書§5）', () => {
  it('許可されたOrigin（capacitor://localhost）からのOPTIONSプリフライトに204+CORSヘッダを返す', async () => {
    const res = await worker.fetch(
      new Request('https://example.com/api/friends', { method: 'OPTIONS', headers: { Origin: 'capacitor://localhost' } }),
      { CHALLENGE_DB: undefined } as never,
    )
    expect(res.status).toBe(204)
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('capacitor://localhost')
  })

  it('許可されていないOriginからのリクエストにはAccess-Control-Allow-Originを付けない', async () => {
    const db = createFakeD1Database()
    const res = await worker.fetch(
      new Request('https://example.com/api/challenges/does-not-exist', { headers: { Origin: 'https://evil.example.com' } }),
      { CHALLENGE_DB: db as never } as never,
    )
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull()
  })

  it('Origin無しの通常の同一オリジンリクエスト（既存のWeb版）は従来通り動作する', async () => {
    const db = createFakeD1Database()
    const challenge = await createSampleChallenge({ CHALLENGE_DB: db as never })
    expect(challenge.id).toBeTruthy()
  })
})
