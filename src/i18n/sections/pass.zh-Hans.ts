import type { PassDict } from './pass'

export const passZhHans: PassDict = {
  paywall: {
    campaignBadge: (daysLeft) => `上线纪念价 · 上线后1个月限定（剩余${daysLeft}天）`,
    oneTimePriceSuffix: '一次性买断',
    standardPriceStrike: (standardPriceText) => `原价 ${standardPriceText}`,
    campaignDiscountLine: (standardPriceText, discountAmountText) =>
      `上线纪念活动中，原价 ${standardPriceText} 立减 ${discountAmountText}`,
    notSubscriptionNotice: '这不是订阅服务。只需支付一次，即可永久使用。',
    priceShownAtPurchaseNotice: '价格将在 App Store 内以您所在地区的货币显示。',
    foundersTitleNotice: '现在购买即可永久获得「初代Dopagaki」称号',
    benefits: [
      {
        title: '最多8人创建「好友对战」房间',
        description:
          '可以无限次创建只有好友才能加入的专属房间。一次性好友对战链接已不复存在——与好友对战现已成为这个模式独有的特别体验。',
      },
      { title: '好友加入始终免费', description: '任何好友都可以免费、无限次加入并参与你创建的房间对战。' },
      { title: 'HEART无限', description: '无需担心DOPA RUSH/ENDLESS的挑战次数，随时想玩就玩。' },
      { title: '隐藏广告', description: '横幅广告和插屏广告将完全不再显示。' },
      { title: '完整保存历史记录', description: '可以无条数限制地查看Challenge和World Battle的全部历史记录。' },
      { title: '详细数据分析', description: '可使用世界对战平均表现等PASS专属的详细分析页面。' },
      { title: '云存档 / Web-iPhone同步', description: '未来将支持多设备间的数据共享。' },
      { title: '个人资料强化', description: '个人资料页面将变为PASS专属外观，更加精致。' },
      { title: '显示多个称号', description: '除了当前装备的称号外，还可以额外展示最多3个喜爱的称号。' },
      { title: 'PASS专属徽章与装饰', description: '获得只有DOPA PASS所有者才能拥有的特别外观。' },
    ],
    purchaseErrorQaFallback: '购买未能完成（QA）',
    purchaseFailureMessage: (reason) => {
      const suffix = `（代码：${reason}）`
      switch (reason) {
        case 'account_token_unavailable':
          return `购买准备失败。请检查网络连接后重试${suffix}`
        case 'native_purchase_failed':
          return `购买处理失败。请重试${suffix}`
        case 'sign_in_required':
          return `确认以前的购买需要先登录。请在个人资料页面登录后，再尝试下方的「恢复购买」${suffix}`
        case 'network_error':
        case 'apple_lookup_failed':
        case 'not_configured':
        case 'identity_deleted':
        case 'token_mismatch':
          return `确认购买时发生网络错误。请稍后再尝试下方的「恢复购买」${suffix}`
        case 'sandbox_not_allowed':
          return `此次购买被判定为Apple Sandbox环境产生的购买，在当前设置下无法确认，需要开发方检查配置${suffix}`
        case 'internal_error':
          return `确认购买过程中服务器端发生了问题，需要开发方检查配置。也请稍后再尝试下方的「恢复购买」${suffix}`
        default:
          return `购买未能完成。请稍后再尝试「恢复购买」${suffix}`
      }
    },
    restoreFailureMessage: (reason) => `恢复失败，请重试（代码：${reason}）`,
    restoreSuccess: '已恢复购买信息',
    restoreNotFound: '未找到可恢复的购买信息',
    purchaseButtonBusy: '处理中…',
    purchaseButtonReal: (priceText) => `以 ${priceText} 购买`,
    purchaseButtonQa: (priceText) => `以 ${priceText} 购买（QA）`,
    restoreButtonLabel: '恢复购买信息',
    qaPurchaseNotice: '※ 这是Preview环境下的QA测试购买，不会产生实际扣费（iOS应用中为真实的App Store支付）。',
    iosOnlyNotice: '目前DOPA PASS仅可通过iOS应用购买',
    openAppStoreButton: '在App Store中打开Dopagaki',
  },
  analytics: {
    screenTitle: 'DOPA PASS 详细数据分析',
    scopeNotice: '※ 目前仅统计世界对战的数据',
    battleRecordHeading: '世界对战 战绩',
    wins: '胜利',
    losses: '失败',
    draws: '平局',
    currentStreak: '当前连胜',
    maxStreak: '最大连胜',
    avgPerformanceHeading: (sampleSize) => `平均表现（最近${sampleSize}场）`,
    avgFinalDopaPercent: '平均 最终DOPA%',
    avgBaseDopaPercent: '平均 基础DOPA%',
    avgAccuracy: '平均 正确率',
    avgMaxCombo: '平均 最大COMBO',
    avgReactionSpeed: '平均 反应速度',
    decidedByHeading: '按决胜方式统计的胜场数',
    decidedByLabels: {
      finalDopaPercent: '最终DOPA%',
      baseDopaPercent: '基础DOPA%',
      accuracy: '正确率',
      maxCombo: '最大COMBO',
      medianCorrectReactionMs: '反应速度',
      exactTie: '完全同值（DRAW）',
    },
    winsCountLine: (value) => `${value}场胜利`,
    noRecordsYet: '暂无可供统计的世界对战记录',
    upcomingDataHeading: '即将推出的数据（当前尚未记录）',
    upcomingDataBody: 'DOPA RUSH/ENDLESS的每场历史记录，以及World Battle按对手区分的历史记录，目前尚未被记录。',
  },
}
