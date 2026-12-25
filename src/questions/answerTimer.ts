/**
 * 問題の「時間切れ」タイマーの開始を、画面側の制限時間ゲージ（components/EndlessTimerBar.tsx）へ
 * 知らせるための薄い層。制限時間・判定には一切関与しない（startAnswerTimerはsetTimeoutと同じ動作）。
 *
 * 問題によっては、記憶フェーズが終わってから計測が始まる／正しく1回答えるたびに計測し直す、
 * という違いがあるため、ゲージ側で時間を推測せず、実際にタイマーを張った瞬間に同期させる。
 */
type AnswerTimerListener = (limitMs: number) => void

const listeners = new Set<AnswerTimerListener>()

/** 今この瞬間からlimitMsで時間切れになることを知らせる。 */
export function notifyAnswerTimerStart(limitMs: number): void {
  listeners.forEach((listener) => listener(limitMs))
}

/** 時間切れ用のsetTimeout。引数・戻り値はsetTimeoutと同じ。 */
export function startAnswerTimer(onTimeout: () => void, limitMs: number): ReturnType<typeof setTimeout> {
  const timer = setTimeout(onTimeout, limitMs)
  notifyAnswerTimerStart(limitMs)
  return timer
}

/** 戻り値は購読解除関数。 */
export function subscribeAnswerTimer(listener: AnswerTimerListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
