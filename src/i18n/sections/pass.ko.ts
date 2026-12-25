import type { PassDict } from './pass'

export const passKo: PassDict = {
  paywall: {
    campaignBadge: (daysLeft) => `출시 기념가 · 출시 후 1개월 한정 (${daysLeft}일 남음)`,
    oneTimePriceSuffix: '단건 결제',
    standardPriceStrike: (standardPriceText) => `정가 ${standardPriceText}`,
    campaignDiscountLine: (standardPriceText, discountAmountText) =>
      `정가 ${standardPriceText}에서 ${discountAmountText} 할인되는 출시 기념 캠페인 중입니다`,
    notSubscriptionNotice: '구독이 아닙니다. 한 번 결제하면 영구적으로 이용할 수 있습니다.',
    priceShownAtPurchaseNotice: '가격은 App Store에서 사용자의 지역 통화로 표시됩니다.',
    foundersTitleNotice: '지금 구매하면 "초대 도파가키" Title이 영구적으로 지급됩니다',
    benefits: [
      {
        title: '최대 8명까지 "친구와 대전" 방 만들기',
        description:
          '친구들만 모일 수 있는 전용 방을 몇 번이든 만들 수 있습니다. 1회용 친구 대전 링크는 더 이상 존재하지 않습니다—친구와의 대전은 이 모드만의 특별한 경험입니다.',
      },
      { title: '친구 참가는 언제나 무료', description: '당신이 만든 방에, 친구는 누구나 무료로 몇 번이든 참가・대전할 수 있습니다.' },
      { title: 'HEART 무제한', description: 'DOPA RUSH/ENDLESS의 도전 횟수를 걱정하지 않고 언제든지 플레이할 수 있습니다.' },
      { title: '광고 제거', description: '배너・전면 광고가 전혀 표시되지 않습니다.' },
      { title: '기록 완전 보관', description: 'Challenge・World Battle의 모든 기록을 건수 제한 없이 확인할 수 있습니다.' },
      { title: '상세 분석', description: '세계 대전 평균 퍼포먼스 등, PASS 전용 상세 분석 화면을 이용할 수 있습니다.' },
      { title: '클라우드 저장 / Web-iPhone 동기화', description: '향후 여러 기기에서의 데이터 공유를 지원할 예정입니다.' },
      { title: '프로필 강화', description: '프로필 화면이 PASS 전용 디자인으로 강화됩니다.' },
      { title: '여러 Title 표시', description: '장착 중인 Title 외에, 즐겨찾는 Title을 최대 3개까지 표시할 수 있습니다.' },
      { title: 'PASS 전용 배지・장식', description: 'DOPA PASS 소유자만의 특별한 모습을 얻을 수 있습니다.' },
    ],
    purchaseErrorQaFallback: '구매를 완료할 수 없었습니다 (QA)',
    purchaseFailureMessage: (reason) => {
      const suffix = ` (코드: ${reason})`
      switch (reason) {
        case 'account_token_unavailable':
          return `구매 준비에 실패했습니다. 통신 상태를 확인하고 다시 시도해 주세요${suffix}`
        case 'native_purchase_failed':
          return `구매 처리에 실패했습니다. 다시 시도해 주세요${suffix}`
        case 'sign_in_required':
          return `이전 구매 확인에는 로그인이 필요합니다. 프로필 화면에서 로그인 후 아래의 "구매 정보 복원"을 시도해 주세요${suffix}`
        case 'network_error':
        case 'apple_lookup_failed':
        case 'not_configured':
        case 'identity_deleted':
        case 'token_mismatch':
          return `구매 확인 중 통신 오류가 발생했습니다. 잠시 후 아래의 "구매 정보 복원"을 시도해 주세요${suffix}`
        case 'sandbox_not_allowed':
          return `이 구매는 Apple Sandbox 환경의 구매로 판정되어 현재 설정으로는 확인할 수 없었습니다. 개발팀의 설정 확인이 필요합니다${suffix}`
        case 'internal_error':
          return `구매 확인 처리 중 서버 측에서 문제가 발생했습니다. 개발팀의 설정 확인이 필요합니다. 잠시 후 아래의 "구매 정보 복원"도 시도해 주세요${suffix}`
        default:
          return `구매를 완료할 수 없었습니다. 잠시 후 "구매 정보 복원"을 시도해 주세요${suffix}`
      }
    },
    restoreFailureMessage: (reason) => `복원에 실패했습니다. 다시 시도해 주세요 (코드: ${reason})`,
    restoreSuccess: '구매 정보를 복원했습니다',
    restoreNotFound: '복원할 수 있는 구매 정보를 찾을 수 없었습니다',
    purchaseButtonBusy: '처리 중…',
    purchaseButtonReal: (priceText) => `${priceText}에 구매`,
    purchaseButtonQa: (priceText) => `${priceText}에 구매 (QA)`,
    restoreButtonLabel: '구매 정보 복원',
    qaPurchaseNotice: '※ Preview 검증용 QA 구매입니다. 실제 결제는 발생하지 않습니다 (iOS 앱에서는 실제 App Store 결제가 진행됩니다).',
    iosOnlyNotice: '현재 DOPA PASS 구매는 iOS 앱에서만 이용할 수 있습니다',
    openAppStoreButton: 'App Store에서 도파가키 열기',
  },
  analytics: {
    screenTitle: 'DOPA PASS 상세 분석',
    scopeNotice: '※ 현재는 세계 대전 데이터만 집계 대상입니다',
    battleRecordHeading: '세계 대전 전적',
    wins: '승리',
    losses: '패배',
    draws: '무승부',
    currentStreak: '현재 연승',
    maxStreak: '최대 연승',
    avgPerformanceHeading: (sampleSize) => `평균 퍼포먼스 (최근 ${sampleSize}전)`,
    avgFinalDopaPercent: '평균 최종 DOPA%',
    avgBaseDopaPercent: '평균 기초 DOPA%',
    avgAccuracy: '평균 정답률',
    avgMaxCombo: '평균 최대 COMBO',
    avgReactionSpeed: '평균 반응 속도',
    decidedByHeading: '결착 이유별 승리 수',
    decidedByLabels: {
      finalDopaPercent: '최종 DOPA%',
      baseDopaPercent: '기초 DOPA%',
      accuracy: '정답률',
      maxCombo: '최대 COMBO',
      medianCorrectReactionMs: '반응 속도',
      exactTie: '완전 동률 (DRAW)',
    },
    winsCountLine: (value) => `${value}승`,
    noRecordsYet: '아직 집계할 수 있는 세계 대전 기록이 없습니다',
    upcomingDataHeading: '향후 추가될 데이터 (현재는 미기록)',
    upcomingDataBody: 'DOPA RUSH/ENDLESS의 판별 기록, World Battle의 상대별 기록은 현재 아직 기록되지 않습니다.',
  },
}
