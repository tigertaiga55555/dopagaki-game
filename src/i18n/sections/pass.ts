import type { PurchaseFailureReason } from '../../payment/paymentAdapter'

/**
 * [多言語対応ラウンド] PassPaywallScreen.tsx / PassAnalyticsScreen.tsx（DOPA PASS購入画面・
 * PASS限定詳細分析画面）が使う全文言。
 *
 * - 価格文字列（StoreKitのdisplayPriceまたはconfig/dopaPassConfig.tsのフォールバック見積もり、
 *   既にJPY/ローカライズ済みの完成した文字列）は常にUI側で組み立て済みの引数として渡し、
 *   ここでは一切フォーマット・通貨変換をしない——各言語は受け取った文字列を文中の
 *   正しい位置に置くだけ。
 * - エラー/復元メッセージ末尾の「（コード: X）」のXはPurchaseFailureReasonの型安全な値
 *   そのもの（翻訳しない）。文の人間可読部分だけを言語ごとに翻訳する。
 */
export interface PassBenefit {
  title: string
  description: string
}

export interface PassDict {
  paywall: {
    /** 発売記念キャンペーンバッジ。残り日数は常に日単位(秒単位カウントダウンにしない)。 */
    campaignBadge: (daysLeft: number) => string
    /** 買い切り（非サブスクリプション）であることを示す価格横の短い語。 */
    oneTimePriceSuffix: string
    /**
     * 通常価格の取り消し線に添える文。standardPriceTextは呼び出し側で既に
     * 「¥1,980」等の形にフォーマット済みの文字列（ここでは一切整形しない）。
     */
    standardPriceStrike: (standardPriceText: string) => string
    /**
     * キャンペーン自体の説明文。standardPriceTextは通常価格、discountAmountTextは
     * 割引額——両方呼び出し側で整形済みの文字列。実際の課金額(priceText)には触れない。
     */
    campaignDiscountLine: (standardPriceText: string, discountAmountText: string) => string
    /** サブスクリプションではなく買い切りであることの明示。 */
    notSubscriptionNotice: string
    /**
     * [海外向け名称ラウンド] Web版でStoreKitの実価格(現地通貨)を取得できず、かつ表示言語が
     * 日本語以外の場合に、固定の円価格の代わりに表示する文言(「価格はApp内で表示されます」
     * 等)。日本語は既存どおり円建ての目安価格をそのまま表示し続けるため、この文言は使わない。
     */
    priceShownAtPurchaseNotice: string
    /** キャンペーン中購入で「初代ドパガキ」Titleが付与される旨の案内。 */
    foundersTitleNotice: string
    /** ベネフィット一覧。日本語原文と同じ件数・同じ順序を維持する。 */
    benefits: readonly PassBenefit[]
    /** 購入失敗時、実価格取得前(QA)の簡易フォールバック文言。 */
    purchaseErrorQaFallback: string
    /** 購入失敗の理由別メッセージ。文末に理由コードを含む完全な1文を返す。 */
    purchaseFailureMessage: (reason: PurchaseFailureReason) => string
    /** 復元失敗メッセージ。文末に理由コードを含む完全な1文を返す。 */
    restoreFailureMessage: (reason: PurchaseFailureReason) => string
    restoreSuccess: string
    restoreNotFound: string
    purchaseButtonBusy: string
    /** 実価格が取れている場合の購入ボタン文言。priceTextは完成済みの価格文字列。 */
    purchaseButtonReal: (priceText: string) => string
    /** 実価格が取れていない場合(QA)の購入ボタン文言。 */
    purchaseButtonQa: (priceText: string) => string
    restoreButtonLabel: string
    /** QA購入であることの注記（実決済は発生しない旨）。 */
    qaPurchaseNotice: string
    /** Web等、実購入不可の環境での案内。 */
    iosOnlyNotice: string
    openAppStoreButton: string
  }
  analytics: {
    screenTitle: string
    /** 現時点で世界対戦データのみが集計対象であることの注記。 */
    scopeNotice: string
    battleRecordHeading: string
    wins: string
    losses: string
    draws: string
    currentStreak: string
    maxStreak: string
    /** 平均パフォーマンスの見出し。sampleSizeは集計対象の対戦数。 */
    avgPerformanceHeading: (sampleSize: number) => string
    avgFinalDopaPercent: string
    avgBaseDopaPercent: string
    avgAccuracy: string
    avgMaxCombo: string
    avgReactionSpeed: string
    decidedByHeading: string
    /** 決着理由(DECIDED_BY_LABELのキー)別ラベル。 */
    decidedByLabels: {
      finalDopaPercent: string
      baseDopaPercent: string
      accuracy: string
      maxCombo: string
      medianCorrectReactionMs: string
      exactTie: string
    }
    /** 決着理由別勝利数の行。valueは勝利数。「{value}勝」等、完全な1文/1語として返す。 */
    winsCountLine: (value: number) => string
    noRecordsYet: string
    upcomingDataHeading: string
    upcomingDataBody: string
  }
}
