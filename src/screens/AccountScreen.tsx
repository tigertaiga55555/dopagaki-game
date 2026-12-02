import { useState } from 'react'
import { AppleSignInButton } from '../auth/AppleSignInButton'
import { GoogleSignInButton } from '../auth/GoogleSignInButton'
import { NativeSignInButtons } from '../auth/NativeSignInButtons'
import { completeSignIn, linkProvider, type AuthProviderId } from '../auth/providerSignIn'
import { isAppleNativeSignInConfigured, isAppleWebSignInConfigured, isGoogleNativeSignInConfigured, isGoogleWebSignInConfigured } from '../auth/signInConfig'
import { NavBar } from '../components/NavBar'
import { isNativePlatform } from '../config/apiOrigin'
import { getAccountDisplayState } from '../utils/accountStorage'
import { sfx } from '../utils/sound'

interface Props {
  onBack: () => void
  onHome: () => void
}

const PROVIDER_LABEL: Record<AuthProviderId, string> = { google: 'Google', apple: 'Apple' }

/**
 * [Phase9続き] Google/Apple Sign-In実装ラウンド（CEO決定済み）: ゲームの機能/UI凍結対象
 * ではない、アカウント管理専用の最小画面（ProfileScreenから遷移）。
 *
 * ゲストプレイは常にデフォルトで維持される——サインインは完全にオプトイン。この画面を
 * 一度も開かないユーザーの既存の体験には何の変化も無い。クライアントIDが未設定の間は
 * ボタン自体が出ないため、この画面を開いても「サインインは近日公開予定」という
 * 説明文だけが表示される。
 */
export function AccountScreen({ onBack, onHome }: Props) {
  const [display, setDisplay] = useState(() => getAccountDisplayState())
  const [message, setMessage] = useState<string | null>(null)

  const linkedProviders = new Set(display?.providers.map((p) => p.provider) ?? [])
  const isSignedIn = display !== null

  async function handleCredential(provider: AuthProviderId, idToken: string) {
    sfx.uiTap()
    setMessage(null)
    if (display) {
      const result = await linkProvider(provider, idToken, display.accountId)
      if (result.ok) {
        setDisplay(getAccountDisplayState())
        setMessage(`${PROVIDER_LABEL[provider]}を連携しました`)
      } else {
        setMessage(result.reason === 'already_linked_elsewhere' ? 'このアカウントは既に別のプレイヤーで使われています' : '連携に失敗しました。もう一度お試しください')
      }
      return
    }

    const result = await completeSignIn(provider, idToken)
    if (result.ok) {
      setDisplay(getAccountDisplayState())
      setMessage(`${PROVIDER_LABEL[provider]}でサインインしました`)
    } else {
      setMessage('サインインに失敗しました。もう一度お試しください')
    }
  }

  const isNative = isNativePlatform()
  const noProviderConfigured = isNative
    ? !isGoogleNativeSignInConfigured() && !isAppleNativeSignInConfigured()
    : !isGoogleWebSignInConfigured() && !isAppleWebSignInConfigured()

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-black">
      <NavBar onBack={onBack} onHome={onHome} />

      <div className="flex flex-1 flex-col items-center gap-6 px-6 py-6 pb-10">
        <h1 className="text-lg font-black tracking-widest text-white">アカウント</h1>

        {isSignedIn ? (
          <div className="w-full max-w-xs space-y-2 rounded-2xl bg-white/5 px-4 py-4">
            <p className="mb-1 text-[10px] font-black tracking-widest text-white/40">連携済みのサインイン方法</p>
            {display.providers.map((p) => (
              <div key={p.provider} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2">
                <span className="text-sm font-bold text-white">{PROVIDER_LABEL[p.provider]}</span>
                <span className="text-xs text-white/50">{p.email ?? '連携済み'}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="max-w-xs text-center text-xs leading-relaxed text-white/50">
            ゲストとしてプレイ中です。サインインすると、機種変更後もデータを引き継げるようになります（ゲストのままでも全ての機能を引き続き利用できます）。
          </p>
        )}

        {noProviderConfigured ? (
          <p className="text-xs text-white/40">サインインは近日公開予定です</p>
        ) : isNative ? (
          <div className="flex w-full max-w-xs flex-col items-center gap-3">
            <NativeSignInButtons
              onCredential={(provider, idToken) => {
                if (!linkedProviders.has(provider)) void handleCredential(provider, idToken)
              }}
              onError={(provider) => setMessage(`${PROVIDER_LABEL[provider]}サインインに失敗しました。もう一度お試しください`)}
            />
          </div>
        ) : (
          <div className="flex w-full max-w-xs flex-col items-center gap-3">
            {!linkedProviders.has('google') && <GoogleSignInButton onCredential={(idToken) => void handleCredential('google', idToken)} />}
            {!linkedProviders.has('apple') && <AppleSignInButton onCredential={(idToken) => void handleCredential('apple', idToken)} />}
          </div>
        )}

        {message && <p className="text-center text-xs font-bold text-fuchsia-300">{message}</p>}
      </div>
    </div>
  )
}
