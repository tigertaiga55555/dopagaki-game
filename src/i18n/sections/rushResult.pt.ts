import type { RushResultDict } from './rushResult'

export const rushResultPt: RushResultDict = {
  newBestBanner: '🎉 Novo recorde!',
  currentLabel: 'Desta vez',
  bestLabel: 'Recorde',
  limitBreakChallengeLabel: '⚡ DESAFIO LIMITE ⚡',
  statLabels:   {
    dopaPercent: 'DOPA%',
    maxCombo: 'COMBO MÁX.',
    fastestReaction: 'Reação mais rápida',
    accuracy: 'Precisão',
    crimeRecord: 'Seu histórico',
  },
  retryLabel: (percent) => {
    if (percent > 100) return 'Supere o limite'
    if (percent === 100) return 'Vá além'
    if (percent >= 99) return 'Revanche'
    if (percent >= 90) return 'Mais uma vez'
    return 'Chegue a 100%'
  },
  sendChallengeButton: '⚔️ Enviar um desafio',
  shareText: (percent, typeName) => `Alcancei um DOPA% de ${percent}%. ${typeName}. Até onde você consegue chegar?`,
  statusLine:   {
    absoluteClear: 'Chegou a 500%. Já não é mais humano.',
    aimFor500: 'Mire nos 500%.',
    perfectClear: 'Completado com perfeição.',
    oneMoreQuestion: 'Mais uma pergunta. Consegue chegar a 200%?',
    aimFor200: 'Consegue chegar a 200%?',
    aimForFinal: 'Consegue chegar ao FINAL?',
    aimFor100: 'Consegue chegar a 100%?',
  },
}
