import type { NavChromeDict } from './navChrome'

export const navChromeZhHans: NavChromeDict = {
  homeLabel: '首页',
  homeAriaLabel: '返回首页',
  backAriaLabel: (label) => `返回${label}`,
  crashTitle: '出现了问题',
  crashMessage: '应用显示过程中发生了意外错误。抱歉给您带来不便，请从头重新开始。',
}
