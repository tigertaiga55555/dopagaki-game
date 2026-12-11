import { useEffect, useState, type ReactNode } from 'react'
import { resolveShareLandingDestination } from '../share/resultShareLanding'
import { trackShareLandingAppClick, trackShareLandingChoiceShown, trackShareLandingWebClick, type ShareLandingKind } from '../utils/analytics'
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
 *
 * [シェアリンクのアプリ誘導導線 完成ラウンド] kind（'result'|'challenge'）はGA4計測専用
 * （呼び出し元が自分がどちらの文脈かを渡すだけ）。2択画面の表示・各ボタン押下を計測する。
 */
export function ShareLandingGate({ children, kind }: { children: ReactNode; kind: ShareLandingKind }) {
  const [destination] = useState(() => resolveShareLandingDestination())
  const [choseWeb, setChoseWeb] = useState(false)

  const showChoice = destination.kind === 'ios-app-or-web-choice' && !choseWeb

  // 表示される度ではなく初回表示時だけ送る意図（kindは呼び出し元で固定・destinationは初回評価のみ）。
  useEffect(() => {
    if (showChoice) trackShareLandingChoiceShown(kind)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showChoice])

  if (showChoice && destination.kind === 'ios-app-or-web-choice') {
    return (
      <AppOrWebChoice
        appStoreUrl={destination.appStoreUrl}
        onAppClick={() => trackShareLandingAppClick(kind)}
        onContinueOnWeb={() => {
          trackShareLandingWebClick(kind)
          setChoseWeb(true)
        }}
      />
    )
  }
  return <>{children}</>
}
