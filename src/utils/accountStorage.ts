/**
 * [Phase9続き] Google/Apple Sign-In実装ラウンド: サインイン完了後に「どのproviderで
 * 連携済みか・どのemailか」をUIへ即座に表示するための、表示専用のローカルキャッシュ。
 *
 * 実際の認可判断は常にサーバー発行のトークン（deviceAuthClient.ts）に基づくため、
 * ここに保存する値は信頼境界に一切関与しない——IDトークンのクレームを署名検証
 * せずに読んだだけの値（auth/providerSignIn.ts）であり、改ざんされていても
 * 「UIの表示が多少おかしくなる」以上の影響は起きない。
 */
import type { AuthProviderId } from '../auth/providerSignIn'

const ACCOUNT_DISPLAY_KEY = 'dopagaki:accountDisplayV1'

export interface LinkedProviderDisplay {
  provider: AuthProviderId
  email: string | null
}

export interface AccountDisplayState {
  accountId: string
  providers: LinkedProviderDisplay[]
}

function readState(): AccountDisplayState | null {
  try {
    const raw = localStorage.getItem(ACCOUNT_DISPLAY_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<AccountDisplayState>
    if (typeof parsed.accountId !== 'string' || !Array.isArray(parsed.providers)) return null
    return { accountId: parsed.accountId, providers: parsed.providers }
  } catch {
    return null
  }
}

function writeState(state: AccountDisplayState): void {
  try {
    localStorage.setItem(ACCOUNT_DISPLAY_KEY, JSON.stringify(state))
  } catch {
    // 保存できない環境でも実際の認可には影響しない（表示専用キャッシュのため）。
  }
}

export function getAccountDisplayState(): AccountDisplayState | null {
  return readState()
}

/** サインイン（新規/既存account問わず）・追加連携のいずれの後でも呼ぶ。同じproviderは上書きする。 */
export function recordProviderSignIn(accountId: string, provider: AuthProviderId, email: string | null): void {
  const existing = readState()
  const providers = existing && existing.accountId === accountId ? existing.providers.filter((p) => p.provider !== provider) : []
  providers.push({ provider, email })
  writeState({ accountId, providers })
}

/** [post-QA統合ラウンド P4-15] アカウント/デバイス削除が成功した後に呼ぶ。表示専用キャッシュを消すだけ。 */
export function clearAccountDisplayState(): void {
  try {
    localStorage.removeItem(ACCOUNT_DISPLAY_KEY)
  } catch {
    // 致命的ではない。
  }
}
