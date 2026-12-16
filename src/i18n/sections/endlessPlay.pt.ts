import type { EndlessPlayDict } from './endlessPlay'

export const endlessPlayPt: EndlessPlayDict = {
  difficultyLabels:   {
    beginner: 'Iniciante',
    intermediate: 'Intermediário',
    advanced: 'Avançado',
  },
  selectHeading: 'Quantos você acerta seguidos?',
  selectSub: '1 ERRO = FIM — o tempo esgotado também encerra',
  advancedRule:   {
    badge: '⚠️ Regra avançada',
    underlineExplainLine1: 'As partes sublinhadas',
    underlineExplainLine2: 'invertem a instrução',
    viewExampleButton: 'Ver a regra (com exemplo)',
    examplePrompt: '!',
    exampleExplain: (word, correctWord) => `"${word}" sublinhado significa o oposto → a resposta é "${correctWord}"`,
    noUnderlineNote: '(instruções sem sublinhado têm o sentido literal)',
  },
  remainingToWinLabel: (n) => `Faltam ${n}`,
  surpassStreakLabel: (score) => `Supere ${score} seguidos`,
  challengeThisRecordButton: '⚔️ Desafiar com este recorde',
  retryButton: 'Tentar de novo',
  changeDifficultyButton: 'Escolher dificuldade',
  shareText: (difficultyLabel, streak) => `ENDLESS ${difficultyLabel} ${streak} STREAK. Quanto tempo você aguenta?`,
}
