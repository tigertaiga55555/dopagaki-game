import type { NavChromeDict } from './navChrome'

export const navChromeEn: NavChromeDict = {
  homeLabel: 'Home',
  homeAriaLabel: 'Return to home',
  backAriaLabel: (label) => `Back to ${label}`,
  crashTitle: 'Something went wrong',
  crashMessage: 'An unexpected error occurred while displaying the app. Please start over from the beginning.',
}
