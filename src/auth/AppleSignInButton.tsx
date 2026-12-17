import { useEffect, useRef, useState } from 'react'
import { loadExternalScript } from './loadExternalScript'
import { requestSignInNonce } from './providerSignIn'
import { getAppleWebRedirectUri, getAppleWebServiceId, isAppleWebSignInConfigured } from './signInConfig'
import { useT } from '../i18n/LocaleContext'
import { sfx } from '../utils/sound'

/**
 * [Phase9続き] Google/Apple Sign-In実装ラウンド: Sign in with Apple JS（Web）。
 * VITE_APPLE_WEB_SERVICE_ID・VITE_APPLE_WEB_REDIRECT_URIが両方揃うまでは何も描画しない
 * （GoogleSignInButton.tsxと同じnot_configured方針）。
 *
 * Googleのボタンと違い、Appleはユーザーのクリックそのものがポップアップ起動の
 * トリガーである必要がある（ブラウザのポップアップブロッカー対策）ため、
 * ボタンクリック時にその場でnonce取得→SDK初期化→signIn()を直列に行う。
 */
declare global {
  interface Window {
    AppleID?: {
      auth: {
        init: (config: { clientId: string; scope: string; redirectURI: string; usePopup: boolean; nonce: string }) => void
        signIn: () => Promise<{ authorization: { id_token: string } }>
      }
    }
  }
}

const APPLE_JS_URL = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js'

interface Props {
  onCredential: (idToken: string) => void
}

export function AppleSignInButton({ onCredential }: Props) {
  const t = useT()
  const onCredentialRef = useRef(onCredential)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    onCredentialRef.current = onCredential
  }, [onCredential])

  async function handleClick() {
    const clientId = getAppleWebServiceId()
    const redirectURI = getAppleWebRedirectUri()
    if (!clientId || !redirectURI || busy) return
    sfx.uiTap()
    setBusy(true)
    try {
      const nonce = await requestSignInNonce()
      if (!nonce) return
      await loadExternalScript(APPLE_JS_URL)
      if (!window.AppleID) return
      window.AppleID.auth.init({ clientId, scope: 'email', redirectURI, usePopup: true, nonce })
      const response = await window.AppleID.auth.signIn()
      onCredentialRef.current(response.authorization.id_token)
    } catch {
      // ユーザーがポップアップを閉じた場合も含む（Appleの正式なキャンセル検知は
      // エラーコードで判別できるが、ここでは「何も起きなかった」として静かに戻すだけで十分
      // ——ゲストプレイは一切中断されない）。
    } finally {
      setBusy(false)
    }
  }

  if (!isAppleWebSignInConfigured()) return null
  return (
    <button
      onClick={handleClick}
      disabled={busy}
      className="flex w-full max-w-xs items-center justify-center gap-2 rounded-full border border-white/20 bg-white px-5 py-2.5 text-sm font-bold text-black active:scale-95 disabled:opacity-50"
    >
      {busy ? t.signIn.processingLabel : t.signIn.appleSignInButton}
    </button>
  )
}
