import type { ResultCommentDict } from './resultComment'

export const resultCommentEs: ResultCommentDict = {
  nearMissOne: 'Te faltó solo un 1%.',
  nearMissClose: 'Estuviste muy cerca del 100%.',
  over100: 'Siento que vi algo que no debía ver.',
  exactly100: '¿De verdad llegaste al 100%...?',
  great: 'Bastante resistente a los estímulos.',
  good: 'Un DOPA% bastante bueno.',
  okay: 'Un comienzo decente.',
  default: 'Seguro que aún no diste todo.',
  finalTrialCleared200: 'Sin un solo fallo, superaste el juego por completo.',
  finalTrialZeroCleared: 'Abriste la puerta de FINAL DOPA TRIAL, y ahí mismo te quedaste sin fuerzas.',
  finalTrialProgress: (trialsCleared) => `FINAL DOPA TRIAL — llegaste hasta ${trialsCleared} / 16, y ahí te quedaste sin fuerzas.`,
  challenge500Cleared: 'Superaste todo lo que hay más allá del 200%. Ya no hay vuelta atrás.',
  challenge500Floor400: 'Rompiste el muro del 400%, y ahí llegaste a tu límite.',
  challenge500Floor300: 'Rompiste el muro del 300%, y ahí llegaste a tu límite.',
  challenge500Floor200: 'Te desafiaste más allá del 200%, y ahí llegaste a tu límite.',
}
