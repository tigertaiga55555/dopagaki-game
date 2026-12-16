import type { ResultShareDict } from './resultShare'

export const resultShareEs: ResultShareDict = {
  challengeCreatingLabel: 'Creando desafío…',
  challengeInfoAriaLabel: '¿Qué es un desafío?',
  challengeCreateFailedToast: 'No se pudo crear el desafío. Inténtalo de nuevo.',
  xShareButton: '𝕏 Compartir resultado',
  shareRewardRemainingLabel: (count) => `Comparte y gana +1 Heart (${count} veces más hoy)`,
  shareRewardClaimedLabel: 'Ya reclamaste la recompensa de Heart de hoy',
  webShareButton: 'Compartir resultado',
  webShareUnsupportedCopiedToast: 'Compartir no es compatible aquí, así que se copiaron el texto y el enlace',
  webShareFailedToast: 'No se pudo compartir. Inténtalo de nuevo.',
}
