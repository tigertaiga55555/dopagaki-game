import { Capacitor } from '@capacitor/core'
import { qaLocalEntitlementRepository } from '../payment/entitlementRepository'

/**
 * [第2回post-QA統合ラウンド P0-3] App.tsxのAD_SAFE_SCREENSに含まれる画面(PROFILE/ACHIEVEMENT等)は、
 * 画面遷移時にネイティブの常設バナー(ads/adMobClient.ts setBannerVisible)を実際に表示する——
 * しかしこれまでどの画面も、バナーの分だけ下部に空間を空けるレイアウト調整を一切していなかった。
 * 結果、スクロールを最後まで下げるとバナーが実際のコンテンツ/ボタンに重なって隠す
 * (CEO実機報告: PROFILE/ACHIEVEMENT画面下部のボタンがバナーの裏に隠れる)。
 *
 * ネイティブ側のバナー実高さをJS側へ返すAPIは@capgo/capacitor-admobの型定義に存在しない
 * (BannerSizeChangeイベントのpayloadはadIdのみで寸法を含まない)ため、正確な実測値は
 * 取得できない。そのため、実機で一般的なAdMobバナー高さ(iPhoneの標準/アダプティブバナーは
 * おおよそ50〜90pt程度)を安全側に見積もった固定値を使う——実際より少し広く空けすぎても
 * レイアウトが多少間延びするだけで実害は無いが、狭すぎれば今回と同じ重なりが再発するため、
 * 安全側(広め)に倒す。
 *
 * この画面が実際にバナーを表示される対象かどうかは、呼び出し元(各画面コンポーネント)が
 * 「自分がAD_SAFE_SCREENSに含まれる画面である」ことを知っている前提で、App.tsx側の表示条件
 * (iOSネイティブ && AD_FREEを持っていない)と同じ判定をここでも行う——Appへバナー状態を
 * 都度問い合わせずに済む、副作用の無い純粋な判定にするため。
 */
const ESTIMATED_BANNER_HEIGHT_PX = 90

export function isBannerAdEligibleNow(): boolean {
  return Capacitor.getPlatform() === 'ios' && !qaLocalEntitlementRepository.hasEntitlement('AD_FREE')
}

/** 対象画面のスクロール領域/固定ボタンの下に確保すべき余白のCSS calc()式。非対象なら'0px'。 */
export function getBannerAdBottomSpace(): string {
  if (!isBannerAdEligibleNow()) return '0px'
  return `calc(${ESTIMATED_BANNER_HEIGHT_PX}px + env(safe-area-inset-bottom))`
}
