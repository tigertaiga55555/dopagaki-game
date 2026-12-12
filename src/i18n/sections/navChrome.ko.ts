import type { NavChromeDict } from './navChrome'

export const navChromeKo: NavChromeDict = {
  homeLabel: '홈',
  homeAriaLabel: '홈으로 돌아가기',
  backAriaLabel: (label) => `${label}로 돌아가기`,
  crashTitle: '문제가 발생했습니다',
  crashMessage: '앱을 표시하는 중 예기치 않은 오류가 발생했습니다. 번거롭지만 처음부터 다시 시작해 주세요.',
}
