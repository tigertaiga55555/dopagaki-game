import { authFetch } from '../auth/deviceAuthClient'
import { getApiOrigin } from '../config/apiOrigin'
import { getCurrentPassPrice, getEffectiveReleaseAtMs, isLaunchCampaignActive } from '../config/dopaPassConfig'
import { trackPassPurchaseSuccess } from '../utils/analytics'
import { applyServerPassState, deriveEntitlements, qaLocalEntitlementRepository } from './entitlementRepository'
import type { PassProduct, PaymentAdapter, PurchaseResult, RestoreResult } from './paymentAdapter'
import type { EntitlementKey } from '../types'

/**
 * [Phase10] DOPA PASS実決済（Apple IAP, StoreKit2）: PaymentAdapterの実プロバイダ実装。
 * qaPaymentAdapter.ts（Preview/Web専用のQA偽購入）とは排他——どちらを使うかは
 * payment/selectPaymentAdapter.tsがネイティブ(iOS)かどうかだけで振り分け、本番の
 * ネイティブビルドでこちらが選ばれなかった経路は存在しない。
 *
 * サーバー側（worker/appleIap.ts、Phase4で実装・テスト済み、ここでは一切変更しない）の
 * 既存契約をそのまま使うだけ:
 * - GET /api/iap/app-account-token → { appAccountToken }（このplayerId/accountIdから
 *   決定的に導出されたUUID。StoreKit2のpurchase()へそのまま渡す）
 * - POST /api/iap/verify { transactionId } → サーバー自身がApple App Store Server APIへ
 *   直接問い合わせて検証する（クライアントが送るのはtransactionIdだけで十分——
 *   JWSの中身や金額をクライアントから信用しない設計）。
 * - 復元(restorePurchases)も全く同じエンドポイントを使う——「過去に検証成功した
 *   transactionIdをもう一度送るだけ」で、サーバー側はalreadyProcessed:trueを
 *   返すだけの冪等な操作（worker/index.ts handleVerifyIapPurchaseのコメント参照）。
 */
export const DOPA_PASS_APPLE_PRODUCT_ID = 'com.yugonakai.dopagakigame.dopapass' // worker/appleIap.ts DOPA_PASS_PRODUCT_IDと同じ値（クロスチェックテストあり）

async function getAppAccountToken(): Promise<string | null> {
  try {
    const res = await authFetch(`${getApiOrigin()}/api/iap/app-account-token`)
    if (!res.ok) return null
    const body = (await res.json()) as { ok: boolean; appAccountToken?: string }
    return body.ok && body.appAccountToken ? body.appAccountToken : null
  } catch {
    return null
  }
}

type VerifyApiResult = { ok: true; alreadyProcessed: boolean } | { ok: false; error: string }

async function verifyTransactionWithServer(transactionId: string): Promise<VerifyApiResult> {
  try {
    const res = await authFetch(`${getApiOrigin()}/api/iap/verify`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ transactionId }),
    })
    const body = (await res.json().catch(() => null)) as { ok: boolean; alreadyProcessed?: boolean; error?: string } | null
    if (!body || !body.ok) return { ok: false, error: body?.error ?? 'network_error' }
    return { ok: true, alreadyProcessed: body.alreadyProcessed === true }
  } catch {
    return { ok: false, error: 'network_error' }
  }
}

/** /api/me/stateからサーバー権威のDOPA PASS状態を読み、既存のローカルentitlementキャッシュへ反映する。 */
async function syncPassStateFromServer(): Promise<void> {
  try {
    const res = await authFetch(`${getApiOrigin()}/api/me/state`)
    if (!res.ok) return
    const body = (await res.json()) as { ok: boolean; pass?: { owned: boolean; grantedAt: number | null; isLaunchCampaignPurchaser: boolean } }
    if (body.ok && body.pass) applyServerPassState(body.pass)
  } catch {
    // 同期に失敗しても購入/復元の成否自体には影響しない（次回起動時に再試行される）。
  }
}

export const applePaymentAdapter: PaymentAdapter = {
  async getProducts(): Promise<PassProduct[]> {
    const now = Date.now()
    const releaseAt = getEffectiveReleaseAtMs()
    const fallback: PassProduct = {
      id: 'dopa_pass',
      priceYen: getCurrentPassPrice(now, releaseAt),
      isLaunchCampaign: isLaunchCampaignActive(now, releaseAt),
    }
    try {
      const { NativePurchases } = await import('@capgo/native-purchases')
      const { product } = await NativePurchases.getProduct({ productIdentifier: DOPA_PASS_APPLE_PRODUCT_ID })
      return [{ ...fallback, displayPrice: product.priceString }]
    } catch {
      return [fallback]
    }
  },

  async startPurchase(productId: string): Promise<PurchaseResult> {
    if (productId !== 'dopa_pass') return { ok: false, reason: 'error' }

    const appAccountToken = await getAppAccountToken()
    if (!appAccountToken) return { ok: false, reason: 'error' }

    let transactionId: string
    try {
      const { NativePurchases } = await import('@capgo/native-purchases')
      const transaction = await NativePurchases.purchaseProduct({ productIdentifier: DOPA_PASS_APPLE_PRODUCT_ID, appAccountToken })
      transactionId = transaction.transactionId
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      return { ok: false, reason: /cancel/i.test(message) ? 'cancelled' : 'error' }
    }

    const verifyResult = await verifyTransactionWithServer(transactionId)
    if (!verifyResult.ok) return { ok: false, reason: 'error' }

    await syncPassStateFromServer()
    trackPassPurchaseSuccess()
    return { ok: true }
  },

  async restorePurchases(): Promise<RestoreResult> {
    try {
      const { NativePurchases } = await import('@capgo/native-purchases')
      const { purchases } = await NativePurchases.getPurchases({ onlyCurrentEntitlements: true })
      const ownTransactions = purchases.filter((p) => p.productIdentifier === DOPA_PASS_APPLE_PRODUCT_ID)

      let restoredCount = 0
      for (const purchase of ownTransactions) {
        const result = await verifyTransactionWithServer(purchase.transactionId)
        if (result.ok) restoredCount += 1
      }

      await syncPassStateFromServer()
      return { ok: true, restoredCount }
    } catch {
      return { ok: false, reason: 'error' }
    }
  },

  async getEntitlements(): Promise<EntitlementKey[]> {
    await syncPassStateFromServer()
    return deriveEntitlements(qaLocalEntitlementRepository.getPassState())
  },
}
