import type { ResultCommentDict } from './resultComment'

export const resultCommentPt: ResultCommentDict = {
  nearMissOne: 'Faltou só 1%.',
  nearMissClose: 'Estava bem perto dos 100%.',
  over100: 'Sinto que vi algo que não deveria ver.',
  exactly100: 'Você realmente chegou a 100%...?',
  great: 'Bastante resistente a estímulos.',
  good: 'Um DOPA% e tanto.',
  okay: 'Um começo decente.',
  default: 'Aposto que ainda não deu o seu melhor.',
  finalTrialCleared200: 'Sem um único erro, você superou o jogo por completo.',
  finalTrialZeroCleared: 'Abriu a porta do FINAL DOPA TRIAL, e logo ali ficou sem forças.',
  finalTrialProgress: (trialsCleared) => `FINAL DOPA TRIAL — chegou até ${trialsCleared} / 16, e ali ficou sem forças.`,
  challenge500Cleared: 'Superou tudo além dos 200%. Já não há mais volta.',
  challenge500Floor400: 'Rompeu a parede dos 400%, e ali chegou ao seu limite.',
  challenge500Floor300: 'Rompeu a parede dos 300%, e ali chegou ao seu limite.',
  challenge500Floor200: 'Desafiou além dos 200%, e ali chegou ao seu limite.',
}
