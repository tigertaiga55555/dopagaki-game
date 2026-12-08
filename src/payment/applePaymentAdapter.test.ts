import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * [Phase10] DOPA PASS実決済（Apple IAP）: applePaymentAdapter.tsのクライアント側
 * オーケストレーションを検証する。worker/appleIap.ts（サーバー側の実際の検証ロジック）
 * は変更していないため、ここではそのエンドポイント群をfetchモックで模擬するだけで
 * 十分（実際のサーバー契約はappleIap.test.ts/index.test.tsで既に検証済み）。
 * @capgo/native-purchasesのNativePurchasesもvi.mockで差し替える。
 */

const getProductMock = vi.fn()
const purchaseProductMock = vi.fn()
const getPurchasesMock = vi.fn()

vi.mock('@capgo/native-purchases', () => ({
  NativePurchases: {
    getProduct: (...args: unknown[]) => getProductMock(...args),
    purchaseProduct: (...args: unknown[]) => purchaseProductMock(...args),
    getPurchases: (...args: unknown[]) => getPurchasesMock(...args),
  },
}))

function installFakeLocalStorage(): void {
  const store = new Map<string, string>()
  globalThis.localStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value))
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => store.clear(),
    key: (index: number) => [...store.keys()][index] ?? null,
    get length() {
      return store.size
    },
  }
}

function installFakeWindow(): void {
  ;(globalThis as unknown as { window: unknown }).window = { location: { origin: 'https://example.com' } }
}

function jsonResponse(status: number, body: unknown): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as unknown as Response
}

describe('applePaymentAdapter (DOPA PASS実決済: StoreKit2 purchaseProduct/restorePurchases)', () => {
  let fetchImpl: (url: string, init?: RequestInit) => Promise<Response>

  beforeEach(() => {
    installFakeLocalStorage()
    installFakeWindow()
    getProductMock.mockReset()
    purchaseProductMock.mockReset()
    getPurchasesMock.mockReset()
    fetchImpl = async () => jsonResponse(503, { ok: false, error: 'not_configured' })
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => fetchImpl(url, init))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('getProducts: StoreKitから取得できた場合、displayPriceとしてpriceStringを返す', async () => {
    getProductMock.mockResolvedValue({ product: { priceString: '¥1,980', price: 1980, currencyCode: 'JPY' } })
    const { applePaymentAdapter } = await import('./applePaymentAdapter')
    const products = await applePaymentAdapter.getProducts()
    expect(products).toHaveLength(1)
    expect(products[0].displayPrice).toBe('¥1,980')
    expect(getProductMock).toHaveBeenCalledWith({ productIdentifier: 'com.yugonakai.dopagakigame.dopapass' })
  })

  it('getProducts: StoreKit取得失敗時はdisplayPriceを含めない(既存のconfig見積もりへフォールバック)', async () => {
    getProductMock.mockRejectedValue(new Error('PRODUCT_NOT_FOUND'))
    const { applePaymentAdapter } = await import('./applePaymentAdapter')
    const products = await applePaymentAdapter.getProducts()
    expect(products).toHaveLength(1)
    expect(products[0].displayPrice).toBeUndefined()
    expect(typeof products[0].priceYen).toBe('number')
  })

  it('startPurchase: appAccountTokenが取得できない場合はaccount_token_unavailableを返す(StoreKitは一切呼ばない)', async () => {
    fetchImpl = async (url) => {
      if (url.includes('/api/iap/app-account-token')) return jsonResponse(401, { ok: false, error: 'unauthorized' })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    const { applePaymentAdapter } = await import('./applePaymentAdapter')
    const result = await applePaymentAdapter.startPurchase('dopa_pass')
    expect(result).toEqual({ ok: false, reason: 'account_token_unavailable' })
    expect(purchaseProductMock).not.toHaveBeenCalled()
  })

  it('startPurchase: ユーザーがキャンセルした場合はcancelledを返す', async () => {
    fetchImpl = async (url) => {
      if (url.includes('/api/iap/app-account-token')) return jsonResponse(200, { ok: true, appAccountToken: 'uuid-1' })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    purchaseProductMock.mockRejectedValue(new Error('User Canceled the purchase'))
    const { applePaymentAdapter } = await import('./applePaymentAdapter')
    const result = await applePaymentAdapter.startPurchase('dopa_pass')
    expect(result).toEqual({ ok: false, reason: 'cancelled' })
  })

  it('startPurchase: 成功時はappAccountTokenをStoreKitへ渡し、transactionIdをサーバーへ送って検証し、/api/me/stateの結果をローカルentitlementへ反映する', async () => {
    const calls: { url: string; body?: string }[] = []
    fetchImpl = async (url, init) => {
      calls.push({ url, body: init?.body as string | undefined })
      if (url.includes('/api/iap/app-account-token')) return jsonResponse(200, { ok: true, appAccountToken: 'uuid-1' })
      if (url.includes('/api/iap/verify')) return jsonResponse(200, { ok: true, alreadyProcessed: false })
      if (url.includes('/api/me/state')) return jsonResponse(200, { ok: true, pass: { owned: true, grantedAt: 123, isLaunchCampaignPurchaser: true }, heart: {} })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    purchaseProductMock.mockResolvedValue({ transactionId: 'txn-abc' })

    const { applePaymentAdapter } = await import('./applePaymentAdapter')
    const { qaLocalEntitlementRepository } = await import('./entitlementRepository')

    const result = await applePaymentAdapter.startPurchase('dopa_pass')
    expect(result).toEqual({ ok: true })
    expect(purchaseProductMock).toHaveBeenCalledWith({ productIdentifier: 'com.yugonakai.dopagakigame.dopapass', appAccountToken: 'uuid-1' })

    const verifyCall = calls.find((c) => c.url.includes('/api/iap/verify'))
    expect(JSON.parse(verifyCall!.body!)).toEqual({ transactionId: 'txn-abc' })

    // サーバーの実際の状態がローカルentitlementキャッシュへ反映され、既存のUI(hasEntitlement)がそのまま使える。
    expect(qaLocalEntitlementRepository.hasEntitlement('DOPA_PASS')).toBe(true)
    expect(qaLocalEntitlementRepository.getPassState()).toEqual({ owned: true, grantedAt: 123, isLaunchCampaignPurchaser: true })
  })

  it('startPurchase: サーバー検証が失敗した場合は具体的な理由をそのまま返す(StoreKit上は購入が完了していても、ローカルentitlementは反映しない)', async () => {
    fetchImpl = async (url) => {
      if (url.includes('/api/iap/app-account-token')) return jsonResponse(200, { ok: true, appAccountToken: 'uuid-1' })
      if (url.includes('/api/iap/verify')) return jsonResponse(400, { ok: false, error: 'wrong_bundle' })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    purchaseProductMock.mockResolvedValue({ transactionId: 'txn-abc' })
    const { applePaymentAdapter } = await import('./applePaymentAdapter')
    const { qaLocalEntitlementRepository } = await import('./entitlementRepository')
    const result = await applePaymentAdapter.startPurchase('dopa_pass')
    expect(result).toEqual({ ok: false, reason: 'wrong_bundle' })
    expect(qaLocalEntitlementRepository.hasEntitlement('DOPA_PASS')).toBe(false)
  })

  it('startPurchase: サーバーから未知の理由文字列が来た場合はerrorへ安全にフォールバックする', async () => {
    fetchImpl = async (url) => {
      if (url.includes('/api/iap/app-account-token')) return jsonResponse(200, { ok: true, appAccountToken: 'uuid-1' })
      if (url.includes('/api/iap/verify')) return jsonResponse(400, { ok: false, error: 'some_future_server_only_reason' })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    purchaseProductMock.mockResolvedValue({ transactionId: 'txn-abc' })
    const { applePaymentAdapter } = await import('./applePaymentAdapter')
    const result = await applePaymentAdapter.startPurchase('dopa_pass')
    expect(result).toEqual({ ok: false, reason: 'error' })
  })

  it('startPurchase: サーバーとの通信自体が失敗した場合はnetwork_errorを返す', async () => {
    fetchImpl = async (url) => {
      if (url.includes('/api/iap/app-account-token')) return jsonResponse(200, { ok: true, appAccountToken: 'uuid-1' })
      if (url.includes('/api/iap/verify')) throw new Error('offline')
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    purchaseProductMock.mockResolvedValue({ transactionId: 'txn-abc' })
    const { applePaymentAdapter } = await import('./applePaymentAdapter')
    const result = await applePaymentAdapter.startPurchase('dopa_pass')
    expect(result).toEqual({ ok: false, reason: 'network_error' })
  })

  it('restorePurchases: 対象プロダクト以外のtransactionは無視し、対象分だけ検証してrestoredCountを返す', async () => {
    const verifiedTransactionIds: string[] = []
    fetchImpl = async (url, init) => {
      if (url.includes('/api/iap/verify')) {
        const body = JSON.parse(init!.body as string) as { transactionId: string }
        verifiedTransactionIds.push(body.transactionId)
        return jsonResponse(200, { ok: true, alreadyProcessed: false })
      }
      if (url.includes('/api/me/state')) return jsonResponse(200, { ok: true, pass: { owned: true, grantedAt: 1, isLaunchCampaignPurchaser: false }, heart: {} })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    getPurchasesMock.mockResolvedValue({
      purchases: [
        { transactionId: 'txn-1', productIdentifier: 'com.yugonakai.dopagakigame.dopapass' },
        { transactionId: 'txn-2', productIdentifier: 'com.yugonakai.dopagakigame.dopapass' },
        { transactionId: 'txn-other', productIdentifier: 'some.other.product' },
      ],
    })

    const { applePaymentAdapter } = await import('./applePaymentAdapter')
    const result = await applePaymentAdapter.restorePurchases()
    expect(result).toEqual({ ok: true, restoredCount: 2 })
    expect(verifiedTransactionIds.sort()).toEqual(['txn-1', 'txn-2'])
  })

  it('restorePurchases: 復元できる購入が無ければrestoredCount:0を返す', async () => {
    getPurchasesMock.mockResolvedValue({ purchases: [] })
    const { applePaymentAdapter } = await import('./applePaymentAdapter')
    const result = await applePaymentAdapter.restorePurchases()
    expect(result).toEqual({ ok: true, restoredCount: 0 })
  })

  it('restorePurchases: ネイティブ側が例外を投げた場合はnative_purchase_failedを返す', async () => {
    getPurchasesMock.mockRejectedValue(new Error('billing unavailable'))
    const { applePaymentAdapter } = await import('./applePaymentAdapter')
    const result = await applePaymentAdapter.restorePurchases()
    expect(result).toEqual({ ok: false, reason: 'native_purchase_failed' })
  })

  it('restorePurchases: 対象transactionの検証が全件失敗した場合、その理由をそのまま返す(ok:trueでrestoredCount:0を返して握りつぶさない)', async () => {
    fetchImpl = async (url) => {
      if (url.includes('/api/iap/verify')) return jsonResponse(400, { ok: false, error: 'apple_lookup_failed' })
      return jsonResponse(503, { ok: false, error: 'not_configured' })
    }
    getPurchasesMock.mockResolvedValue({
      purchases: [{ transactionId: 'txn-1', productIdentifier: 'com.yugonakai.dopagakigame.dopapass' }],
    })
    const { applePaymentAdapter } = await import('./applePaymentAdapter')
    const result = await applePaymentAdapter.restorePurchases()
    expect(result).toEqual({ ok: false, reason: 'apple_lookup_failed' })
  })
})

describe('applePaymentAdapter / worker/appleIap.ts: 商品IDのクロスチェック', () => {
  it('クライアント側の商品IDは、サーバー側の検証が期待する商品IDと完全に一致する', async () => {
    const { DOPA_PASS_APPLE_PRODUCT_ID } = await import('./applePaymentAdapter')
    const { DOPA_PASS_PRODUCT_ID } = await import('../worker/appleIap')
    expect(DOPA_PASS_APPLE_PRODUCT_ID).toBe(DOPA_PASS_PRODUCT_ID)
  })
})
