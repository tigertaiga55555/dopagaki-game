import { useState, type ReactNode } from 'react'
import { resolveShareLandingDestination } from '../share/resultShareLanding'
import { AppOrWebChoice } from './AppOrWebChoice'

/**
 * [第2回post-QA統合ラウンド P1-9] 共有リンク（結果シェア/s/:id・挑戦状/challenge/:id）の
 * 着地画面（ResultShareLandingScreen/App.tsxのchallengeReceive分岐）で共通して使う、
 * 「アプリで開く／このままWebで見る」ゲート。resolveShareLandingDestination()の判定結果を
 * この中だけで一度保持し（マウント時に一度だけ評価、以後は選択結果のみで決める）、
 * kind:'ios-app-or-web-choice'でまだWebを選んでいない間だけAppOrWebChoiceを表示する。
 * それ以外（kind:'web'、またはWeb選択済み）はchildren（実際の結果/挑戦状表示）を
 * そのまま描画する——「結果シェアは即home寄り、挑戦状は特定のChallengeへ直接」という
 * 違いは、このゲート自体ではなくchildren側（呼び出し元）が担う。
 */
export function ShareLandingGate({ children }: { children: ReactNode }) {
  const [destination] = useState(() => resolveShareLandingDestination())
  const [choseWeb, setChoseWeb] = useState(false)

  if (destination.kind === 'ios-app-or-web-choice' && !choseWeb) {
    return <AppOrWebChoice appStoreUrl={destination.appStoreUrl} onContinueOnWeb={() => setChoseWeb(true)} />
  }
  return <>{children}</>
}
