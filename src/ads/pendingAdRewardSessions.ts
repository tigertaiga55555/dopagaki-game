/**
 * [最終ビルド準備ラウンド] リワード広告視聴後の約6秒ポーリング（adMobClient.ts
 * pollForConfirmedHeartGrant）でSSVの到着が確認できなかったsession_idを、端末内に
 * 一時保存する。CEO指示: 正当だが遅れて届いた報酬を、ユーザーに再度広告を見させることなく、
 * 後から安全に（重複なく）反映できるようにする——このファイルはその「後で尋ね直す対象」
 * を保持するだけの薄いストレージで、実際の問い合わせ（GET /api/ads/reward-session-status）
 * とローカルHeartへの反映はadMobClient.tsのreconcilePendingAdRewardSessions()が行う。
 *
 * SSVが実際に永久に届かない（Google側で本当に失敗した）ケースのために、一定期間を過ぎた
 * エントリは諦めて自動的に捨てる（EXPIRE_MS）——保持し続けても意味がなく、リストが
 * 無限に肥大化する方が実害が大きいため。
 */
const PENDING_SESSIONS_KEY = 'dopagaki:pendingAdRewardSessionsV1'
const EXPIRE_MS = 48 * 60 * 60 * 1000

interface PendingEntry {
  sessionId: string
  createdAt: number
}

function readAll(): PendingEntry[] {
  try {
    const raw = localStorage.getItem(PENDING_SESSIONS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (entry): entry is PendingEntry => typeof entry === 'object' && entry !== null && typeof (entry as PendingEntry).sessionId === 'string' && typeof (entry as PendingEntry).createdAt === 'number',
    )
  } catch {
    return []
  }
}

function writeAll(entries: PendingEntry[]): void {
  try {
    localStorage.setItem(PENDING_SESSIONS_KEY, JSON.stringify(entries))
  } catch {
    // 書き込みに失敗しても次回アクセス時に再試行されるだけで、致命的ではない。
  }
}

/** ポーリングで確認できなかったsession_idを、後から尋ね直す対象として保存する。 */
export function addPendingAdRewardSession(sessionId: string, now = Date.now()): void {
  const existing = readAll()
  if (existing.some((entry) => entry.sessionId === sessionId)) return
  writeAll([...existing, { sessionId, createdAt: now }])
}

/** 尋ね直した結果が出た（granted/not_foundで確定した）session_idを、保存対象から外す。 */
export function removePendingAdRewardSession(sessionId: string): void {
  writeAll(readAll().filter((entry) => entry.sessionId !== sessionId))
}

/** 期限切れ分をこの呼び出しの中で取り除いた上で、残っているsession_idの一覧を返す。 */
export function getPendingAdRewardSessionIds(now = Date.now()): string[] {
  const all = readAll()
  const alive = all.filter((entry) => now - entry.createdAt < EXPIRE_MS)
  if (alive.length !== all.length) writeAll(alive)
  return alive.map((entry) => entry.sessionId)
}
