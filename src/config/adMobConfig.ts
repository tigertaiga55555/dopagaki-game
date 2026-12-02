/**
 * [Phase11] 実AdMob SDK導入ラウンド: CEOはまだ本物のAdMob App ID/広告ユニットIDを
 * 発行していない（auth/signInConfig.tsと同じ「not_configured」ロールアウト方針）。
 * 未設定の間は、Googleが公式に配布している「常に安全なテスト用広告ユニットID」
 * （実際の広告は配信されず、審査上も問題にならない、Google自身のドキュメントに
 * 記載されている固定値）にフォールバックする——CEOが本番IDをVITE_ADMOB_*環境変数へ
 * 設定するだけで、このファイル・呼び出し元のコードは一切変更不要に差し替わる。
 *
 * GADApplicationIdentifier（Info.plist）は実行時JSからは差し替えられない
 * （Google Mobile Ads SDKがアプリ起動時にネイティブ側で読む静的な値のため）。
 * そのためApp ID自体はios/App/App/Info.plistに直接書く必要があり、CEOが本番App IDを
 * 確定させた時点でそちらも書き換える必要がある（このファイルのAPP_IDはJS側で参照する
 * 用途が無いため持たせていない——Info.plist側の値が唯一の真実）。
 */
function readEnv(key: string): string | undefined {
  const value = (import.meta.env as Record<string, string | undefined>)[key]
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined
}

// Googleが公式に配布している、常に安全なiOS用テスト広告ユニットID
// （https://developers.google.com/admob/ios/test-ads に記載の固定値）。
const TEST_BANNER_AD_UNIT_ID = 'ca-app-pub-3940256099942544/2934735716'
const TEST_INTERSTITIAL_AD_UNIT_ID = 'ca-app-pub-3940256099942544/4411468910'
const TEST_REWARDED_AD_UNIT_ID = 'ca-app-pub-3940256099942544/1712485313'

export function getBannerAdUnitId(): string {
  return readEnv('VITE_ADMOB_BANNER_AD_UNIT_ID') ?? TEST_BANNER_AD_UNIT_ID
}

export function getInterstitialAdUnitId(): string {
  return readEnv('VITE_ADMOB_INTERSTITIAL_AD_UNIT_ID') ?? TEST_INTERSTITIAL_AD_UNIT_ID
}

export function getRewardedAdUnitId(): string {
  return readEnv('VITE_ADMOB_REWARDED_AD_UNIT_ID') ?? TEST_REWARDED_AD_UNIT_ID
}

/** 本番の広告ユニットIDが設定済みかどうか(デバッグ表示等で「今テスト広告中か」を示す用途)。 */
export function isUsingRealAdUnits(): boolean {
  return readEnv('VITE_ADMOB_BANNER_AD_UNIT_ID') !== undefined
}
