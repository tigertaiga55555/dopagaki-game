import type { RushResultDict } from './rushResult'

export const rushResultEs: RushResultDict = {
  newBestBanner: '🎉 ¡Nuevo récord!',
  currentLabel: 'Esta vez',
  bestLabel: 'Récord',
  limitBreakChallengeLabel: '⚡ DESAFÍO LÍMITE ⚡',
  statLabels:   {
    dopaPercent: 'DOPA%',
    maxCombo: 'COMBO MÁX.',
    fastestReaction: 'Reacción más rápida',
    accuracy: 'Precisión',
    crimeRecord: 'Tu historial',
  },
  retryLabel: (percent) => {
    if (percent > 100) return 'Rompe el límite'
    if (percent === 100) return 'Ve más allá'
    if (percent >= 99) return 'Revancha'
    if (percent >= 90) return 'Otra vez'
    return 'Llega al 100%'
  },
  sendChallengeButton: '⚔️ Enviar un desafío',
  shareText: (percent, typeName) => `Alcancé un DOPA% de ${percent}%. ${typeName}. ¿Hasta dónde puedes llegar?`,
  statusLine:   {
    absoluteClear: 'Llegaste al 500%. Ya no eres humano.',
    aimFor500: 'Apunta al 500%.',
    perfectClear: 'Completado a la perfección.',
    oneMoreQuestion: 'Una pregunta más. ¿Puedes llegar al 200%?',
    aimFor200: '¿Puedes llegar al 200%?',
    aimForFinal: '¿Puedes llegar a FINAL?',
    aimFor100: '¿Puedes llegar al 100%?',
  },
}
