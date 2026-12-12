import type { HeartDict } from './heart'

export const heartPt: HeartDict = {
  closeAriaLabel: 'Fechar',
  unlimitedLabel: '∞ HEART / DOPA PASS',
  regenCapLabel: (cap) => `Limite de recuperação natural: ${cap}`,
  regenRateLabel: (minutes) => `Taxa de recuperação: +1 a cada ${minutes} min`,
  nextRegenLabel: 'Próxima recuperação em:',
  nextRegenMax: 'MAX',
  heartGranted: '+1 Heart conquistado!',
  watchAdButton: (remainingToday) => `Veja um vídeo e ganhe +1 Heart (restam ${remainingToday} hoje)`,
  passUpsellButton: 'Fique sem anúncios e sem limites com o DOPA PASS',
  emptyTitle: 'Sem corações',
  emptyNextRegenLabel: 'Próxima recuperação em',
  closeButton: 'Fechar',
}
