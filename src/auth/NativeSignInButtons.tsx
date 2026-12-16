import { useState } from 'react'
import { nativeAppleSignIn, nativeGoogleSignIn } from './nativeSignIn'
import { isAppleNativeSignInConfigured, isGoogleNativeSignInConfigured } from './signInConfig'
import { useT } from '../i18n/LocaleContext'
import { sfx } from '../utils/sound'

/**
 * [Phase9続き] Google/Apple Sign-In実装ラウンド: iOSネイティブ（Capacitor）専用のボタン。
 * Web版のGoogleSignInButton/AppleSignInButton（SDKスクリプト読み込み）とは別物——
 * ネイティブではOSのシステムシート（ASAuthorizationController等）が起動するだけなので、
 * ボタン自体はシンプルなトリガーでよい。
 *
 * [post-QA統合ラウンド P4-14] 監査で発見: このネイティブ版ボタンはどちらもプレーンテキスト
 * のみで、公式ロゴマークを一切含んでいなかった。Web版（GoogleSignInButton.tsx）は
 * Google Identity Servicesの`renderButton()`——Google自身が描画する公式ボタンそのもの
 * ——を使っているため元々準拠しているが、ネイティブ版は自前でボタンUIを組んでいるため
 * この問題を踏んでいた。GoogleのSign in with Googleブランドガイドライン
 * （https://developers.google.com/identity/branding-guidelines）は公式の"G"ロゴマークの
 * 表示を必須としており、AppleのHuman Interface Guidelines（Sign in with Apple）も同様に
 * Appleロゴの表示を要求する——どちらも「タップすると動く」以上に審査・運用上の要件。
 * 両方に公式ロゴ（SVG、どちらも各社がこの用途のために公開しているマーク）を追加した。
 */
function GoogleGlyph() {
  return (
    <span aria-hidden="true" className="flex h-4 w-4 items-center justify-center rounded-[2px] bg-white">
      <svg viewBox="0 0 18 18" width="14" height="14">
        <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" />
        <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z" />
        <path fill="#FBBC05" d="M3.964 10.71c-.18-.54-.282-1.117-.282-1.71s.102-1.17.282-1.71V4.958H.957C.347 6.173 0 7.548 0 9s.348 2.827.957 4.042l3.007-2.332z" />
        <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" />
      </svg>
    </span>
  )
}

function AppleGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 814 1000" width="15" height="15" fill="currentColor">
      <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-157.5 123.1s-88.1-40.6-168.9-40.6c-78.8 0-106.9 42-171.1 42s-109.1-56.9-160.6-126.8C25.7 757.2-20.9 622.4-20.9 494.6c0-199.9 129.9-305.9 257.7-305.9 68.1 0 124.8 44.6 167.6 44.6 40.8 0 104.2-47.3 181.8-47.3 29.3 0 134.4 2.6 203.9 102.9zM554 157.3c32.3-38.2 55.1-91.3 55.1-144.4 0-7.4-.6-14.9-1.9-21-52.5 1.9-114.8 35-152.4 78.9-29.6 33.5-57.2 86.6-57.2 140.5 0 8.1 1.3 16.2 1.9 18.7 3.2.6 8.5 1.3 13.9 1.3 47.2 0 106.4-31.5 140.6-74z" />
    </svg>
  )
}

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
  const t = useT()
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
          className="flex w-full max-w-xs items-center justify-center gap-2.5 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-bold text-white active:scale-95 disabled:opacity-50"
        >
          <GoogleGlyph />
          {busyProvider === 'google' ? t.signIn.processingLabel : t.signIn.googleSignInButton}
        </button>
      )}
      {isAppleNativeSignInConfigured() && (
        <button
          onClick={() => void handleApple()}
          disabled={busyProvider !== null}
          className="flex w-full max-w-xs items-center justify-center gap-2 rounded-full border border-white/20 bg-white px-5 py-2.5 text-sm font-bold text-black active:scale-95 disabled:opacity-50"
        >
          <AppleGlyph />
          {busyProvider === 'apple' ? t.signIn.processingLabel : t.signIn.appleSignInButton.trim()}
        </button>
      )}
    </>
  )
}
