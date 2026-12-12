import type { QuestionTextC500Dict } from './questionTextC500'

export const questionTextC500Ko: QuestionTextC500Dict = {
  excludePick: {
    prefix: '모양이 ',
    suffix: ' 것을 모두 눌러라!',
  },
  insideOutsideCountPick: {
    onlyCountSuffix: ' 모양만 세어서, ',
    zoneSuffix: ' 그룹 중에서, ',
    mostPrefix: '가장 ',
    mostSuffix: ' 그룹을 골라라!',
  },
  interferenceSwipe: {
    ignoreArrow: '화살표는 무시!',
    suffix: '으로 스와이프!',
  },
  lengthPick: {
    thickOnlyPrefix: '굵은 테두리 막대만 비교해서, ',
    sideSuffix: '에 있는 ',
    mostPrefix: '가장 ',
    mostSuffix: ' 막대를 눌러라!',
  },
  numberPick: {
    evenOnlyPrefix: '짝수 중에서, ',
    sideSuffix: '에 있는 ',
    mostPrefix: '가장 ',
    mostSuffix: ' 숫자를 눌러라!',
  },
  positionPick: {
    evenOnlyPrefix: '짝수만 세어서, ',
    rowSuffix: ' 줄의 ',
    suffix: ' 숫자를 눌러라!',
  },
  rpsCompound: {
    handLabel: {
      rock: '바위',
      paper: '보',
      scissors: '가위',
    },
    opponentSuffix: '에 ',
    suffix: ' 손을 내라!',
  },
  secondRankPick: {
    evenOnlyPrefix: '짝수 중에서, ',
    sideSuffix: '에 있는 ',
    secondPrefix: '두 번째로 ',
    suffix: ' 숫자를 눌러라!',
  },
  sequenceRank: {
    evenOnlyPrefix: '짝수 중에서, ',
    sideSuffix: '에 있는 ',
    suffix: ' 순서로 3개를 눌러라!',
  },
  shapeCountPick: {
    onlyCountSuffix: ' 모양만 세어서, ',
    sideSuffix: '에 있는 ',
    mostPrefix: '가장 ',
    mostSuffix: ' 그룹을 골라라!',
  },
  swipeDirection: {
    suffix: '으로 스와이프!',
  },
}
