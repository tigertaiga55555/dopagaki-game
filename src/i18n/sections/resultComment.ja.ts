import type { ResultCommentDict } from './resultComment'

export const resultCommentJa: ResultCommentDict = {
  nearMissOne: 'あと1％でした。',
  nearMissClose: 'あと少しで100％でした。',
  over100: '見てはいけないものを\n見た気がする。',
  exactly100: '本当に100％とった……？',
  great: 'かなり刺激に強い。',
  good: 'なかなかのドパガキ度。',
  okay: 'まずまずの滑り出し。',
  default: 'まだ本気を出していないはず。',
  finalTrialCleared200: '一度もミスなく、\n完全にゲームを攻略した。',
  finalTrialZeroCleared: 'FINAL DOPA TRIALの\n扉を開けた、\nその先で力尽きた。',
  finalTrialProgress: (trialsCleared) => `FINAL DOPA TRIAL\n${trialsCleared} / 16 まで到達し、\nそこで力尽きた。`,
  challenge500Cleared: '200％の先にある\nすべてを攻略した。\nもう戻れない。',
  challenge500Floor400: '400％の壁を越え、\nそこで限界を迎えた。',
  challenge500Floor300: '300％の壁を越え、\nそこで限界を迎えた。',
  challenge500Floor200: '200％の先へ挑み、\nそこで限界を迎えた。',
}
