import { Capacitor } from '@capacitor/core'
import { getGoogleWebClientId } from './signInConfig'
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

/**
 * [post-QA統合ラウンド P0-2] 実機で「Appleでサインインをタップしても何も起きない」問題への
 * 対応: これまでnativeAppleSignIn/nativeGoogleSignInはどんな失敗もすべてnullへ握りつぶして
 * おり、呼び出し元(NativeSignInButtons.tsx)もnullを完全に無視していたため、ユーザーには
 * 本当に何も起きていないように見えていた——実際にはios/App/App/App.entitlementsが存在せず
 * Apple Developer Portal側でもCapabilityが有効化されていなかったため、Appleのネイティブ
 * 認証自体が毎回失敗していた（別コミットでentitlements/Capability自体を修正済み）。
 * ここでは「ユーザー自身が意図してキャンセルした場合」と「それ以外の失敗」を区別して返す
 * ——cancelledはAccountScreen側で何も表示しない(意図的な操作なので)が、それ以外の失敗は
 * 必ずユーザーへ案内する（payment/applePaymentAdapter.tsのcancelled/error区別と同じ方針）。
 */
export type NativeSignInResult = { ok: true; idToken: string } | { ok: false; reason: 'cancelled' | 'error' }

/** @capawesome/capacitor-apple-sign-inがキャンセル時にcall.reject(message, "SIGN_IN_CANCELED")する(プラグイン実装で確認済み)。CapacitorはそのcodeをスローされるErrorの.codeへそのまま乗せる。 */
function isAppleSignInCancelled(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && (error as { code?: unknown }).code === 'SIGN_IN_CANCELED'
}

/**
 * [post-QA統合ラウンド P0-3] 実機で「Googleでサインインのボタンが全く表示されない」問題への
 * 対応で判明した、ボタンが表示されたとしてもサインイン自体が失敗していたはずの別のバグ:
 * @capawesome/capacitor-google-sign-inの公式ドキュメント（README「Initialize the plugin」
 * 節）は明記している——「clientIdは全プラットフォーム（Android/iOS含む）で常にWebクライアント
 * IDでなければならない」。以前はここでgetGoogleIosClientId()（iOS用クライアントID）を
 * 渡していたが、これは誤り。iOS用クライアントIDはInfo.plistのGIDClientID・
 * CFBundleURLTypes（ios/App/App/Info.plist、このラウンドで追加）だけが必要とする、
 * ビルド時の静的設定であり、JS側のinitialize()には一切渡さない。
 *
 * ネイティブGoogleサインイン。iOS以外・Webクライアント ID未設定時はerror扱い
 * （ボタン自体がisGoogleNativeSignInConfigured()で出ないため、実際には到達しない防御的分岐）。
 */
export async function nativeGoogleSignIn(): Promise<NativeSignInResult> {
  if (!isIosNative()) return { ok: false, reason: 'error' }
  const clientId = getGoogleWebClientId()
  if (!clientId) return { ok: false, reason: 'error' }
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
    return { ok: true, idToken: result.idToken }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return { ok: false, reason: /cancel/i.test(message) ? 'cancelled' : 'error' }
  }
}

/** ネイティブAppleサインイン。iOS以外時はerror扱い（ボタン自体がisAppleNativeSignInConfigured()前提の画面でしか出ないため、実際には到達しない防御的分岐）。 */
export async function nativeAppleSignIn(): Promise<NativeSignInResult> {
  if (!isIosNative()) return { ok: false, reason: 'error' }
  try {
    const { AppleSignIn, SignInScope } = await import('@capawesome/capacitor-apple-sign-in')
    const nonce = (await requestSignInNonce()) ?? undefined
    const result = await AppleSignIn.signIn({ scopes: [SignInScope.Email], ...(nonce ? { nonce } : {}) })
    return { ok: true, idToken: result.idToken }
  } catch (error) {
    return { ok: false, reason: isAppleSignInCancelled(error) ? 'cancelled' : 'error' }
  }
}
