import { useEffect } from 'react'
import { ShareLandingGate } from '../components/ShareLandingGate'

interface Props {
  onHome: () => void
}

/**
 * 次フェーズ（ゲーム機能クローズラウンド、item 61-66）: X結果シェアURL（/s/:id）を開いた
 * 誰でも（アカウント不問）見られる着地画面。Challenge受信（screens/ChallengeReceiveScreen.tsx、
 * 「この記録を超えろ」という対戦の誘い）とは役割が違う——こちらは認知獲得専用。
 *
 * [第2回post-QA統合ラウンド P1-9] ShareLandingGate（共有）がkind:'ios-app-or-web-choice'
 * （iOS＋App Store URL設定済み、アプリ未導入）の間だけ「アプリで開く／このままWebで見る」の
 * 2択を一度だけ見せる。それ以外（アプリ導入済みiPhoneでの起動、Android・PC、または
 * 「Webで見る」を選んだ後）はchildrenがそのまま描画される。
 *
 * [最終ビルド準備ラウンド] CEO決定済み仕様（以前の「結果専用ページを表示してホームボタンを
 * 押させる」仕様から変更）: 通常の結果シェアは、プラットフォームを問わずホーム画面へ
 * 直接誘導する——アプリ導入済みiPhoneはアプリのホームへ、Android・PCはWeb版のホームへ。
 * チャレンジ共有（ChallengeReceiveScreen）だけが該当チャレンジへ誘導する対象であり、
 * ここでは結果表示UI自体を持たない。SNS上のOGP/結果画像（dynamicOgImage.ts等）は
 * このスクリーンとは別の、サーバー側が返すmeta tag/画像生成ロジックであり、本変更の
 * 影響を受けない（クローラーは実際にこのReactコンポーネントを実行しない）。
 */
function AutoRedirectToHome({ onHome }: { onHome: () => void }) {
  useEffect(() => {
    onHome()
  }, [onHome])
  return null
}

export function ResultShareLandingScreen({ onHome }: Props) {
  return (
    <ShareLandingGate kind="result">
      <AutoRedirectToHome onHome={onHome} />
    </ShareLandingGate>
  )
}
