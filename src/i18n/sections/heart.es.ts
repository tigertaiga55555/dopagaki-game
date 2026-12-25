import type { HeartDict } from './heart'

export const heartEs: HeartDict = {
  closeAriaLabel: 'Cerrar',
  unlimitedLabel: '∞ HEART / DOPA PASS',
  regenCapLabel: (cap) => `Límite de recuperación natural: ${cap}`,
  regenRateLabel: (minutes) => `Velocidad de recuperación: +1 cada ${minutes} min`,
  nextRegenLabel: 'Próxima recuperación en:',
  nextRegenMax: 'MAX',
  heartGranted: '¡+1 Heart conseguido!',
  watchAdButton: (remainingToday) => `Ve un vídeo y gana +1 Heart (quedan ${remainingToday} hoy)`,
  passUpsellButton: 'Consigue DOPA PASS: sin anuncios, sin límites',
  emptyTitle: 'Sin corazones',
  emptyNextRegenLabel: 'Próxima recuperación en',
  closeButton: 'Cerrar',
}
