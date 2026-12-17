import type { RushResultDict } from './rushResult'

export const rushResultJa: RushResultDict = {
  newBestBanner: '🎉 自己ベスト更新！',
  currentLabel: '今回',
  bestLabel: '自己ベスト',
  limitBreakChallengeLabel: '⚡ 限界突破チャレンジ ⚡',
  statLabels:   {
    dopaPercent: 'ドパガキ度',
    maxCombo: '最大COMBO',
    fastestReaction: '最速反応',
    accuracy: '正答率',
    crimeRecord: 'あなたの犯行記録',
  },
  retryLabel: (percent) => {
    if (percent > 100) return '限界突破する'
    if (percent === 100) return 'その先へ'
    if (percent >= 99) return 'リベンジ'
    if (percent >= 90) return 'もう一回'
    return '100％までやる'
  },
  sendChallengeButton: '⚔️ 挑戦状を送る',
  shareText: (percent, typeName) => `ドパガキ度${percent}％まで到達。${typeName}。あなたは何％までいける？`,
  statusLine:   {
    absoluteClear: '500％到達。もう人間じゃない。',
    aimFor500: '500％を目指せ。',
    perfectClear: '完全攻略。',
    oneMoreQuestion: 'あと1問。200％いける？',
    aimFor200: '200％まで行ける？',
    aimForFinal: 'FINALまで辿り着ける？',
    aimFor100: '100％いける？',
  },
}
