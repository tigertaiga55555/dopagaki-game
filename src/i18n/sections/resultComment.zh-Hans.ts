import type { ResultCommentDict } from './resultComment'

export const resultCommentZhHans: ResultCommentDict = {
  nearMissOne: '只差1%。',
  nearMissClose: '差一点就100%了。',
  over100: '感觉看到了\n不该看的东西。',
  exactly100: '真的达到100%了……？',
  great: '对刺激相当有抵抗力。',
  good: '相当不错的DOPA度。',
  okay: '还算不错的开局。',
  default: '恐怕还没使出全力。',
  finalTrialCleared200: '全程零失误，\n完全攻略了游戏。',
  finalTrialZeroCleared: '打开了FINAL DOPA TRIAL\n的大门，\n却在那之后力竭倒下。',
  finalTrialProgress: (trialsCleared) => `FINAL DOPA TRIAL\n到达了${trialsCleared} / 16，\n在那里力竭倒下。`,
  challenge500Cleared: '攻略了200%之后的\n一切。\n已经回不去了。',
  challenge500Floor400: '突破了400%的高墙，\n并在那里到达极限。',
  challenge500Floor300: '突破了300%的高墙，\n并在那里到达极限。',
  challenge500Floor200: '挑战了200%以上的领域，\n并在那里到达极限。',
}
