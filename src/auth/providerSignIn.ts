import { getApiOrigin } from '../config/apiOrigin'
import { clearAccountDisplayState, recordProviderSignIn } from '../utils/accountStorage'
import { clearAllDopagakiLocalState } from '../utils/localStateReset'
import { adoptSignedInToken, authFetch, clearDeviceCredential } from './deviceAuthClient'

/**
 * [Phase9続き] Google/Apple Sign-In実装ラウンド（CEO決定済み、確定事項）: サーバー側
 * （worker/index.ts、Phase8で実装・テスト済み）のPOST /api/auth/nonce →
 * POST /api/auth/google・/api/auth/apple → （任意）POST /api/auth/linkという
 * 既存フローを、Web/ネイティブ共通のクライアント側ロジックとしてここに1つだけ実装する
 * （auth/googleSignInWeb.ts・auth/appleSignInWeb.ts・将来のネイティブプラグイン
 * ラッパーは、ここで得たIDトークンをcompleteSignIn/linkProviderへ渡すだけで、
 * サーバーとの通信ロジックを一切重複させない）。
 *
 * サーバー側のエンドポイントは一切変更しない（すでに実装・テスト済みのため）。
 */

export type AuthProviderId = 'google' | 'apple'

export type SignInOutcome = { ok: true; accountId: string } | { ok: false; reason: string }
export type LinkOutcome = { ok: true } | { ok: false; reason: string }

/**
 * IDトークンのpayload部分を署名検証無しで読むだけの、表示専用デコード
 * （emailをUIに出すためだけ——認可判断には一切使わない。実際の検証は常にサーバー側
 * のverifyGoogleIdToken/verifyAppleIdTokenがJWKSで行う）。
 */
function decodeIdTokenEmailForDisplay(idToken: string): string | null {
  try {
    const parts = idToken.split('.')
    if (parts.length !== 3) return null
    const padded = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const withPadding = padded + '='.repeat((4 - (padded.length % 4)) % 4)
    const payload = JSON.parse(atob(withPadding)) as { email?: unknown }
    return typeof payload.email === 'string' ? payload.email : null
  } catch {
    return null
  }
}

/**
 * サインインフロー開始時に1回だけ呼ぶ。既にゲストとして認証済み（deviceAuthClient経由の
 * Bearerトークン）であることが前提——取得できない場合（AUTH_SECRET未設定、ネットワーク
 * エラー等）はnullを返し、呼び出し元のボタンは「サインインは今は利用できません」として
 * 扱う（既存のゲストプレイには一切影響しない）。
 */
export async function requestSignInNonce(): Promise<string | null> {
  try {
    const res = await authFetch(`${getApiOrigin()}/api/auth/nonce`, { method: 'POST' })
    if (!res.ok) return null
    const body = (await res.json()) as { ok: boolean; nonce?: string }
    return body.ok && typeof body.nonce === 'string' ? body.nonce : null
  } catch {
    return null
  }
}

/**
 * 新規サインイン（まだ連携していないデバイス）、または既に連携済みデバイスの
 * 再サインインの両方を1つの関数で扱う（サーバー側のcompleteProviderSignInと同じ、
 * findOrCreateアカウントIDの意味論）。成功時は新しい（account紐付け後の）トークンを
 * 即座にキャッシュへ採用する——サインイン直後のauthFetch呼び出しが、裏で
 * deviceTokenVersionが進んだことによる古いキャッシュ済みトークンの401窓に
 * 当たらないようにするため。
 */
export async function completeSignIn(provider: AuthProviderId, idToken: string): Promise<SignInOutcome> {
  try {
    const path = provider === 'google' ? '/api/auth/google' : '/api/auth/apple'
    const res = await authFetch(`${getApiOrigin()}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ idToken }),
    })
    const body = (await res.json().catch(() => null)) as { ok: boolean; accountId?: string; token?: string; expiresAtMs?: number; error?: string } | null
    if (!res.ok || !body || !body.ok || !body.accountId || !body.token || !body.expiresAtMs) {
      return { ok: false, reason: body?.error ?? 'network_error' }
    }
    adoptSignedInToken(body.token, body.expiresAtMs)
    recordProviderSignIn(body.accountId, provider, decodeIdTokenEmailForDisplay(idToken))
    return { ok: true, accountId: body.accountId }
  } catch {
    return { ok: false, reason: 'network_error' }
  }
}

/**
 * 「今サインイン済みのアカウントへ、別のサインイン方法を追加で連携する」専用
 * （POST /api/auth/link）。呼び出し元は、既にcompleteSignIn済み（auth.accountIdを
 * 持つトークンがキャッシュ済み）の状態でのみこれを呼ぶべき——サーバー側も
 * not_signed_inで拒否するが、UI側も未サインイン状態ではこの導線自体を出さない想定。
 * linkは新トークンを発行しない（deviceTokenVersionを進めないため、既存のキャッシュ済み
 * トークンはそのまま有効）。
 */
export async function linkProvider(provider: AuthProviderId, idToken: string, accountIdForDisplay: string): Promise<LinkOutcome> {
  try {
    const res = await authFetch(`${getApiOrigin()}/api/auth/link`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ provider, idToken }),
    })
    const body = (await res.json().catch(() => null)) as { ok: boolean; error?: string } | null
    if (!res.ok || !body || !body.ok) {
      return { ok: false, reason: body?.error ?? 'network_error' }
    }
    recordProviderSignIn(accountIdForDisplay, provider, decodeIdTokenEmailForDisplay(idToken))
    return { ok: true }
  } catch {
    return { ok: false, reason: 'network_error' }
  }
}

/**
 * [post-QA統合ラウンド P4-15] Apple Guideline 5.1.1(v)
 * （アカウント作成を伴うアプリ——ゲスト/自動作成アカウントも含む——はアプリ内から
 * アカウントを削除できなければならない）対応。サーバー側の実削除処理
 * （worker/accountDeletion.ts、既存・テスト済み、このラウンドでは変更しない）は
 * DELETE /api/device・DELETE /api/accountとして既に実装済みだったが、アプリ内に
 * これを呼び出すUIが一切存在していなかった（監査で発見）。
 *
 * このデバイス自身のデータを削除する。サインイン未連携のゲストにとっては、
 * これが実質的な「アカウント削除」そのもの（AccountScreen.tsxが常に導線を出す）。
 */
export async function deleteThisDevice(): Promise<{ ok: boolean }> {
  try {
    const res = await authFetch(`${getApiOrigin()}/api/device`, { method: 'DELETE' })
    const body = (await res.json().catch(() => null)) as { ok: boolean } | null
    if (!res.ok || !body?.ok) return { ok: false }
    clearDeviceCredential()
    clearAccountDisplayState()
    // [第2回post-QA統合ラウンド P0-4] worker/accountDeletion.tsのサーバー側削除自体は
    // 元から正しく全テーブルを消していた。実機で「実績/Heartが消えていない」と見えた
    // 原因は、クライアント側が認証トークンとサインイン表示状態の2キーしか消しておらず、
    // 実績・Heart・プロフィール・PASS状態等のローカルキャッシュがサーバーの削除後も
    // 端末に残り続けていたこと(utils/localStateReset.ts参照)。
    clearAllDopagakiLocalState()
    return { ok: true }
  } catch {
    return { ok: false }
  }
}

/**
 * サインインして連携済みのアカウント本体を削除する（紐づく全デバイスも巻き込む）。
 * AccountScreen.tsxは、連携済みの時だけこちらの導線を追加で出す。
 */
export async function deleteSignedInAccount(): Promise<{ ok: boolean }> {
  try {
    const res = await authFetch(`${getApiOrigin()}/api/account`, { method: 'DELETE' })
    const body = (await res.json().catch(() => null)) as { ok: boolean } | null
    if (!res.ok || !body?.ok) return { ok: false }
    clearDeviceCredential()
    clearAccountDisplayState()
    // [第2回post-QA統合ラウンド P0-4] deleteThisDevice()と同じ理由(utils/localStateReset.ts参照)。
    clearAllDopagakiLocalState()
    return { ok: true }
  } catch {
    return { ok: false }
  }
}
