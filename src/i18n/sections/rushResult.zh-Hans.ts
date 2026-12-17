import type { RushResultDict } from './rushResult'

export const rushResultZhHans: RushResultDict = {
  newBestBanner: '🎉 刷新个人最佳！',
  currentLabel: '本次',
  bestLabel: '个人最佳',
  limitBreakChallengeLabel: '⚡ 极限突破挑战 ⚡',
  statLabels:   {
    dopaPercent: 'DOPA度',
    maxCombo: '最大COMBO',
    fastestReaction: '最快反应',
    accuracy: '正确率',
    crimeRecord: '你的犯罪记录',
  },
  retryLabel: (percent) => {
    if (percent > 100) return '突破极限'
    if (percent === 100) return '再进一步'
    if (percent >= 99) return '复仇'
    if (percent >= 90) return '再来一次'
    return '冲击100%'
  },
  sendChallengeButton: '⚔️ 发送挑战书',
  shareText: (percent, typeName) => `DOPA度达到了${percent}%。${typeName}。你能到达多少%？`,
  statusLine:   {
    absoluteClear: '达到500%。已经不是人类了。',
    aimFor500: '向500%进发。',
    perfectClear: '完全攻略。',
    oneMoreQuestion: '再答一题。能到200%吗？',
    aimFor200: '能到200%吗？',
    aimForFinal: '能到达FINAL吗？',
    aimFor100: '能到100%吗？',
  },
}
