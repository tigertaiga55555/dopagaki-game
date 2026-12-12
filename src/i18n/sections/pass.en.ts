import type { PassDict } from './pass'

export const passEn: PassDict = {
  paywall: {
    campaignBadge: (daysLeft) => `Launch price · Limited to the first month (${daysLeft} days left)`,
    oneTimePriceSuffix: 'one-time',
    standardPriceStrike: (standardPriceText) => `Regular price ${standardPriceText}`,
    campaignDiscountLine: (standardPriceText, discountAmountText) =>
      `Launch offer: ${discountAmountText} off the regular price of ${standardPriceText}`,
    notSubscriptionNotice: 'Not a subscription. Pay once and keep it forever.',
    priceShownAtPurchaseNotice: 'Price will be shown in your local currency in the App Store.',
    foundersTitleNotice: 'Buy now and get the "Original Dopagaki" Title, yours forever',
    benefits: [
      {
        title: 'Create "Battle with Friends" rooms for up to 8 players',
        description:
          'Make as many private rooms as you want for playing with just your friends. One-off friend-battle links are gone for good — playing with friends is now this mode\'s own special experience.',
      },
      { title: 'Friends always join for free', description: 'Anyone can join and play in a room you create, for free, as many times as they like.' },
      { title: 'Unlimited HEART', description: 'Play DOPA RUSH and ENDLESS as much as you want, with no limit on attempts.' },
      { title: 'No ads', description: 'Banner and interstitial ads disappear completely.' },
      { title: 'Full history, forever', description: 'See your entire Challenge and World Battle history, with no limit on how far back it goes.' },
      { title: 'Detailed analytics', description: 'Unlock the PASS-exclusive analytics screen, including your average World Battle performance and more.' },
      { title: 'Cloud save / Web-iPhone sync', description: 'Coming soon: share your data across multiple devices.' },
      { title: 'Enhanced profile', description: "Your profile screen gets a PASS-exclusive look." },
      { title: 'Show multiple Titles', description: 'Display up to 3 favorite Titles alongside your equipped one.' },
      { title: 'PASS-exclusive badge & styling', description: 'Get a special look reserved only for DOPA PASS owners.' },
    ],
    purchaseErrorQaFallback: "Couldn't complete the purchase (QA)",
    purchaseFailureMessage: (reason) => {
      const suffix = ` (code: ${reason})`
      switch (reason) {
        case 'account_token_unavailable':
          return `Couldn't prepare the purchase. Please check your connection and try again${suffix}`
        case 'native_purchase_failed':
          return `The purchase failed. Please try again${suffix}`
        case 'sign_in_required':
          return `Verifying a previous purchase requires signing in. Please sign in from the Profile screen, then try "Restore Purchases" below${suffix}`
        case 'network_error':
        case 'apple_lookup_failed':
        case 'not_configured':
        case 'identity_deleted':
        case 'token_mismatch':
          return `A network error occurred while verifying your purchase. Please wait a moment and try "Restore Purchases" below${suffix}`
        case 'sandbox_not_allowed':
          return `This purchase was identified as an Apple Sandbox purchase and couldn't be verified with the current settings. This needs a developer-side configuration check${suffix}`
        case 'internal_error':
          return `A server-side problem occurred while verifying your purchase. This needs a developer-side configuration check. Please also wait a moment and try "Restore Purchases" below${suffix}`
        default:
          return `Couldn't complete the purchase. Please wait a moment and try "Restore Purchases"${suffix}`
      }
    },
    restoreFailureMessage: (reason) => `Restore failed. Please try again (code: ${reason})`,
    restoreSuccess: 'Your purchase has been restored',
    restoreNotFound: 'No restorable purchase was found',
    purchaseButtonBusy: 'Processing…',
    purchaseButtonReal: (priceText) => `Buy for ${priceText}`,
    purchaseButtonQa: (priceText) => `Buy for ${priceText} (QA)`,
    restoreButtonLabel: 'Restore Purchases',
    qaPurchaseNotice: '* This is a QA test purchase for Preview only. No real payment will occur (the iOS app uses real App Store payments).',
    iosOnlyNotice: 'DOPA PASS can currently only be purchased from the iOS app',
    openAppStoreButton: 'Open Dopagaki on the App Store',
  },
  analytics: {
    screenTitle: 'DOPA PASS Analytics',
    scopeNotice: '* Only World Battle data is counted at this time',
    battleRecordHeading: 'World Battle Record',
    wins: 'Wins',
    losses: 'Losses',
    draws: 'Draws',
    currentStreak: 'Current streak',
    maxStreak: 'Best streak',
    avgPerformanceHeading: (sampleSize) => `Average Performance (last ${sampleSize} battles)`,
    avgFinalDopaPercent: 'Avg. final DOPA%',
    avgBaseDopaPercent: 'Avg. base DOPA%',
    avgAccuracy: 'Avg. accuracy',
    avgMaxCombo: 'Avg. max COMBO',
    avgReactionSpeed: 'Avg. reaction speed',
    decidedByHeading: 'Wins by Decision',
    decidedByLabels: {
      finalDopaPercent: 'Final DOPA%',
      baseDopaPercent: 'Base DOPA%',
      accuracy: 'Accuracy',
      maxCombo: 'Max COMBO',
      medianCorrectReactionMs: 'Reaction speed',
      exactTie: 'Exact tie (DRAW)',
    },
    winsCountLine: (value) => `${value} win${value === 1 ? '' : 's'}`,
    noRecordsYet: 'No World Battle records to analyze yet',
    upcomingDataHeading: 'Coming soon (not yet recorded)',
    upcomingDataBody: "Per-match history for DOPA RUSH/ENDLESS, and per-opponent history for World Battle, aren't recorded yet.",
  },
}
