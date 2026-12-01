import { bumpDeviceTokenVersion, sha256Hex, timingSafeEqualHex } from './auth'
import { sendOtpEmail } from './emailAdapter'

/**
 * iOS化・認証基盤ラウンド（設計書§6）: メールOTPによるアカウント作成/ログイン。
 *
 * ブルートフォース・spam・再利用への対策（§6のChatGPTレビュー指摘を反映）:
 * - リクエストは同一メール宛てに60秒に1回まで（spam防止）。
 * - コードは平文を一切保存せず、SHA-256ハッシュのみをemail_otp_codesへ保存。
 * - 10分で失効（expires_at）。
 * - 誤り5回で以後の検証を拒否（locked）——新しいコードを再リクエストするまで解除されない。
 * - consumedフラグにより、一度成功した検証コードの再利用を防ぐ（1コード1回限り）。
 */
const OTP_TTL_MS = 10 * 60 * 1000
const OTP_REQUEST_COOLDOWN_MS = 60 * 1000
const OTP_MAX_ATTEMPTS = 5

function generateOtpCode(): string {
  const bytes = new Uint8Array(4)
  crypto.getRandomValues(bytes)
  const value = new DataView(bytes.buffer).getUint32(0) % 1_000_000
  return value.toString().padStart(6, '0')
}

function isValidEmail(value: string): boolean {
  // RFC完全準拠は目指さない（実際のメールアドレスの多様さを過不足なく判定するのは
  // 非現実的）。明らかに不正な入力（@が無い・空白を含む等）だけを弾く最小限のチェック。
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254
}

export type RequestOtpResult = { ok: true } | { ok: false; reason: 'invalid_email' | 'rate_limited' | 'send_failed' }

export async function requestOtp(
  db: D1Database,
  env: { RESEND_API_KEY?: string; RESEND_FROM_ADDRESS?: string },
  email: string,
  nowMs: number,
): Promise<RequestOtpResult> {
  if (!isValidEmail(email)) return { ok: false, reason: 'invalid_email' }

  const existing = await db.prepare(`SELECT requested_at FROM email_otp_codes WHERE email = ?`).bind(email).first<{ requested_at: number }>()
  if (existing && nowMs - existing.requested_at < OTP_REQUEST_COOLDOWN_MS) return { ok: false, reason: 'rate_limited' }

  const code = generateOtpCode()
  const codeHash = await sha256Hex(code)
  await db
    .prepare(
      `INSERT INTO email_otp_codes (email, code_hash, expires_at, attempts, requested_at, consumed)
       VALUES (?, ?, ?, 0, ?, 0)
       ON CONFLICT (email) DO UPDATE SET
         code_hash = excluded.code_hash,
         expires_at = excluded.expires_at,
         attempts = 0,
         requested_at = excluded.requested_at,
         consumed = 0`,
    )
    .bind(email, codeHash, nowMs + OTP_TTL_MS, nowMs)
    .run()

  const sent = await sendOtpEmail(env, email, code)
  if (!sent.ok) return { ok: false, reason: 'send_failed' }
  return { ok: true }
}

export type VerifyOtpResult = { ok: true } | { ok: false; reason: 'not_found' | 'expired' | 'locked' | 'wrong_code' | 'already_consumed' }

export async function verifyOtpCode(db: D1Database, email: string, code: string, nowMs: number): Promise<VerifyOtpResult> {
  const row = await db
    .prepare(`SELECT code_hash, expires_at, attempts, consumed FROM email_otp_codes WHERE email = ?`)
    .bind(email)
    .first<{ code_hash: string; expires_at: number; attempts: number; consumed: number }>()
  if (!row) return { ok: false, reason: 'not_found' }
  if (row.consumed) return { ok: false, reason: 'already_consumed' }
  if (nowMs >= row.expires_at) return { ok: false, reason: 'expired' }
  if (row.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, reason: 'locked' }

  const candidateHash = await sha256Hex(code)
  if (!timingSafeEqualHex(candidateHash, row.code_hash)) {
    await db.prepare(`UPDATE email_otp_codes SET attempts = attempts + 1 WHERE email = ?`).bind(email).run()
    return { ok: false, reason: 'wrong_code' }
  }

  await db.prepare(`UPDATE email_otp_codes SET consumed = 1 WHERE email = ?`).bind(email).run()
  return { ok: true }
}

/** emailに対応するaccountを探す。無ければ新規作成する（これが「アカウント作成」の唯一の経路）。 */
export async function findOrCreateAccountByEmail(db: D1Database, email: string, nowMs: number): Promise<string> {
  const existing = await db.prepare(`SELECT account_id FROM accounts WHERE email = ?`).bind(email).first<{ account_id: string }>()
  if (existing) return existing.account_id

  const accountId = crypto.randomUUID()
  try {
    await db.prepare(`INSERT INTO accounts (account_id, email, token_version, created_at) VALUES (?, ?, 1, ?)`).bind(accountId, email, nowMs).run()
    return accountId
  } catch {
    // 同時に別のリクエストが先にこのemailのaccountを作成した（UNIQUE制約違反）。
    // 新しいaccountを作らず、既存の行をそのまま使う。
    const retry = await db.prepare(`SELECT account_id FROM accounts WHERE email = ?`).bind(email).first<{ account_id: string }>()
    if (retry) return retry.account_id
    throw new Error('failed to allocate account for email')
  }
}

/**
 * playerId（デバイス）をaccountIdへ紐付ける。account_devices.player_idはUNIQUEのため、
 * 既に別のaccountへ紐付いていた場合は一旦削除してから入れ直す（常に「明示的な置き換え」
 * として扱う。1デバイスは常に高々1アカウントにしか属さない）。
 *
 * 紐付け変更の直後に必ずdevice_credentials.token_versionを進める——これにより、
 * 切替前にこのデバイス向けに発行されていた全トークン（旧アカウント向け・無アカウント
 * 向けのどちらも）が即座に無効になり、アカウント切替時の権限混在を防ぐ
 * （auth.ts authenticateRequest()が必ずdeviceTokenVersionも照合するため）。
 */
export async function linkDeviceToAccount(db: D1Database, playerId: string, accountId: string, nowMs: number): Promise<void> {
  await db.batch([
    db.prepare(`DELETE FROM account_devices WHERE player_id = ?`).bind(playerId),
    db.prepare(`INSERT INTO account_devices (account_id, player_id, linked_at) VALUES (?, ?, ?)`).bind(accountId, playerId, nowMs),
  ])
  await bumpDeviceTokenVersion(db, playerId)
}
