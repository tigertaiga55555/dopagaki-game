import type { PassDict } from './pass'

export const passJa: PassDict = {
  paywall: {
    campaignBadge: (daysLeft) => `発売記念価格・リリースから1か月限定（残り${daysLeft}日）`,
    oneTimePriceSuffix: '買い切り',
    standardPriceStrike: (standardPriceText) => `通常価格${standardPriceText}`,
    campaignDiscountLine: (standardPriceText, discountAmountText) =>
      `通常価格${standardPriceText}から${discountAmountText}引きの発売キャンペーン中です`,
    notSubscriptionNotice: 'サブスクリプションではありません。1回のお支払いで永久にご利用いただけます。',
    priceShownAtPurchaseNotice: '価格はApp Store内でお客様の地域の通貨にて表示されます。',
    foundersTitleNotice: '今購入すると「初代ドパガキ」Titleが永久に付与されます',
    benefits: [
      {
        title: '最大8人で「友達と対戦」を作れる',
        description:
          '友達だけで集まれる専用ルームを、何度でも作成できます。単発のフレンド対戦URLはもう存在しません——友達との対戦はこのモードだけの特別な体験です。',
      },
      { title: '友達の参加はいつでも無料', description: 'あなたが作ったルームに、友達は誰でも無料で何度でも参加・対戦できます。' },
      { title: 'Heart無制限', description: 'DOPA RUSH/ENDLESSの挑戦回数を気にせず、いつでもプレイできます。' },
      { title: '広告非表示', description: 'バナー・インタースティシャル広告が一切表示されなくなります。' },
      { title: '履歴を完全保存', description: 'Challenge・World Battleの全履歴を、件数制限なく確認できます。' },
      { title: '詳細分析', description: '世界対戦の平均パフォーマンス等、PASS限定の詳細分析画面が使えます。' },
      { title: 'クラウド保存 / Web-iPhone同期', description: '将来、複数端末でのデータ共有に対応予定です。' },
      { title: 'Profile強化', description: 'プロフィール画面がPASS専用の見た目で強化されます。' },
      { title: '複数Titleを表示', description: '装備中Titleに加えて、お気に入りTitleを最大3個まで表示できます。' },
      { title: 'PASS限定バッジ・装飾', description: 'DOPA PASS所有者だけの特別な見た目が手に入ります。' },
    ],
    purchaseErrorQaFallback: '購入を完了できませんでした（QA）',
    purchaseFailureMessage: (reason) => {
      const suffix = `（コード: ${reason}）`
      switch (reason) {
        case 'account_token_unavailable':
          return `購入準備に失敗しました。通信状態を確認してもう一度お試しください${suffix}`
        case 'native_purchase_failed':
          return `購入処理に失敗しました。もう一度お試しください${suffix}`
        case 'sign_in_required':
          return `以前のご購入の確認にはサインインが必要です。プロフィール画面でサインイン後、下の「購入情報を復元」をお試しください${suffix}`
        case 'network_error':
        case 'apple_lookup_failed':
        case 'not_configured':
        case 'identity_deleted':
        case 'token_mismatch':
          return `購入の確認中に通信エラーが発生しました。少し時間を置いて、下の「購入情報を復元」をお試しください${suffix}`
        case 'sandbox_not_allowed':
          return `この購入はApple Sandbox環境のものと判定され、現在の設定では確認できませんでした。開発側の設定確認が必要です${suffix}`
        case 'internal_error':
          return `購入の確認処理中にサーバー側で問題が発生しました。開発側の設定確認が必要です。少し時間を置いて、下の「購入情報を復元」もお試しください${suffix}`
        default:
          return `購入を完了できませんでした。しばらくしてから「購入情報を復元」をお試しください${suffix}`
      }
    },
    restoreFailureMessage: (reason) => `復元に失敗しました。もう一度お試しください（コード: ${reason}）`,
    restoreSuccess: '購入情報を復元しました',
    restoreNotFound: '復元できる購入情報が見つかりませんでした',
    purchaseButtonBusy: '処理中…',
    purchaseButtonReal: (priceText) => `${priceText} で購入`,
    purchaseButtonQa: (priceText) => `${priceText} で購入（QA）`,
    restoreButtonLabel: '購入情報を復元',
    qaPurchaseNotice: '※ Previewの検証用QA購入です。実際の決済は発生しません（iOSアプリでは実際のApp Store決済になります）。',
    iosOnlyNotice: '現在、DOPA PASSのご購入はiOSアプリからのみご利用いただけます',
    openAppStoreButton: 'App Storeでドパガキを開く',
  },
  analytics: {
    screenTitle: 'DOPA PASS 詳細分析',
    scopeNotice: '※ 現時点では世界対戦のデータのみ集計対象です',
    battleRecordHeading: '世界対戦 戦績',
    wins: '勝利',
    losses: '敗北',
    draws: '引き分け',
    currentStreak: '現在の連勝',
    maxStreak: '最大連勝',
    avgPerformanceHeading: (sampleSize) => `平均パフォーマンス（直近${sampleSize}戦）`,
    avgFinalDopaPercent: '平均 最終DOPA%',
    avgBaseDopaPercent: '平均 基礎DOPA%',
    avgAccuracy: '平均 正答率',
    avgMaxCombo: '平均 最大COMBO',
    avgReactionSpeed: '平均 反応速度',
    decidedByHeading: '決着理由別勝利数',
    decidedByLabels: {
      finalDopaPercent: '最終DOPA%',
      baseDopaPercent: '基礎DOPA%',
      accuracy: '正答率',
      maxCombo: '最大COMBO',
      medianCorrectReactionMs: '反応速度',
      exactTie: '完全同値（DRAW）',
    },
    winsCountLine: (value) => `${value}勝`,
    noRecordsYet: 'まだ集計できる世界対戦の記録がありません',
    upcomingDataHeading: '今後追加予定のデータ（現在は未記録）',
    upcomingDataBody: 'DOPA RUSH/ENDLESSの1回ごとの履歴、World Battleの対戦相手ごとの履歴は、現時点ではまだ記録されていません。',
  },
}
