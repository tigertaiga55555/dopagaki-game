import { useState } from 'react'
import { getBannerAdBottomSpace } from '../ads/bannerAdSpace'
import { AppleSignInButton } from '../auth/AppleSignInButton'
import { GoogleSignInButton } from '../auth/GoogleSignInButton'
import { NativeSignInButtons } from '../auth/NativeSignInButtons'
import { completeSignIn, deleteSignedInAccount, deleteThisDevice, linkProvider, type AuthProviderId } from '../auth/providerSignIn'
import { isAppleNativeSignInConfigured, isAppleWebSignInConfigured, isGoogleNativeSignInConfigured, isGoogleWebSignInConfigured } from '../auth/signInConfig'
import { ConfirmAccountDeletionModal } from '../components/ConfirmAccountDeletionModal'
import { NavBar } from '../components/NavBar'
import { isNativePlatform } from '../config/apiOrigin'
import { useT } from '../i18n/LocaleContext'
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
  const t = useT()
  const [display, setDisplay] = useState(() => getAccountDisplayState())
  const [message, setMessage] = useState<string | null>(null)
  const [confirmingDeletion, setConfirmingDeletion] = useState<'device' | 'account' | null>(null)
  const [deleting, setDeleting] = useState(false)

  const linkedProviders = new Set(display?.providers.map((p) => p.provider) ?? [])
  const isSignedIn = display !== null

  async function handleConfirmDeletion() {
    const target = confirmingDeletion
    if (!target || deleting) return
    setDeleting(true)
    const result = target === 'account' ? await deleteSignedInAccount() : await deleteThisDevice()
    setDeleting(false)
    setConfirmingDeletion(null)
    if (result.ok) {
      setDisplay(null)
      setMessage(t.profile.account.deletionCompleteMessage)
      // [第2回post-QA統合ラウンド P0-4、#223横断監査で発見・修正] ローカルキャッシュ
      // 一括削除(clearAllDopagakiLocalState)の直後にこの画面に留まり続けると、画面内の
      // まだ古い値を保持したstate(profile等、マウント時に一度だけ読み込んだもの)が
      // 一瞬古いまま見える可能性がある。ホームへ戻すことで、次に各画面を開いた時には
      // 必ず削除後の空の状態から再読み込みされる。
      // ただし同じ同期処理内でonHome()を即座に呼ぶと、React 18のバッチ処理により
      // 上のsetMessage()がコミットされる前にこのコンポーネント自体がアンマウントされ、
      // 「削除が完了しました」のメッセージをユーザーが一度も見られないまま遷移してしまう
      // ——メッセージの文言自体が「ホームに戻ります」と予告している以上、実際に見えてから
      // 遷移する必要があるため、一拍置いてから呼ぶ。
      setTimeout(onHome, 1200)
    } else {
      setMessage(t.profile.account.deletionFailedMessage)
    }
  }

  async function handleCredential(provider: AuthProviderId, idToken: string) {
    sfx.uiTap()
    setMessage(null)
    if (display) {
      const result = await linkProvider(provider, idToken, display.accountId)
      if (result.ok) {
        setDisplay(getAccountDisplayState())
        setMessage(t.profile.account.linkedMessage(PROVIDER_LABEL[provider]))
      } else {
        setMessage(
          result.reason === 'already_linked_elsewhere'
            ? t.profile.account.alreadyLinkedElsewhereMessage
            : t.profile.account.linkFailedMessage,
        )
      }
      return
    }

    const result = await completeSignIn(provider, idToken)
    if (result.ok) {
      setDisplay(getAccountDisplayState())
      setMessage(t.profile.account.signedInMessage(PROVIDER_LABEL[provider]))
    } else {
      setMessage(t.profile.account.signInFailedGeneric)
    }
  }

  const isNative = isNativePlatform()
  const noProviderConfigured = isNative
    ? !isGoogleNativeSignInConfigured() && !isAppleNativeSignInConfigured()
    : !isGoogleWebSignInConfigured() && !isAppleWebSignInConfigured()

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-black">
      <NavBar onBack={onBack} onHome={onHome} />

      {/* [第2回post-QA統合ラウンド P0-3] この画面はApp.tsxのAD_SAFE_SCREENSに含まれ、
          iOSで広告非表示(AD_FREE)を持たない間は常設バナーが表示される。削除ボタン等が
          バナーの裏に隠れないよう、バナー分の余白を確保する(ads/bannerAdSpace.ts参照)。 */}
      <div className="flex flex-1 flex-col items-center gap-6 px-6 py-6 pb-10" style={{ paddingBottom: `calc(2.5rem + ${getBannerAdBottomSpace()})` }}>
        <h1 className="text-lg font-black tracking-widest text-white">{t.profile.account.heading}</h1>

        {isSignedIn ? (
          <div className="w-full max-w-xs space-y-2 rounded-2xl bg-white/5 px-4 py-4">
            <p className="mb-1 text-[10px] font-black tracking-widest text-white/40">{t.profile.account.linkedProvidersHeading}</p>
            {display.providers.map((p) => (
              <div key={p.provider} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2">
                <span className="text-sm font-bold text-white">{PROVIDER_LABEL[p.provider]}</span>
                <span className="text-xs text-white/50">{p.email ?? t.profile.account.linkedStatusFallback}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="max-w-xs text-center text-xs leading-relaxed text-white/50">{t.profile.account.guestExplanation}</p>
        )}

        {noProviderConfigured ? (
          <p className="text-xs text-white/40">{t.profile.account.signInComingSoon}</p>
        ) : isNative ? (
          <div className="flex w-full max-w-xs flex-col items-center gap-3">
            <NativeSignInButtons
              onCredential={(provider, idToken) => {
                if (!linkedProviders.has(provider)) void handleCredential(provider, idToken)
              }}
              onError={(provider) => setMessage(t.profile.account.signInFailedWithProvider(PROVIDER_LABEL[provider]))}
            />
          </div>
        ) : (
          <div className="flex w-full max-w-xs flex-col items-center gap-3">
            {!linkedProviders.has('google') && <GoogleSignInButton onCredential={(idToken) => void handleCredential('google', idToken)} />}
            {!linkedProviders.has('apple') && <AppleSignInButton onCredential={(idToken) => void handleCredential('apple', idToken)} />}
          </div>
        )}

        {message && <p className="text-center text-xs font-bold text-fuchsia-300">{message}</p>}

        {/*
          [post-QA統合ラウンド P4-15] Apple Guideline 5.1.1(v)対応: サーバー側の削除処理
          自体は既に実装済みだったが、呼び出すアプリ内UIが一切存在しなかった（監査で発見）。
          サインイン未連携のゲストでも、この端末のデータ削除は常に導線を出す（ゲストに
          とってはこれが実質的な「アカウント削除」そのもののため）。
        */}
        <div className="mt-4 w-full max-w-xs space-y-2 border-t border-white/10 pt-5">
          <p className="mb-1 text-[10px] font-black tracking-widest text-white/30">{t.profile.account.dataDeletionHeading}</p>
          <button
            onClick={() => {
              sfx.uiTap()
              setMessage(null)
              setConfirmingDeletion('device')
            }}
            className="w-full rounded-xl bg-white/5 py-2.5 text-xs font-bold text-white/50 active:scale-95"
          >
            {t.profile.account.deleteDeviceButton}
          </button>
          {isSignedIn && (
            <button
              onClick={() => {
                sfx.uiTap()
                setMessage(null)
                setConfirmingDeletion('account')
              }}
              className="w-full rounded-xl bg-white/5 py-2.5 text-xs font-bold text-white/50 active:scale-95"
            >
              {t.profile.account.deleteAccountButton}
            </button>
          )}
        </div>
      </div>

      {confirmingDeletion && (
        <ConfirmAccountDeletionModal
          title={confirmingDeletion === 'account' ? t.profile.account.deleteAccountConfirmTitle : t.profile.account.deleteDeviceConfirmTitle}
          body={
            confirmingDeletion === 'account'
              ? t.profile.account.deleteAccountConfirmBody
              : t.profile.account.deleteDeviceConfirmBody
          }
          busy={deleting}
          onConfirm={() => void handleConfirmDeletion()}
          onCancel={() => setConfirmingDeletion(null)}
        />
      )}
    </div>
  )
}
