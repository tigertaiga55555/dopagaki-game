import type { NavChromeDict } from './navChrome'

export const navChromeEs: NavChromeDict = {
  homeLabel: 'Inicio',
  homeAriaLabel: 'Volver al inicio',
  backAriaLabel: (label) => `Volver a ${label}`,
  crashTitle: 'Se produjo un problema',
  crashMessage: 'Ocurrió un error inesperado al mostrar la aplicación. Disculpa las molestias; vuelve a empezar desde el principio.',
}
