import { useEffect, useRef, useState } from 'react'
import { loadExternalScript } from './loadExternalScript'
import { requestSignInNonce } from './providerSignIn'
import { getGoogleWebClientId, isGoogleWebSignInConfigured } from './signInConfig'
import { useT } from '../i18n/LocaleContext'

/**
 * [Phase9続き] Google/Apple Sign-In実装ラウンド: Google Identity Services（Web）。
 * VITE_GOOGLE_WEB_CLIENT_ID未設定（CEOがまだ本物のクライアントIDを発行していない）の
 * 間は、このコンポーネント自体が何も描画しない——既存のゲストプレイ体験に
 * 一切影響を与えない「not_configured」ロールアウト方針（サーバー側の
 * GOOGLE_CLIENT_IDS/AUTH_SECRETと同じ考え方）。
 *
 * サインイン/連携どちらの文脈で使うかはAccountScreen側が決める（このコンポーネントは
 * 「IDトークンを取得してonCredentialへ渡す」ことだけに責務を絞り、
 * completeSignIn/linkProviderの呼び分けは持たない）。
 */
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; nonce: string; callback: (response: { credential: string }) => void }) => void
          renderButton: (
            parent: HTMLElement,
            options: { theme: string; size: string; type: string; text: string; shape: string; logo_alignment: string },
          ) => void
        }
      }
    }
  }
}

const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client'

interface Props {
  onCredential: (idToken: string) => void
}

export function GoogleSignInButton({ onCredential }: Props) {
  const t = useT()
  const containerRef = useRef<HTMLDivElement>(null)
  const onCredentialRef = useRef(onCredential)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    onCredentialRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    const clientId = getGoogleWebClientId()
    if (!clientId) return
    let cancelled = false

    void (async () => {
      const nonce = await requestSignInNonce()
      if (cancelled) return
      if (!nonce) {
        setUnavailable(true)
        return
      }
      try {
        await loadExternalScript(GIS_SCRIPT_URL)
      } catch {
        if (!cancelled) setUnavailable(true)
        return
      }
      if (cancelled || !window.google || !containerRef.current) return

      window.google.accounts.id.initialize({
        client_id: clientId,
        nonce,
        callback: (response) => onCredentialRef.current(response.credential),
      })
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: 'filled_black',
        size: 'large',
        type: 'standard',
        text: 'signin_with',
        shape: 'pill',
        logo_alignment: 'left',
      })
    })()

    return () => {
      cancelled = true
    }
  }, [])

  if (!isGoogleWebSignInConfigured()) return null
  if (unavailable) return <p className="text-xs text-white/40">{t.signIn.googleUnavailableMessage}</p>
  return <div ref={containerRef} />
}
