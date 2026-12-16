/** [i18n再監査ラウンド] ENDLESS難易度選択/プレイ中HUD/結果画面固有の文言。 */
export interface EndlessPlayDict {
  /**
   * [i18n再監査ラウンド] 初級/中級/上級の難易度名。config/endlessConfig.tsのENDLESS_DIFFICULTY_LABEL
   * (旧: 直書きJapanese)を置き換え、PrivateEndlessMatchScreen/PrivateRoomLobbyScreen等に
   * 散在していた同じ内容のローカルdefinitionも統一してこちらを参照させる。
   */
  difficultyLabels: Record<'beginner' | 'intermediate' | 'advanced', string>
  selectHeading: string
  selectSub: string
  advancedRule: {
    badge: string
    underlineExplainLine1: string
    underlineExplainLine2: string
    viewExampleButton: string
    examplePrompt: string
    exampleExplain: (word: string, correctWord: string) => string
    noUnderlineNote: string
  }
  remainingToWinLabel: (n: number) => string
  surpassStreakLabel: (score: number) => string
  challengeThisRecordButton: string
  retryButton: string
  changeDifficultyButton: string
  shareText: (difficultyLabel: string, streak: number) => string
}
