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
}

export function NativeSignInButtons({ onCredential }: Props) {
  const [busyProvider, setBusyProvider] = useState<'google' | 'apple' | null>(null)

  async function handleGoogle() {
    if (busyProvider) return
    sfx.uiTap()
    setBusyProvider('google')
    const idToken = await nativeGoogleSignIn()
    setBusyProvider(null)
    if (idToken) onCredential('google', idToken)
  }

  async function handleApple() {
    if (busyProvider) return
    sfx.uiTap()
    setBusyProvider('apple')
    const idToken = await nativeAppleSignIn()
    setBusyProvider(null)
    if (idToken) onCredential('apple', idToken)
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
