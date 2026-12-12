import type { NavChromeDict } from './navChrome'

export const navChromePt: NavChromeDict = {
  homeLabel: 'Início',
  homeAriaLabel: 'Voltar ao início',
  backAriaLabel: (label) => `Voltar para ${label}`,
  crashTitle: 'Ocorreu um problema',
  crashMessage: 'Ocorreu um erro inesperado ao exibir o aplicativo. Pedimos desculpas pelo inconveniente; reinicie desde o início.',
}
