import type { EntitlementKey } from '../types'

/**
 * 次フェーズ（DOPA PASS基盤ラウンド）: UI・ゲームコアが実際の決済プロバイダ（Web決済、
 * 将来のApple IAP等）から隔離される唯一の境界。今回はどの実プロバイダも選定・統合しない
 * （ユーザー指示）——このインターフェースと、payment/qaPaymentAdapter.ts（QA専用実装、
 * Preview検証用）だけを用意する。将来実プロバイダを実装する際は、この同じ型を満たす
 * 新しいPaymentAdapterを1つ追加するだけで差し替えられる（UI・ゲームコア側は
 * PaymentAdapter型にしか依存しないため、具体的な実装クラスのimportを持たない）。
 */
export interface PassProduct {
  id: 'dopa_pass'
  priceYen: number
  isLaunchCampaign: boolean
  /**
   * [Phase10] StoreKit displayPrice配線: 実際のApp Storeから取得できた場合のみ、
   * 通貨記号込みのローカライズ済み価格文字列（例: "¥1,980"）。取得できない場合
   * （Web/Preview・ネイティブプラグイン失敗時）はundefined——呼び出し側はその場合
   * priceYenベースの既存の目安表示にフォールバックする（既存のPreview挙動を変えない）。
   * 非消耗型の買い切り商品にはAppleの自動キャンペーン価格機構が無いため、この値は
   * 常にApp Store Connectで設定された唯一の実売価格であり、isLaunchCampaignの
   * ローカル判定とは独立——表示価格の最終的な権威はこちらで、isLaunchCampaignは
   * バナー文言／初代ドパガキTitle付与対象の判定にのみ使う。
   */
  displayPrice?: string
}

/**
 * [post-QA統合ラウンド P0-1] 実機で「購入を完了できませんでした」しか出ず、どこで
 * 失敗したのか一切わからなかった問題への対応: worker/appleIap.ts VerifyPurchaseResultの
 * reason（サーバーが実際に判定した理由）＋クライアント側だけで起こり得る理由を、
 * 握りつぶさずにそのままUI・analyticsまで届ける唯一の型。新しい理由を追加する場合は
 * 必ずこのUnionとworker/appleIap.tsのVerifyPurchaseResult['reason']の両方を更新する
 * （applePaymentAdapter.test.tsのクロスチェックテストで乖離を検知する）。
 */
export type PurchaseFailureReason =
  | 'cancelled' // ユーザー自身がApple購入シートでキャンセルした
  | 'account_token_unavailable' // appAccountTokenの取得に失敗（StoreKitの購入シート自体を開いていない）
  | 'native_purchase_failed' // StoreKit側の購入処理自体が失敗（キャンセル以外のエラー）
  | 'network_error' // サーバーとの通信自体が失敗（サーバーからのreason応答を受け取れていない）
  // ここから下は worker/appleIap.ts VerifyPurchaseResult の reason と完全に一致させる:
  | 'apple_lookup_failed'
  | 'wrong_product'
  | 'wrong_bundle'
  | 'token_mismatch'
  | 'revoked'
  | 'not_configured'
  | 'identity_deleted'
  | 'restore_limit_reached'
  | 'sandbox_not_allowed'
  | 'sign_in_required'
  // [第2回post-QA統合ラウンド P0-2深掘り] こちらはVerifyPurchaseResult自身の理由ではなく、
  // worker/index.ts handleVerifyIapPurchaseがverifyAndGrantPurchase呼び出し自体の想定外の
  // 例外(署名鍵の形式不正等)を捕捉した場合に限って返す、ルートハンドラ発のreason。
  | 'internal_error'
  | 'error' // 上記のどれにも当たらない未知の理由（フォールバック）

export type PurchaseResult = { ok: true } | { ok: false; reason: PurchaseFailureReason }
export type RestoreResult = { ok: true; restoredCount: number } | { ok: false; reason: PurchaseFailureReason }

export interface PaymentAdapter {
  getProducts(): Promise<PassProduct[]>
  startPurchase(productId: string): Promise<PurchaseResult>
  restorePurchases(): Promise<RestoreResult>
  getEntitlements(): Promise<EntitlementKey[]>
}
