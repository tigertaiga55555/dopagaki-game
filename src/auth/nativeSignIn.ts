import { Capacitor } from '@capacitor/core'
import { getGoogleIosClientId } from './signInConfig'
import { requestSignInNonce } from './providerSignIn'

/**
 * [Phase9続き] Google/Apple Sign-In実装ラウンド: ネイティブ（Capacitor）専用のサインイン。
 * このプロジェクトのネイティブターゲットはiOSのみ（ios/README.md・capacitor.config.ts参照、
 * androidディレクトリは未追加）——Androidの分岐は今回実装しない。
 *
 * 依存プラグイン（@capawesome/capacitor-google-sign-in・@capawesome/capacitor-apple-sign-in、
 * いずれもCapacitor 9のSwift Package Manager構成——CocoaPods不要）は、ここで動的importする
 * ことで、isNativePlatform()がfalseのWebビルド実行時には一切ロードされない。ビルド時は
 * Vite側で解決できる必要があるためpackage.jsonのdependenciesに含めている。
 *
 * 重要（実機ビルド確認の限界）: このセッションはLinuxコンテナ上で動作しており、Xcode・
 * 実機・シミュレータでの実ビルド確認ができない。以下の実装は各プラグインの公開された
 * TypeScript型定義どおりに書いているが、ネイティブ側（Package.swift解決・Info.plist・
 * 署名）の実際の疎通確認は、このリポジトリ既存の`.github/workflows/ios-build-check.yml`
 * （macOSランナー、署名無し疎通確認専用）が実行されて初めて得られる。
 */
function isIosNative(): boolean {
  return Capacitor.getPlatform() === 'ios'
}

/** ネイティブGoogleサインイン。iOS以外・クライアントID未設定・失敗時はnull（Web版の既存動作には一切影響しない）。 */
export async function nativeGoogleSignIn(): Promise<string | null> {
  if (!isIosNative()) return null
  const clientId = getGoogleIosClientId()
  if (!clientId) return null
  try {
    const { GoogleSignIn } = await import('@capawesome/capacitor-google-sign-in')
    await GoogleSignIn.initialize({ clientId })
    // [既知の制約] @capawesome/capacitor-google-sign-inのSignInOptions.nonceはiOSでは
    // サポートされない（プラグイン自体の仕様、公開型定義のコメント参照。Android/Webのみ
    // 対応）。そのためiOSではrequestSignInNonce()を呼ばない——未発行のnonceはサーバー側の
    // consumeAuthNonceがnull扱いにするため、nonce検証（providerAuth.ts verifyIdToken）は
    // 自動的にスキップされる。IDトークン自体の署名・発行者・audience・有効期限の検証は
    // 変わらず必須のまま——このplatform固有の制約下でも、なりすまされたトークンは拒否される。
    const result = await GoogleSignIn.signIn()
    return result.idToken
  } catch {
    return null
  }
}

/** ネイティブAppleサインイン。iOS以外・失敗時はnull（Web版の既存動作には一切影響しない）。 */
export async function nativeAppleSignIn(): Promise<string | null> {
  if (!isIosNative()) return null
  try {
    const { AppleSignIn, SignInScope } = await import('@capawesome/capacitor-apple-sign-in')
    const nonce = (await requestSignInNonce()) ?? undefined
    const result = await AppleSignIn.signIn({ scopes: [SignInScope.Email], ...(nonce ? { nonce } : {}) })
    return result.idToken
  } catch {
    return null
  }
}
