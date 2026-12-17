import type { EndlessPlayDict } from './endlessPlay'

export const endlessPlayEs: EndlessPlayDict = {
  difficultyLabels:   {
    beginner: 'Principiante',
    intermediate: 'Intermedio',
    advanced: 'Avanzado',
  },
  selectHeading: '¿Cuántos puedes acertar seguidos?',
  selectSub: '1 FALLO = FIN — el tiempo agotado también termina',
  advancedRule:   {
    badge: '⚠️ Regla avanzada',
    underlineExplainLine1: 'Las partes subrayadas',
    underlineExplainLine2: 'invierten la instrucción',
    viewExampleButton: 'Ver la regla (con ejemplo)',
    examplePrompt: '!',
    exampleExplain: (word, correctWord) => `"${word}" subrayado significa lo contrario → la respuesta es "${correctWord}"`,
    noUnderlineNote: '(las instrucciones sin subrayar se leen tal cual)',
  },
  remainingToWinLabel: (n) => `Faltan ${n}`,
  surpassStreakLabel: (score) => `Supera ${score} seguidos`,
  challengeThisRecordButton: '⚔️ Desafiar con este récord',
  retryButton: 'Reintentar',
  changeDifficultyButton: 'Elegir dificultad',
  shareText: (difficultyLabel, streak) => `ENDLESS ${difficultyLabel} ${streak} STREAK. ¿Cuánto puedes aguantar?`,
}
