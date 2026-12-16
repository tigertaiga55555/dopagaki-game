/** [i18n再監査ラウンド] DOPA RUSH結果画面(ResultScreen.tsx)・ResultCard.tsx固有の文言。 */
export interface RushResultDict {
  newBestBanner: string
  currentLabel: string
  bestLabel: string
  limitBreakChallengeLabel: string
  statLabels: {
    dopaPercent: string
    maxCombo: string
    fastestReaction: string
    accuracy: string
    crimeRecord: string
  }
  /** FINAL DOPA TRIAL/500%チャレンジの進行度に応じたリトライボタンの文言(旧getRetryLabel)。 */
  retryLabel: (percent: number) => string
  sendChallengeButton: string
  shareText: (percent: number, typeName: string) => string
  statusLine: {
    absoluteClear: string
    aimFor500: string
    perfectClear: string
    oneMoreQuestion: string
    aimFor200: string
    aimForFinal: string
    aimFor100: string
  }
}
