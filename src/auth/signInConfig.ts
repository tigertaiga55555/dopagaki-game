/**
 * [Phase9続き] Google/Apple Sign-Inの実UI/SDK導入ラウンド: CEOはまだ本物のGoogle OAuth
 * クライアントID／Apple Service ID等を発行していない（サーバー側のGOOGLE_CLIENT_IDS・
 * APPLE_AUDIENCESと同じ「not_configured」ロールアウト方針——id/clientIdが未設定の間は
 * サインインボタン自体を出さず、既存のゲストプレイ体験に一切影響を与えない）。
 *
 * 値はビルド時にVite環境変数（VITE_*）から注入する想定。CEOが実際の値を確定させたら、
 * ビルドコマンドに環境変数を渡すだけでよく、このファイル・呼び出し元のコードは
 * 変更不要（config/apiOrigin.tsのVITE_NATIVE_API_ORIGINと同じ設計方針）。
 */

function readEnv(key: string): string | undefined {
  const value = (import.meta.env as Record<string, string | undefined>)[key]
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined
}

/** Google Identity Services（Web）用のOAuthクライアントID。 */
export function getGoogleWebClientId(): string | undefined {
  return readEnv('VITE_GOOGLE_WEB_CLIENT_ID')
}

/** Sign in with Apple JS（Web）用のService ID（com.example.service形式、Bundle IDとは別物）。 */
export function getAppleWebServiceId(): string | undefined {
  return readEnv('VITE_APPLE_WEB_SERVICE_ID')
}

/** Sign in with Apple JS（Web）のredirectURI。usePopupでも初期化時に必須のためダミー不可。 */
export function getAppleWebRedirectUri(): string | undefined {
  return readEnv('VITE_APPLE_WEB_REDIRECT_URI')
}

export function isGoogleWebSignInConfigured(): boolean {
  return getGoogleWebClientId() !== undefined
}

/**
 * [post-QA統合ラウンド P0-3] @capawesome/capacitor-google-sign-inの公式ドキュメントが明記する
 * とおり、initialize()に渡すclientIdは全プラットフォーム（iOS含む）で常にWebクライアントID
 * でなければならない——以前はここで(存在しない)iOS専用のクライアントID設定を見ていたため、
 * ボタンが永久に表示されなかった。iOSネイティブのGoogleサインインが実際に動くためには、
 * これに加えてios/App/App/Info.plistのGIDClientID・CFBundleURLTypes（ビルド時に
 * GOOGLE_IOS_CLIENT_ID Xcodeビルド設定へ注入、.github/workflows/ios-testflight.yml参照）も
 * 必要だが、それらはJSから渡す値ではないため、ここでのボタン表示判定には含めない。
 */
export function isGoogleNativeSignInConfigured(): boolean {
  return getGoogleWebClientId() !== undefined
}

export function isAppleWebSignInConfigured(): boolean {
  return getAppleWebServiceId() !== undefined && getAppleWebRedirectUri() !== undefined
}

/** Sign in with Apple（iOSネイティブ）はBundle ID自体がaudienceになるため、追加のクライアントID設定は不要。 */
export function isAppleNativeSignInConfigured(): boolean {
  return true
}
