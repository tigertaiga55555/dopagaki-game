import type { ChallengeLetterDict } from './challengeLetter'

export const challengeLetterPt: ChallengeLetterDict = {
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
    backToHomeButton: 'Voltar ao início',
    viewHistoryButton: 'Ver histórico de desafios',
    streakCount: (count) => `${count} STREAK`,
    percentValue: (value) => `${value}%`,
    freeUserHistoryLimitNotice: 'Usuários gratuitos veem apenas as últimas 5 tentativas. Adquira o DOPA PASS para ver o histórico completo.',
    listLoading: 'Carregando…',
    listLoadFailed: 'Falha ao carregar a lista.',
    filterEmpty: 'Nenhum desafio corresponde a este filtro',
    latestResultLabel: (resultLabel) => `Mais recente: ${resultLabel}`,
  },

  receive: {
    loadingLetter: 'Carregando o desafio…',
    errorNotFound: 'Este desafio não foi encontrado. Verifique se a URL está correta.',
    errorNotConfigured: 'O recurso de desafios não está disponível neste ambiente por agora.',
    errorGeneric: 'Falha ao carregar o desafio. Verifique sua conexão e tente novamente.',
    heading: 'Um desafio chegou!',
    subheading: 'Este modo serve para você superar este recorde.',
    acceptButton: 'Aceitar desafio',
    targetLineEndless: (nickname, difficultyLabel, score) =>
      nickname
        ? `Supere a sequência ENDLESS ${difficultyLabel} de ${nickname} — ${score} STREAK!`
        : `Supere a sequência ENDLESS ${difficultyLabel} — ${score} STREAK!`,
    targetLinePercent: (nickname, score) => (nickname ? `Supere os ${score}% de ${nickname}!` : `Supere os ${score}%!`),
    beatRuleNote: 'Jogue nas mesmas condições: supere o recorde do adversário para vencer.',
    endlessWinDrawRule: (score) => `${score + 1} acertos seguidos é WIN. ${score} seguidos é DRAW.`,
    tiebreakNote:
      'Se o DOPA% final empatar, o critério é DOPA% base obtido → precisão → COMBO máximo, nessa ordem (empate total é DRAW)',
  },

  result: {
    submitting: 'Enviando resultado…',
    submitFailed: 'Falha ao enviar o resultado. Verifique sua conexão e tente novamente.',
    retryButton: 'Tentar novamente',
    heading: 'CHALLENGE RESULT',
    attemptCountLabel: (attemptNumber) => `Tentativa nº ${attemptNumber}`,
    hostWithNickname: (nickname) => `Anfitrião (${nickname})`,
    youLabel: 'Você',
    yourRecordLabel: 'Seu recorde',
    creatorRecordLabel: (nickname) => `Recorde de ${nickname}`,
  },

  sent: {
    heading: '⚔️ Desafio pronto!',
    performanceCaption: 'Este recorde é a referência usada para comparar os desafiantes',
    perfLabelFinalDopaPercent: 'DOPA% final',
    perfLabelBaseDopaPercent: 'DOPA% base obtido',
    perfLabelAccuracy: 'Precisão',
    perfLabelMaxCombo: 'COMBO máximo',
    shareButton: 'Compartilhar',
    copyButton: 'Copiar URL',
    copiedButton: 'Copiado!',
    shareDialogTitle: 'DOPA GAME Desafio',
    shareTextPercent: (nickname, modeLabel, score) => `Desafio de ${nickname}! Alcançou ${score}% em ${modeLabel}. Será que você supera esse recorde?`,
    shareTextEndless: (nickname, difficultyLabel, score) =>
      `Desafio de ${nickname}! Alcançou uma sequência de ${score} em ENDLESS ${difficultyLabel}. Consegue superar?`,
  },

  history: {
    headerTitle: 'Histórico de desafios',
    backButton: '← Voltar',
    plainBackButton: 'Voltar',
    loadingHistory: 'Carregando histórico…',
    loadFailed: 'Falha ao carregar o histórico.',
    emptyHistory: 'Ainda não há tentativas',
    targetLabel: 'TARGET',
    baselineTitleYou: 'Seu recorde de referência',
    baselineTitleHost: 'Recorde de referência do anfitrião',
    baselineLabelFinalPercent: '% final',
    baselineLabelBasePercent: '% base',
    baselineLabelAccuracy: 'Precisão',
    baselineLabelCombo: 'COMBO',
    attemptChainSummary: (count, chain) => `${count} tentativas · ${chain}`,
    attemptIndexLabel: (index) => `Nº ${index}`,
    attemptDetailLine: (finalPercent, basePercent, accuracyText, combo) =>
      `Final ${finalPercent}% · Base ${basePercent}% · ${accuracyText} · COMBO ${combo}`,
    truncatedNoticeButton: 'Mostrando apenas as últimas 5 tentativas (desbloqueie o histórico completo com o DOPA PASS)',
    truncatedNoticeText: 'Mostrando apenas as últimas 5 tentativas (histórico completo chegará com o DOPA PASS)',
  },

  sentList: {
    title: 'Desafios criados',
    empty: 'Você ainda não criou nenhum desafio',
    rowTitle: (scoreText) => `Desafio: supere ${scoreText}`,
    rowStatsLine: (challengerCount, attemptCount, clearedCount) =>
      `${challengerCount} desafiantes · ${attemptCount} tentativas · ${clearedCount} superações`,
  },

  participatedList: {
    title: 'Desafios em que participei',
    empty: 'Você ainda não participou de nenhum desafio',
    rowTitle: (nickname) => `Desafio contra ${nickname}`,
    rowStatsLine: (attemptCount) => `${attemptCount} tentativas`,
  },
}
