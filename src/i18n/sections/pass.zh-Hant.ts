import type { PassDict } from './pass'

export const passZhHant: PassDict = {
  paywall: {
    campaignBadge: (daysLeft) => `上線紀念價 · 上線後1個月限定（剩餘${daysLeft}天）`,
    oneTimePriceSuffix: '一次性買斷',
    standardPriceStrike: (standardPriceText) => `原價 ${standardPriceText}`,
    campaignDiscountLine: (standardPriceText, discountAmountText) =>
      `上線紀念活動中，原價 ${standardPriceText} 現省 ${discountAmountText}`,
    notSubscriptionNotice: '這不是訂閱服務。只需支付一次，即可永久使用。',
    priceShownAtPurchaseNotice: '價格將在 App Store 內以您所在地區的貨幣顯示。',
    foundersTitleNotice: '現在購買即可永久獲得「初代Dopagaki」稱號',
    benefits: [
      {
        title: '最多8人建立「好友對戰」房間',
        description:
          '可以無限次建立只有好友才能加入的專屬房間。一次性好友對戰連結已不復存在——與好友對戰現已成為這個模式獨有的特別體驗。',
      },
      { title: '好友加入永遠免費', description: '任何好友都可以免費、無限次加入並參與你建立的房間對戰。' },
      { title: 'HEART無限', description: '無需擔心DOPA RUSH/ENDLESS的挑戰次數，隨時想玩就玩。' },
      { title: '隱藏廣告', description: '橫幅廣告與插頁廣告將完全不再顯示。' },
      { title: '完整保存歷史記錄', description: '可以不限筆數地查看Challenge與World Battle的全部歷史記錄。' },
      { title: '詳細數據分析', description: '可使用世界對戰平均表現等PASS專屬的詳細分析頁面。' },
      { title: '雲端存檔 / Web-iPhone同步', description: '未來將支援多裝置間的資料共享。' },
      { title: '個人檔案強化', description: '個人檔案頁面將變為PASS專屬外觀，更加精緻。' },
      { title: '顯示多個稱號', description: '除了目前裝備的稱號外，還可以額外展示最多3個喜愛的稱號。' },
      { title: 'PASS專屬徽章與裝飾', description: '獲得只有DOPA PASS擁有者才能擁有的特別外觀。' },
    ],
    purchaseErrorQaFallback: '購買未能完成（QA）',
    purchaseFailureMessage: (reason) => {
      const suffix = `（代碼：${reason}）`
      switch (reason) {
        case 'account_token_unavailable':
          return `購買準備失敗。請確認網路連線後再試一次${suffix}`
        case 'native_purchase_failed':
          return `購買處理失敗。請再試一次${suffix}`
        case 'sign_in_required':
          return `確認先前的購買需要先登入。請在個人檔案頁面登入後，再嘗試下方的「還原購買」${suffix}`
        case 'network_error':
        case 'apple_lookup_failed':
        case 'not_configured':
        case 'identity_deleted':
        case 'token_mismatch':
          return `確認購買時發生網路錯誤。請稍後再嘗試下方的「還原購買」${suffix}`
        case 'sandbox_not_allowed':
          return `此次購買被判定為Apple Sandbox環境產生的購買，在目前設定下無法確認，需要開發端檢查設定${suffix}`
        case 'internal_error':
          return `確認購買過程中伺服器端發生問題，需要開發端檢查設定。也請稍後再嘗試下方的「還原購買」${suffix}`
        default:
          return `購買未能完成。請稍後再嘗試「還原購買」${suffix}`
      }
    },
    restoreFailureMessage: (reason) => `還原失敗，請再試一次（代碼：${reason}）`,
    restoreSuccess: '已還原購買資訊',
    restoreNotFound: '找不到可還原的購買資訊',
    purchaseButtonBusy: '處理中…',
    purchaseButtonReal: (priceText) => `以 ${priceText} 購買`,
    purchaseButtonQa: (priceText) => `以 ${priceText} 購買（QA）`,
    restoreButtonLabel: '還原購買資訊',
    qaPurchaseNotice: '※ 這是Preview環境下的QA測試購買，不會產生實際扣款（iOS應用程式中為真實的App Store付款）。',
    iosOnlyNotice: '目前DOPA PASS僅可透過iOS應用程式購買',
    openAppStoreButton: '在App Store開啟Dopagaki',
  },
  analytics: {
    screenTitle: 'DOPA PASS 詳細數據分析',
    scopeNotice: '※ 目前僅統計世界對戰的數據',
    battleRecordHeading: '世界對戰 戰績',
    wins: '勝利',
    losses: '失敗',
    draws: '平局',
    currentStreak: '目前連勝',
    maxStreak: '最大連勝',
    avgPerformanceHeading: (sampleSize) => `平均表現（最近${sampleSize}場）`,
    avgFinalDopaPercent: '平均 最終DOPA%',
    avgBaseDopaPercent: '平均 基礎DOPA%',
    avgAccuracy: '平均 正確率',
    avgMaxCombo: '平均 最大COMBO',
    avgReactionSpeed: '平均 反應速度',
    decidedByHeading: '依決勝方式統計的勝場數',
    decidedByLabels: {
      finalDopaPercent: '最終DOPA%',
      baseDopaPercent: '基礎DOPA%',
      accuracy: '正確率',
      maxCombo: '最大COMBO',
      medianCorrectReactionMs: '反應速度',
      exactTie: '完全同值（DRAW）',
    },
    winsCountLine: (value) => `${value}場勝利`,
    noRecordsYet: '目前沒有可供統計的世界對戰記錄',
    upcomingDataHeading: '未來將新增的數據（目前尚未記錄）',
    upcomingDataBody: 'DOPA RUSH/ENDLESS的每場歷史記錄，以及World Battle依對手區分的歷史記錄，目前尚未被記錄。',
  },
}
