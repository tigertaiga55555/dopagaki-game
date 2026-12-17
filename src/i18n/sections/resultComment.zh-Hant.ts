import type { ResultCommentDict } from './resultComment'

export const resultCommentZhHant: ResultCommentDict = {
  nearMissOne: '只差1%。',
  nearMissClose: '差一點就100%了。',
  over100: '感覺看到了\n不該看的東西。',
  exactly100: '真的達到100%了……？',
  great: '對刺激相當有抵抗力。',
  good: '相當不錯的DOPA度。',
  okay: '還算不錯的開局。',
  default: '恐怕還沒使出全力。',
  finalTrialCleared200: '全程零失誤，\n完全攻略了遊戲。',
  finalTrialZeroCleared: '打開了FINAL DOPA TRIAL\n的大門，\n卻在那之後力竭倒下。',
  finalTrialProgress: (trialsCleared) => `FINAL DOPA TRIAL\n到達了${trialsCleared} / 16，\n在那裡力竭倒下。`,
  challenge500Cleared: '攻略了200%之後的\n一切。\n已經回不去了。',
  challenge500Floor400: '突破了400%的高牆，\n並在那裡到達極限。',
  challenge500Floor300: '突破了300%的高牆，\n並在那裡到達極限。',
  challenge500Floor200: '挑戰了200%以上的領域，\n並在那裡到達極限。',
}
