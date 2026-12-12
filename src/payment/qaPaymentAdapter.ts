import { getCurrentPassPrice, getEffectiveReleaseAtMs, isLaunchCampaignActive } from '../config/dopaPassConfig'
import { deriveEntitlements, qaGrantDopaPass, qaLocalEntitlementRepository } from './entitlementRepository'
import { trackQaPassPurchaseSuccess } from '../utils/analytics'
import type { PassProduct, PaymentAdapter, PurchaseResult, RestoreResult } from './paymentAdapter'
import type { EntitlementKey } from '../types'

/**
 * 次フェーズ（DOPA PASS基盤ラウンド）: PaymentAdapterのQA専用実装。実決済プロバイダを
 * 一切選定・統合しない（ユーザー指示）——常に即成功し、ローカルのentitlementRepository
 * だけを更新する。UI/呼び出し元はPaymentAdapter型だけに依存するため、将来実プロバイダの
 * 実装へこのファイルを丸ごと差し替えるだけで済む。
 *
 * startPurchase成功は正式なpurchase_success（analytics.ts）では絶対に送らず、
 * 別名のqa_purchase_successだけを送る（実購入ファネル指標の汚染を防ぐ、ユーザー指示）。
 */
export const qaPaymentAdapter: PaymentAdapter = {
  async getProducts(): Promise<PassProduct[]> {
    const now = Date.now()
    const releaseAt = getEffectiveReleaseAtMs()
    return [
      {
        id: 'dopa_pass',
        priceYen: getCurrentPassPrice(now, releaseAt),
        isLaunchCampaign: isLaunchCampaignActive(now, releaseAt),
      },
    ]
  },

  async startPurchase(productId: string): Promise<PurchaseResult> {
    // [本番公開ラウンド] このQA購入は無料でローカルentitlementを即付与するだけ
    // （実決済なし）——Preview/開発中限定の前提だった（本ファイル冒頭コメント参照）。
    // Web版Ver.6が一般公開される今、__DOPAGAKI_PREVIEW_ENABLED__がfalse（本番ビルド）
    // の間はこの経路自体を無効化し、一般ユーザーが無料でDOPA PASSを取得できる穴を閉じる。
    if (!__DOPAGAKI_PREVIEW_ENABLED__) return { ok: false, reason: 'not_configured' }
    if (productId !== 'dopa_pass') return { ok: false, reason: 'error' }
    const now = Date.now()
    const releaseAt = getEffectiveReleaseAtMs()
    const isCampaignPurchaser = isLaunchCampaignActive(now, releaseAt)
    qaGrantDopaPass(now, isCampaignPurchaser)
    trackQaPassPurchaseSuccess()
    return { ok: true }
  },

  async restorePurchases(): Promise<RestoreResult> {
    // QA実装はサーバー側の購入記録を持たない（localStorageの状態がそのまま唯一の記録）ため、何もしない。
    return { ok: true, restoredCount: 0 }
  },

  async getEntitlements(): Promise<EntitlementKey[]> {
    return deriveEntitlements(qaLocalEntitlementRepository.getPassState())
  },
}
