import type { RushResultDict } from './rushResult'

export const rushResultZhHant: RushResultDict = {
  newBestBanner: '🎉 刷新個人最佳！',
  currentLabel: '本次',
  bestLabel: '個人最佳',
  limitBreakChallengeLabel: '⚡ 極限突破挑戰 ⚡',
  statLabels:   {
    dopaPercent: 'DOPA度',
    maxCombo: '最大COMBO',
    fastestReaction: '最快反應',
    accuracy: '正確率',
    crimeRecord: '你的犯罪記錄',
  },
  retryLabel: (percent) => {
    if (percent > 100) return '突破極限'
    if (percent === 100) return '再進一步'
    if (percent >= 99) return '復仇'
    if (percent >= 90) return '再來一次'
    return '衝擊100%'
  },
  sendChallengeButton: '⚔️ 發送挑戰書',
  shareText: (percent, typeName) => `DOPA度達到了${percent}%。${typeName}。你能到達多少%？`,
  statusLine:   {
    absoluteClear: '達到500%。已經不是人類了。',
    aimFor500: '向500%邁進。',
    perfectClear: '完全攻略。',
    oneMoreQuestion: '再答一題。能到200%嗎？',
    aimFor200: '能到200%嗎？',
    aimForFinal: '能到達FINAL嗎？',
    aimFor100: '能到100%嗎？',
  },
}
