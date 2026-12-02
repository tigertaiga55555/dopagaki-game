import { useState } from 'react'
import { nativeAppleSignIn, nativeGoogleSignIn } from './nativeSignIn'
import { isAppleNativeSignInConfigured, isGoogleNativeSignInConfigured } from './signInConfig'
import { sfx } from '../utils/sound'

/**
 * [Phase9続き] Google/Apple Sign-In実装ラウンド: iOSネイティブ（Capacitor）専用のボタン。
 * Web版のGoogleSignInButton/AppleSignInButton（SDKスクリプト読み込み）とは別物——
 * ネイティブではOSのシステムシート（ASAuthorizationController等）が起動するだけなので、
 * ボタン自体はシンプルなトリガーでよい。
 */
interface Props {
  onCredential: (provider: 'google' | 'apple', idToken: string) => void
  /**
   * [post-QA統合ラウンド P0-2] 実機で「タップしても何も起きない」状態を防ぐためのコールバック。
   * ユーザー自身の意図的なキャンセルでは呼ばない(cancelled)——それ以外の失敗(error)でのみ
   * 呼ぶ。省略可能（既存の呼び出し元との後方互換のため）。
   */
  onError?: (provider: 'google' | 'apple') => void
}

export function NativeSignInButtons({ onCredential, onError }: Props) {
  const [busyProvider, setBusyProvider] = useState<'google' | 'apple' | null>(null)

  async function handleGoogle() {
    if (busyProvider) return
    sfx.uiTap()
    setBusyProvider('google')
    const result = await nativeGoogleSignIn()
    setBusyProvider(null)
    if (result.ok) onCredential('google', result.idToken)
    else if (result.reason === 'error') onError?.('google')
  }

  async function handleApple() {
    if (busyProvider) return
    sfx.uiTap()
    setBusyProvider('apple')
    const result = await nativeAppleSignIn()
    setBusyProvider(null)
    if (result.ok) onCredential('apple', result.idToken)
    else if (result.reason === 'error') onError?.('apple')
  }

  return (
    <>
      {isGoogleNativeSignInConfigured() && (
        <button
          onClick={() => void handleGoogle()}
          disabled={busyProvider !== null}
          className="w-full max-w-xs rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-bold text-white active:scale-95 disabled:opacity-50"
        >
          {busyProvider === 'google' ? '処理中…' : 'Googleでサインイン'}
        </button>
      )}
      {isAppleNativeSignInConfigured() && (
        <button
          onClick={() => void handleApple()}
          disabled={busyProvider !== null}
          className="w-full max-w-xs rounded-full border border-white/20 bg-white px-5 py-2.5 text-sm font-bold text-black active:scale-95 disabled:opacity-50"
        >
          {busyProvider === 'apple' ? '処理中…' : 'Appleでサインイン'}
        </button>
      )}
    </>
  )
}
