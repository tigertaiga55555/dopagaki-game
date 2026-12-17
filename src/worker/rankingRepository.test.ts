import { describe, expect, it } from 'vitest'
import {
  deleteRankingDataForIdentity,
  getBattleTop,
  getRankingProfile,
  getSoloMyRank,
  getSoloTop,
  issueRunToken,
  mergeDeviceRankingIntoAccount,
  migrateLegacyBest,
  rankingIdentityKey,
  submitSoloRun,
} from './rankingRepository'
import { createAuthFakeD1Database } from './authTestFakeD1'
import { grantPass } from './entitlementsRepository'
import type { AuthContext } from './auth'

function deviceAuth(playerId: string): AuthContext {
  return { playerId, accountId: null }
}
function accountAuth(playerId: string, accountId: string): AuthContext {
  return { playerId, accountId }
}

const SNAPSHOT = { nickname: 'テストプレイヤー', avatarJson: '{"kind":"preset","iconId":"neon1"}', equippedTitleId: null, countryCode: null }

describe('issueRunToken', () => {
  it('ソロカテゴリならトークンを発行する', async () => {
    const db = createAuthFakeD1Database()
    const result = await issueRunToken(db as never, deviceAuth('pid-1'), 'maxDopaPercent', 1000)
    expect(result.ok).toBe(true)
  })

  it('未知のカテゴリ・世界対戦カテゴリでは発行しない', async () => {
    const db = createAuthFakeD1Database()
    expect((await issueRunToken(db as never, deviceAuth('pid-1'), 'worldBattleWins', 1000)).ok).toBe(false)
    expect((await issueRunToken(db as never, deviceAuth('pid-1'), 'nonsense', 1000)).ok).toBe(false)
  })

  it('[最終監査での修正] 1時間あたりの発行回数上限を超えると拒否される(未消費トークンの大量先行発行対策)', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-flood')
    const results: boolean[] = []
    for (let i = 0; i < 31; i++) {
      results.push((await issueRunToken(db as never, auth, 'maxDopaPercent', 1000 + i)).ok)
    }
    expect(results.slice(0, 30).every(Boolean)).toBe(true)
    expect(results[30]).toBe(false)
  })
})

describe('submitSoloRun', () => {
  it('正規のトークン・妥当な経過時間・妥当な値なら新規ベストとして受理する', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const issued = await issueRunToken(db as never, auth, 'maxDopaPercent', 1000)
    expect(issued.ok).toBe(true)
    if (!issued.ok) return

    const result = await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value: 120, ...SNAPSHOT }, 1000 + 10_000)
    expect(result).toEqual({ ok: true, isNewBest: true, value: 120 })
  })

  it('同じトークンを2回使うと2回目は拒否される(リプレイ対策)', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const issued = await issueRunToken(db as never, auth, 'maxDopaPercent', 1000)
    if (!issued.ok) throw new Error('unreachable')

    const first = await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value: 120, ...SNAPSHOT }, 1000 + 10_000)
    expect(first.ok).toBe(true)
    const second = await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value: 500, ...SNAPSHOT }, 1000 + 20_000)
    expect(second).toEqual({ ok: false, reason: 'token_already_consumed' })
  })

  it('存在しないトークン・別identity発行のトークン・別カテゴリのトークンは拒否される', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const other = deviceAuth('pid-other')
    const issuedForOther = await issueRunToken(db as never, other, 'maxDopaPercent', 1000)
    if (!issuedForOther.ok) throw new Error('unreachable')
    const issuedWrongCategory = await issueRunToken(db as never, auth, 'endlessBeginner', 1000)
    if (!issuedWrongCategory.ok) throw new Error('unreachable')

    expect(await submitSoloRun(db as never, auth, { token: 'does-not-exist', category: 'maxDopaPercent', value: 100, ...SNAPSHOT }, 20_000)).toEqual({
      ok: false,
      reason: 'invalid_token',
    })
    expect(
      await submitSoloRun(db as never, auth, { token: issuedForOther.token, category: 'maxDopaPercent', value: 100, ...SNAPSHOT }, 20_000),
    ).toEqual({ ok: false, reason: 'invalid_token' })
    expect(
      await submitSoloRun(db as never, auth, { token: issuedWrongCategory.token, category: 'maxDopaPercent', value: 100, ...SNAPSHOT }, 20_000),
    ).toEqual({ ok: false, reason: 'invalid_token' })
  })

  it('期限切れのトークンは拒否される', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const issued = await issueRunToken(db as never, auth, 'maxDopaPercent', 1000)
    if (!issued.ok) throw new Error('unreachable')
    const farFuture = issued.expiresAtMs + 1
    const result = await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value: 100, ...SNAPSHOT }, farFuture)
    expect(result).toEqual({ ok: false, reason: 'token_expired' })
  })

  it('発行から提出までが短すぎる場合(too_fast)は拒否される', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const issued = await issueRunToken(db as never, auth, 'maxDopaPercent', 1000)
    if (!issued.ok) throw new Error('unreachable')
    const result = await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value: 100, ...SNAPSHOT }, 1000 + 100)
    expect(result).toEqual({ ok: false, reason: 'too_fast' })
  })

  it('境界値(0未満・上限超・非整数)は拒否される', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    for (const value of [-1, 501, 100.5]) {
      const issued = await issueRunToken(db as never, auth, 'maxDopaPercent', 1000)
      if (!issued.ok) throw new Error('unreachable')
      const result = await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value, ...SNAPSHOT }, 1000 + 10_000)
      expect(result).toEqual({ ok: false, reason: 'invalid_value' })
    }
  })

  it('自己ベストを超えない提出はisNewBest:falseで、既存の最高値を保持する', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const first = await issueRunToken(db as never, auth, 'maxDopaPercent', 1000)
    if (!first.ok) throw new Error('unreachable')
    await submitSoloRun(db as never, auth, { token: first.token, category: 'maxDopaPercent', value: 200, ...SNAPSHOT }, 1000 + 10_000)

    const second = await issueRunToken(db as never, auth, 'maxDopaPercent', 50_000)
    if (!second.ok) throw new Error('unreachable')
    const result = await submitSoloRun(db as never, auth, { token: second.token, category: 'maxDopaPercent', value: 150, ...SNAPSHOT }, 50_000 + 10_000)
    expect(result).toEqual({ ok: true, isNewBest: false, value: 200 })
  })

  it('1時間あたりの提出回数上限を超えると拒否される(レート制限)', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    let nowMs = 1000
    const results: boolean[] = []
    for (let i = 0; i < 21; i++) {
      const issued = await issueRunToken(db as never, auth, 'endlessBeginner', nowMs)
      if (!issued.ok) throw new Error('unreachable')
      nowMs += 5_000
      const result = await submitSoloRun(db as never, auth, { token: issued.token, category: 'endlessBeginner', value: 0, ...SNAPSHOT }, nowMs)
      results.push(result.ok)
    }
    expect(results.slice(0, 20).every(Boolean)).toBe(true)
    expect(results[20]).toBe(false)
  })
})

describe('migrateLegacyBest', () => {
  it('未登録のカテゴリなら旧記録をそのまま自己ベストとして反映する', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const result = await migrateLegacyBest(db as never, auth, { category: 'maxDopaPercent', value: 116, ...SNAPSHOT }, 1000)
    expect(result).toEqual({ ok: true, applied: true, value: 116 })
    expect(await getSoloMyRank(db as never, auth, 'maxDopaPercent')).toEqual({ value: 116, rank: 1 })
  })

  it('同一identity×categoryへの2回目の移行申告は、より高い値でも拒否される(生涯1回ロック)', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const first = await migrateLegacyBest(db as never, auth, { category: 'maxDopaPercent', value: 100, ...SNAPSHOT }, 1000)
    expect(first).toEqual({ ok: true, applied: true, value: 100 })

    const second = await migrateLegacyBest(db as never, auth, { category: 'maxDopaPercent', value: 450, ...SNAPSHOT }, 2000)
    expect(second).toEqual({ ok: false, reason: 'already_migrated' })
    // ロックされているため、2回目のより高い申告値は一切反映されない。
    expect(await getSoloMyRank(db as never, auth, 'maxDopaPercent')).toEqual({ value: 100, rank: 1 })
  })

  it('既存のサーバー側自己ベストより低い旧記録を申告すると、ロックは成立するが自己ベストは下げない', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    const issued = await issueRunToken(db as never, auth, 'maxDopaPercent', 1000)
    if (!issued.ok) throw new Error('unreachable')
    await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value: 300, ...SNAPSHOT }, 1000 + 10_000)

    const result = await migrateLegacyBest(db as never, auth, { category: 'maxDopaPercent', value: 50, ...SNAPSHOT }, 50_000)
    expect(result).toEqual({ ok: true, applied: false, value: 300 })
    expect(await getSoloMyRank(db as never, auth, 'maxDopaPercent')).toEqual({ value: 300, rank: 1 })
  })

  it('同一identityでも別カテゴリは独立してロックされる(カテゴリ単位のロック)', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    await migrateLegacyBest(db as never, auth, { category: 'maxDopaPercent', value: 116, ...SNAPSHOT }, 1000)
    const result = await migrateLegacyBest(db as never, auth, { category: 'endlessBeginner', value: 78, ...SNAPSHOT }, 2000)
    expect(result).toEqual({ ok: true, applied: true, value: 78 })
  })

  it('境界値(VALUE_BOUNDS)を超える申告値は拒否され、ロックも消費されない', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    expect(await migrateLegacyBest(db as never, auth, { category: 'maxDopaPercent', value: 501, ...SNAPSHOT }, 1000)).toEqual({
      ok: false,
      reason: 'invalid_value',
    })
    // ロックが誤って消費されていないことを確認(妥当な値での再申告が成立する)。
    expect(await migrateLegacyBest(db as never, auth, { category: 'maxDopaPercent', value: 200, ...SNAPSHOT }, 2000)).toEqual({
      ok: true,
      applied: true,
      value: 200,
    })
  })

  it('世界対戦カテゴリはこの移行経路では受け付けない(既にplayer_battle_statsで既存の記録が反映済みのため)', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-1')
    expect(await migrateLegacyBest(db as never, auth, { category: 'worldBattleWins', value: 10, ...SNAPSHOT }, 1000)).toEqual({
      ok: false,
      reason: 'unknown_category',
    })
  })

  it('アカウント連携済みのidentityでは、account:キー単位でロック・自己ベスト更新が行われる', async () => {
    const db = createAuthFakeD1Database()
    const auth = accountAuth('pid-1', 'account-1')
    const result = await migrateLegacyBest(db as never, auth, { category: 'endlessAdvanced', value: 42, ...SNAPSHOT }, 1000)
    expect(result).toEqual({ ok: true, applied: true, value: 42 })
    expect(rankingIdentityKey(auth)).toBe('account:account-1')
    expect(await getSoloMyRank(db as never, auth, 'endlessAdvanced')).toEqual({ value: 42, rank: 1 })
  })
})

describe('getSoloTop / getSoloMyRank', () => {
  it('上位順に並び、同率は同じ順位を共有する(標準的な競技順位)', async () => {
    const db = createAuthFakeD1Database()
    const values: [string, number][] = [['pid-a', 100], ['pid-b', 100], ['pid-c', 80], ['pid-d', 50]]
    for (const [playerId, value] of values) {
      const auth = deviceAuth(playerId)
      const issued = await issueRunToken(db as never, auth, 'maxDopaPercent', 1000)
      if (!issued.ok) throw new Error('unreachable')
      await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value, ...SNAPSHOT }, 1000 + 10_000)
    }
    const top = await getSoloTop(db as never, 'maxDopaPercent', 100)
    expect(top.map((e) => [e.rank, e.value])).toEqual([
      [1, 100],
      [1, 100],
      [3, 80],
      [4, 50],
    ])
  })

  it('[ランキング×プロフィール連携ラウンド] DOPA PASS所有状態はサーバー側(getPassState)で検証した値がスナップショットされる(クライアント入力は存在しない)', async () => {
    const db = createAuthFakeD1Database()
    const passOwner = deviceAuth('pid-pass')
    const free = deviceAuth('pid-free')
    await grantPass(db as never, passOwner, 1000, 'qa_dev', false)

    for (const [auth, value] of [[passOwner, 300] as const, [free, 100] as const]) {
      const issued = await issueRunToken(db as never, auth, 'maxDopaPercent', 1000)
      if (!issued.ok) throw new Error('unreachable')
      await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value, ...SNAPSHOT }, 1000 + 10_000)
    }

    const top = await getSoloTop(db as never, 'maxDopaPercent', 100)
    expect(top.map((e) => e.hasDopaPass)).toEqual([true, false])
  })

  it('未プレイのidentityはvalue/rankともnull、プレイ済みは全体順位を返す', async () => {
    const db = createAuthFakeD1Database()
    const top = deviceAuth('pid-top')
    const mid = deviceAuth('pid-mid')
    for (const [auth, value] of [[top, 200] as const, [mid, 50] as const]) {
      const issued = await issueRunToken(db as never, auth, 'maxDopaPercent', 1000)
      if (!issued.ok) throw new Error('unreachable')
      await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value, ...SNAPSHOT }, 1000 + 10_000)
    }
    expect(await getSoloMyRank(db as never, deviceAuth('pid-unplayed'), 'maxDopaPercent')).toEqual({ value: null, rank: null })
    expect(await getSoloMyRank(db as never, top, 'maxDopaPercent')).toEqual({ value: 200, rank: 1 })
    expect(await getSoloMyRank(db as never, mid, 'maxDopaPercent')).toEqual({ value: 50, rank: 2 })
  })
})

describe('mergeDeviceRankingIntoAccount', () => {
  it('deviceの自己ベストがaccount側より高い場合はコピーし、device側の行は削除する(公開ランキング上の二重掲載防止)', async () => {
    const db = createAuthFakeD1Database()
    const device = deviceAuth('pid-1')
    const issued = await issueRunToken(db as never, device, 'maxDopaPercent', 1000)
    if (!issued.ok) throw new Error('unreachable')
    await submitSoloRun(db as never, device, { token: issued.token, category: 'maxDopaPercent', value: 300, ...SNAPSHOT }, 1000 + 10_000)

    await mergeDeviceRankingIntoAccount(db as never, 'pid-1', 'acct-1', 100_000)

    const account = accountAuth('pid-1', 'acct-1')
    expect(await getSoloMyRank(db as never, account, 'maxDopaPercent')).toEqual({ value: 300, rank: 1 })
    // [最終監査での修正] device側の記録はコピー後に削除される——連携後も残り続けると
    // 同一人物が「別人」として上位100件に二重掲載されてしまうため。
    expect(await getSoloMyRank(db as never, device, 'maxDopaPercent')).toEqual({ value: null, rank: null })
    const top = await getSoloTop(db as never, 'maxDopaPercent', 100)
    expect(top).toHaveLength(1)
    expect(top[0].identityKey).toBe('account:acct-1')
  })

  it('account側が既に高い値を持っていれば上書きしないが、device側の行はやはり削除する', async () => {
    const db = createAuthFakeD1Database()
    const device = deviceAuth('pid-2')
    const account = accountAuth('pid-2', 'acct-2')

    const deviceToken = await issueRunToken(db as never, device, 'maxDopaPercent', 1000)
    if (!deviceToken.ok) throw new Error('unreachable')
    await submitSoloRun(db as never, device, { token: deviceToken.token, category: 'maxDopaPercent', value: 50, ...SNAPSHOT }, 1000 + 10_000)

    const accountToken = await issueRunToken(db as never, account, 'maxDopaPercent', 1000)
    if (!accountToken.ok) throw new Error('unreachable')
    await submitSoloRun(db as never, account, { token: accountToken.token, category: 'maxDopaPercent', value: 400, ...SNAPSHOT }, 1000 + 10_000)

    await mergeDeviceRankingIntoAccount(db as never, 'pid-2', 'acct-2', 100_000)
    expect(await getSoloMyRank(db as never, account, 'maxDopaPercent')).toEqual({ value: 400, rank: 1 })
    expect(await getSoloMyRank(db as never, device, 'maxDopaPercent')).toEqual({ value: null, rank: null })
  })

  it('[ランキング×プロフィール連携ラウンド] device側のDOPA PASSスナップショットはaccount側へそのまま引き継がれる', async () => {
    const db = createAuthFakeD1Database()
    const device = deviceAuth('pid-pass-merge')
    await grantPass(db as never, device, 1000, 'qa_dev', false)
    const issued = await issueRunToken(db as never, device, 'maxDopaPercent', 1000)
    if (!issued.ok) throw new Error('unreachable')
    await submitSoloRun(db as never, device, { token: issued.token, category: 'maxDopaPercent', value: 300, ...SNAPSHOT }, 1000 + 10_000)

    await mergeDeviceRankingIntoAccount(db as never, 'pid-pass-merge', 'acct-pass-merge', 100_000)

    const top = await getSoloTop(db as never, 'maxDopaPercent', 100)
    expect(top).toHaveLength(1)
    expect(top[0].hasDopaPass).toBe(true)
  })

  it('device側に記録が無い場合は何もしない(余計なクエリを発行しない)', async () => {
    const db = createAuthFakeD1Database()
    await expect(mergeDeviceRankingIntoAccount(db as never, 'pid-none', 'acct-none', 100_000)).resolves.toBeUndefined()
  })
})

describe('deleteRankingDataForIdentity', () => {
  it('指定identityのランキング登録を削除する', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-del')
    const issued = await issueRunToken(db as never, auth, 'maxDopaPercent', 1000)
    if (!issued.ok) throw new Error('unreachable')
    await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value: 100, ...SNAPSHOT }, 1000 + 10_000)
    expect(await getSoloMyRank(db as never, auth, 'maxDopaPercent')).toEqual({ value: 100, rank: 1 })

    await deleteRankingDataForIdentity(db as never, rankingIdentityKey(auth))
    expect(await getSoloMyRank(db as never, auth, 'maxDopaPercent')).toEqual({ value: null, rank: null })
  })
})

describe('[順位表示統一ラウンド] getSoloTop TOP100 tie-boundary', () => {
  it('同率100位は全員ランクインし、101位以下は除外される', async () => {
    const db = createAuthFakeD1Database()
    let nowMs = 1000
    // 99人が1位〜99位(全員異なる値)
    for (let i = 0; i < 99; i++) {
      const value = 199 - i
      const auth = deviceAuth(`pid-top-${i}`)
      const issued = await issueRunToken(db as never, auth, 'maxDopaPercent', nowMs)
      if (!issued.ok) throw new Error('unreachable')
      await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value, ...SNAPSHOT }, nowMs + 10_000)
      nowMs += 20_000
    }
    // 3人が同率100位(value=100)——全員ランクインする対象
    for (let i = 0; i < 3; i++) {
      const auth = deviceAuth(`pid-tie-${i}`)
      const issued = await issueRunToken(db as never, auth, 'maxDopaPercent', nowMs)
      if (!issued.ok) throw new Error('unreachable')
      await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value: 100, ...SNAPSHOT }, nowMs + 10_000)
      nowMs += 20_000
    }
    // 1人が101位相当(value=99)——ランク外として除外される対象
    const belowAuth = deviceAuth('pid-below')
    const belowIssued = await issueRunToken(db as never, belowAuth, 'maxDopaPercent', nowMs)
    if (!belowIssued.ok) throw new Error('unreachable')
    await submitSoloRun(db as never, belowAuth, { token: belowIssued.token, category: 'maxDopaPercent', value: 99, ...SNAPSHOT }, nowMs + 10_000)

    const top = await getSoloTop(db as never, 'maxDopaPercent', 100)
    expect(top).toHaveLength(102) // 99 + 同率3人
    expect(top.every((e) => e.rank <= 100)).toBe(true)
    expect(top.some((e) => e.identityKey === rankingIdentityKey(belowAuth))).toBe(false)
    const tiedEntries = top.filter((e) => e.value === 100)
    expect(tiedEntries).toHaveLength(3)
    expect(tiedEntries.every((e) => e.rank === 100)).toBe(true)
  })

  it('総件数がlimit以下の場合はfloorValue計算を経由せず全件そのまま返す', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-few')
    const issued = await issueRunToken(db as never, auth, 'maxDopaPercent', 1000)
    if (!issued.ok) throw new Error('unreachable')
    await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value: 50, ...SNAPSHOT }, 11_000)
    const top = await getSoloTop(db as never, 'maxDopaPercent', 100)
    expect(top).toHaveLength(1)
    expect(top[0].rank).toBe(1)
  })
})

describe('getBattleTop', () => {
  it('player_battle_statsの値を降順で返し、上位ほど小さい順位になる', async () => {
    const db = createAuthFakeD1Database()
    db._seedBattleStats('pid-a', 10, 3, 100)
    db._seedBattleStats('pid-b', 20, 7, 200)
    db._seedBattleStats('pid-c', 0, 0, 300) // 勝利数0の行はWHERE句により対象外

    const top = await getBattleTop(db as never, 'worldBattleWins', 100)
    expect(top.map((e) => [e.identityKey, e.rank, e.value])).toEqual([
      ['device:pid-b', 1, 20],
      ['device:pid-a', 2, 10],
    ])
  })

  it('[不正対策] player_public_profilesの自己申告has_dopa_passは無視し、サーバー側のentitlementsだけでゴールド枠を判定する(スプーフィング対策)', async () => {
    const db = createAuthFakeD1Database()
    // pid-freeはDOPA PASSを持たないのに、player_public_profiles相当のスナップショットで
    // 自己申告すること自体はこのフェイクでは表現しないが、実際のSQLがその列を一切参照しない
    // ことを確認する目的で、entitlementsだけを基準に判定されることを検証する。
    db._seedBattleStats('pid-pass', 5, 1, 100)
    db._seedBattleStats('pid-free', 5, 1, 200)
    await grantPass(db as never, deviceAuth('pid-pass'), 1000, 'qa_dev', false)

    const top = await getBattleTop(db as never, 'worldBattleWins', 100)
    const byId = new Map(top.map((e) => [e.identityKey, e]))
    expect(byId.get('device:pid-pass')?.hasDopaPass).toBe(true)
    expect(byId.get('device:pid-free')?.hasDopaPass).toBe(false)
  })

  it('アカウント連携済みのplayer_idはaccount側のDOPA_PASSで判定する', async () => {
    const db = createAuthFakeD1Database()
    db._seedBattleStats('pid-linked', 5, 1, 100)
    db._linkDeviceToAccount('pid-linked', 'acct-linked')
    await grantPass(db as never, accountAuth('pid-linked', 'acct-linked'), 1000, 'qa_dev', false)

    const top = await getBattleTop(db as never, 'worldBattleWins', 100)
    expect(top[0].hasDopaPass).toBe(true)
  })

  it('[順位表示統一ラウンド] 同率100位は全員ランクインし、101位以下は除外される', async () => {
    const db = createAuthFakeD1Database()
    for (let i = 0; i < 99; i++) {
      db._seedBattleStats(`pid-top-${i}`, 199 - i, 1, i)
    }
    for (let i = 0; i < 3; i++) {
      db._seedBattleStats(`pid-tie-${i}`, 100, 1, 1000 + i)
    }
    db._seedBattleStats('pid-below', 99, 1, 2000)

    const top = await getBattleTop(db as never, 'worldBattleWins', 100)
    expect(top).toHaveLength(102)
    expect(top.every((e) => e.rank <= 100)).toBe(true)
    expect(top.some((e) => e.identityKey === 'device:pid-below')).toBe(false)
    const tiedEntries = top.filter((e) => e.value === 100)
    expect(tiedEntries).toHaveLength(3)
    expect(tiedEntries.every((e) => e.rank === 100)).toBe(true)
  })

  it('[順位表示統一ラウンド] 総件数がlimit以下の場合はfloorValue計算を経由せず全件そのまま返す', async () => {
    const db = createAuthFakeD1Database()
    db._seedBattleStats('pid-only', 5, 2, 100)
    const top = await getBattleTop(db as never, 'worldBattleWins', 100)
    expect(top).toHaveLength(1)
    expect(top[0].rank).toBe(1)
  })

  it('[多言語化追加対応ラウンド] player_public_profilesの行が無い(プロフィール未作成)場合、nicknameは日本語固定文字列ではなくnullを返す(表示文字列化はクライアント側のlocale別フォールバックに委ねる)', async () => {
    const db = createAuthFakeD1Database()
    db._seedBattleStats('pid-no-profile', 5, 1, 100)
    const top = await getBattleTop(db as never, 'worldBattleWins', 100)
    expect(top[0].nickname).toBeNull()
  })
})

describe('getRankingProfile', () => {
  it('ソロカテゴリはidentityKeyそのまま、世界対戦カテゴリはdeviceそのままの単独端末として集計する', async () => {
    const db = createAuthFakeD1Database()
    const auth = deviceAuth('pid-profile')
    const issued = await issueRunToken(db as never, auth, 'maxDopaPercent', 1000)
    if (!issued.ok) throw new Error('unreachable')
    await submitSoloRun(db as never, auth, { token: issued.token, category: 'maxDopaPercent', value: 250, ...SNAPSHOT }, 1000 + 10_000)
    db._seedBattleStats('pid-profile', 7, 3, 500)
    db._seedPublicProfileSnapshot('pid-profile', 'テストプレイヤー', '{"kind":"preset","iconId":"neon1"}', 'title-x', 500)

    const profile = await getRankingProfile(db as never, 'device:pid-profile')
    expect(profile.nickname).toBe('テストプレイヤー')
    expect(profile.equippedTitleId).toBe('title-x')
    expect(profile.categories.maxDopaPercent).toEqual({ value: 250, rank: 1 })
    expect(profile.categories.worldBattleWins).toEqual({ value: 7, rank: 1 })
    expect(profile.categories.worldBattleMaxStreak).toEqual({ value: 3, rank: 1 })
  })

  it('[device/account不整合対応] account連携済みの場合、世界対戦カテゴリは連携済み全端末を合算/最大値集計する', async () => {
    const db = createAuthFakeD1Database()
    db._linkDeviceToAccount('pid-dev1', 'acct-multi')
    db._linkDeviceToAccount('pid-dev2', 'acct-multi')
    db._seedBattleStats('pid-dev1', 3, 5, 100)
    db._seedBattleStats('pid-dev2', 4, 9, 200)
    // 他端末のノイズ行(集計対象外)
    db._seedBattleStats('pid-other', 100, 100, 300)

    const profile = await getRankingProfile(db as never, 'account:acct-multi')
    // worldBattleWinsは合算(3+4=7)、worldBattleMaxStreakは最大値(max(5,9)=9)。
    expect(profile.categories.worldBattleWins.value).toBe(7)
    expect(profile.categories.worldBattleMaxStreak.value).toBe(9)
  })

  it('[device/account不整合対応] 称号・ニックネームは連携済み端末のうち最後に同期されたプロフィールを使う', async () => {
    const db = createAuthFakeD1Database()
    db._linkDeviceToAccount('pid-old', 'acct-title')
    db._linkDeviceToAccount('pid-new', 'acct-title')
    db._seedPublicProfileSnapshot('pid-old', '古い名前', '{}', 'old-title', 1000)
    db._seedPublicProfileSnapshot('pid-new', '新しい名前', '{}', 'new-title', 5000)

    const profile = await getRankingProfile(db as never, 'account:acct-title')
    expect(profile.nickname).toBe('新しい名前')
    expect(profile.equippedTitleId).toBe('new-title')
  })

  it('称号未設定(equipped_title_idがnull)の場合はnullをそのまま返す', async () => {
    const db = createAuthFakeD1Database()
    db._seedPublicProfileSnapshot('pid-no-title', 'ノータイトル', '{}', null, 100)
    const profile = await getRankingProfile(db as never, 'device:pid-no-title')
    expect(profile.equippedTitleId).toBeNull()
  })

  it('DOPA PASS所有状態はgetPassState()相当のサーバー権威判定を使う(自己申告ではない)', async () => {
    const db = createAuthFakeD1Database()
    await grantPass(db as never, deviceAuth('pid-has-pass'), 1000, 'qa_dev', false)
    expect((await getRankingProfile(db as never, 'device:pid-has-pass')).hasDopaPass).toBe(true)
    expect((await getRankingProfile(db as never, 'device:pid-no-pass')).hasDopaPass).toBe(false)
  })

  it('[称号3つ表示ラウンド] DOPA PASS所有者はsub_title_1/2をそのまま返す', async () => {
    const db = createAuthFakeD1Database()
    await grantPass(db as never, deviceAuth('pid-sub-pass'), 1000, 'qa_dev', false)
    db._seedPublicProfileSnapshot('pid-sub-pass', 'サブ持ち', '{}', 'main-title', 500, null, ['sub-a', 'sub-b'])
    const profile = await getRankingProfile(db as never, 'device:pid-sub-pass')
    expect(profile.subTitleIds).toEqual(['sub-a', 'sub-b'])
  })

  it('[称号3つ表示ラウンド] 無料ユーザーによるサブ称号偽装を防止——player_public_profiles側に値が残っていてもhasDopaPass=falseなら強制的に[null, null]を返す', async () => {
    const db = createAuthFakeD1Database()
    // PASSを付与していないplayerIdに、あたかも装着済みであるかのようなスナップショットを仕込む
    // (handleUpsertPublicProfileの検証をすり抜けた/PASSが後から失効した等のケースを模す)。
    db._seedPublicProfileSnapshot('pid-sub-free', 'サブなし', '{}', 'main-title', 500, null, ['sub-a', 'sub-b'])
    const profile = await getRankingProfile(db as never, 'device:pid-sub-free')
    expect(profile.hasDopaPass).toBe(false)
    expect(profile.subTitleIds).toEqual([null, null])
  })

  it('プレイ記録が一切無いidentityは全カテゴリでvalue/rankともnull、プロフィールもnullで返す', async () => {
    const db = createAuthFakeD1Database()
    const profile = await getRankingProfile(db as never, 'device:pid-nothing')
    expect(profile.nickname).toBeNull()
    expect(profile.avatarJson).toBeNull()
    expect(profile.equippedTitleId).toBeNull()
    for (const category of ['maxDopaPercent', 'endlessBeginner', 'endlessIntermediate', 'endlessAdvanced', 'worldBattleWins', 'worldBattleMaxStreak']) {
      expect(profile.categories[category]).toEqual({ value: null, rank: null })
    }
  })
})
