import { Capacitor } from '@capacitor/core'
import { applePaymentAdapter } from './applePaymentAdapter'
import { qaPaymentAdapter } from './qaPaymentAdapter'
import type { PaymentAdapter } from './paymentAdapter'

/**
 * [Phase10] CEOの明示的な指示: 既存のQA用偽購入（qaPaymentAdapter.ts）を本番（ネイティブ
 * ビルド）で絶対に使わない。isNativePlatform()ではなくCapacitor.getPlatform() === 'ios'
 * で判定する（auth/nativeSignIn.tsと同じ理由——このプロジェクトのネイティブターゲットは
 * iOSのみ、android/は未追加）。Web/Previewは引き続きQA実装のまま（実StoreKitが存在
 * しない環境のため、既存のPreview検証手順を変えない）。
 */
export function selectPaymentAdapter(): PaymentAdapter {
  return Capacitor.getPlatform() === 'ios' ? applePaymentAdapter : qaPaymentAdapter
}
