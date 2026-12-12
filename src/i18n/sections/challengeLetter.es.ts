import type { ChallengeLetterDict } from './challengeLetter'

export const challengeLetterEs: ChallengeLetterDict = {
  modeLabel: {
    normal: 'Modo Normal',
    finalTrial: 'FINAL DOPA TRIAL',
    challenge500: 'LIMIT BREAK',
    endless: 'ENDLESS',
  },
  modeLabelWithRange: {
    normal: 'Modo Normal (0–120%)',
    finalTrial: 'FINAL DOPA TRIAL (120–200%)',
    challenge500: 'LIMIT BREAK (200–500%)',
    endless: 'ENDLESS',
  },

  shared: {
    backToHomeButton: 'Volver al inicio',
    viewHistoryButton: 'Ver historial de desafíos',
    streakCount: (count) => `${count} STREAK`,
    percentValue: (value) => `${value}%`,
    freeUserHistoryLimitNotice: 'Los usuarios gratuitos solo ven los últimos 5 intentos. Consigue DOPA PASS para ver el historial completo.',
    listLoading: 'Cargando…',
    listLoadFailed: 'No se pudo cargar la lista.',
    filterEmpty: 'No hay desafíos que coincidan con este filtro',
    latestResultLabel: (resultLabel) => `Último: ${resultLabel}`,
  },

  receive: {
    loadingLetter: 'Cargando el desafío…',
    errorNotFound: 'No se encontró este desafío. Comprueba que la URL sea correcta.',
    errorNotConfigured: 'La función de desafíos no está disponible en este entorno por ahora.',
    errorGeneric: 'No se pudo cargar el desafío. Comprueba tu conexión e inténtalo de nuevo.',
    heading: '¡Ha llegado un desafío!',
    subheading: 'Este modo te permite superar este récord.',
    acceptButton: 'Aceptar desafío',
    targetLineEndless: (nickname, difficultyLabel, score) =>
      nickname
        ? `¡Supera la racha ENDLESS ${difficultyLabel} de ${nickname} — ${score} STREAK!`
        : `¡Supera la racha ENDLESS ${difficultyLabel} — ${score} STREAK!`,
    targetLinePercent: (nickname, score) => (nickname ? `¡Supera el ${score}% de ${nickname}!` : `¡Supera el ${score}%!`),
    beatRuleNote: 'Juega bajo las mismas condiciones: supera el récord del rival para ganar.',
    endlessWinDrawRule: (score) => `${score + 1} aciertos seguidos es WIN. ${score} seguidos es DRAW.`,
    tiebreakNote:
      'Si el DOPA% final coincide, se decide por el DOPA% base obtenido → precisión → COMBO máximo, en ese orden (un empate total es DRAW)',
  },

  result: {
    submitting: 'Enviando resultado…',
    submitFailed: 'No se pudo enviar el resultado. Comprueba tu conexión e inténtalo de nuevo.',
    retryButton: 'Intentar de nuevo',
    heading: 'CHALLENGE RESULT',
    attemptCountLabel: (attemptNumber) => `Intento n.º ${attemptNumber}`,
    hostWithNickname: (nickname) => `Anfitrión (${nickname})`,
    youLabel: 'Tú',
    yourRecordLabel: 'Tu récord',
    creatorRecordLabel: (nickname) => `Récord de ${nickname}`,
  },

  sent: {
    heading: '⚔️ ¡Desafío listo!',
    performanceCaption: 'Este récord es con el que se comparará a los retadores',
    perfLabelFinalDopaPercent: 'DOPA% final',
    perfLabelBaseDopaPercent: 'DOPA% base obtenido',
    perfLabelAccuracy: 'Precisión',
    perfLabelMaxCombo: 'COMBO máximo',
    shareButton: 'Compartir',
    copyButton: 'Copiar URL',
    copiedButton: '¡Copiado!',
    shareDialogTitle: 'DOPA GAME Desafío',
    shareTextPercent: (nickname, modeLabel, score) => `¡Desafío de ${nickname}! Logró ${score}% en ${modeLabel}. ¡A ver si lo superas!`,
    shareTextEndless: (nickname, difficultyLabel, score) =>
      `¡Desafío de ${nickname}! Logró una racha de ${score} en ENDLESS ${difficultyLabel}. ¿Puedes superarlo?`,
  },

  history: {
    headerTitle: 'Historial de desafíos',
    backButton: '← Volver',
    plainBackButton: 'Volver',
    loadingHistory: 'Cargando historial…',
    loadFailed: 'No se pudo cargar el historial.',
    emptyHistory: 'Todavía no hay intentos',
    targetLabel: 'TARGET',
    baselineTitleYou: 'Tu récord base',
    baselineTitleHost: 'Récord base del anfitrión',
    baselineLabelFinalPercent: '% final',
    baselineLabelBasePercent: '% base',
    baselineLabelAccuracy: 'Precisión',
    baselineLabelCombo: 'COMBO',
    attemptChainSummary: (count, chain) => `${count} intentos · ${chain}`,
    attemptIndexLabel: (index) => `N.º ${index}`,
    attemptDetailLine: (finalPercent, basePercent, accuracyText, combo) =>
      `Final ${finalPercent}% · Base ${basePercent}% · ${accuracyText} · COMBO ${combo}`,
    truncatedNoticeButton: 'Mostrando solo los últimos 5 intentos (consigue DOPA PASS para ver el historial completo)',
    truncatedNoticeText: 'Mostrando solo los últimos 5 intentos (el historial completo llegará con DOPA PASS)',
  },

  sentList: {
    title: 'Desafíos creados',
    empty: 'Todavía no has creado ningún desafío',
    rowTitle: (scoreText) => `Desafío: supera ${scoreText}`,
    rowStatsLine: (challengerCount, attemptCount, clearedCount) =>
      `${challengerCount} retadores · ${attemptCount} intentos · ${clearedCount} superados`,
  },

  participatedList: {
    title: 'Desafíos en los que participé',
    empty: 'Todavía no has participado en ningún desafío',
    rowTitle: (nickname) => `Desafío contra ${nickname}`,
    rowStatsLine: (attemptCount) => `${attemptCount} intentos`,
  },
}
