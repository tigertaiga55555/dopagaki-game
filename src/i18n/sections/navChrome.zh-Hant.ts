import type { NavChromeDict } from './navChrome'

export const navChromeZhHant: NavChromeDict = {
  homeLabel: '首頁',
  homeAriaLabel: '返回首頁',
  backAriaLabel: (label) => `返回${label}`,
  crashTitle: '發生了問題',
  crashMessage: '應用程式顯示過程中發生了意外錯誤。造成不便，敬請從頭重新開始。',
}
