import type { ResultShareDict } from './resultShare'

export const resultSharePt: ResultShareDict = {
  challengeCreatingLabel: 'Criando desafio…',
  challengeInfoAriaLabel: 'O que é um desafio?',
  challengeCreateFailedToast: 'Falha ao criar o desafio. Tente novamente.',
  xShareButton: '𝕏 Compartilhar resultado',
  shareRewardRemainingLabel: (count) => `Compartilhe e ganhe +1 Heart (${count} vezes restantes hoje)`,
  shareRewardClaimedLabel: 'Recompensa de Heart de hoje já resgatada',
  webShareButton: 'Compartilhar resultado',
  webShareUnsupportedCopiedToast: 'Compartilhar não é compatível aqui, então o texto e o link foram copiados',
  webShareFailedToast: 'Falha ao compartilhar. Tente novamente.',
}
