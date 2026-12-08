import { Capacitor } from '@capacitor/core'
import { useEffect, useState } from 'react'
import { NavBar } from '../components/NavBar'
import { getAppStoreUrl } from '../share/resultShareLanding'
import {
  DOPA_PASS_STANDARD_PRICE_YEN,
  DOPA_PASS_LAUNCH_CAMPAIGN_PRICE_YEN,
  getCurrentPassPrice,
  getEffectiveReleaseAtMs,
  daysRemainingInLaunchCampaign,
  isLaunchCampaignActive,
} from '../config/dopaPassConfig'
import type { PassProduct, PurchaseFailureReason } from '../payment/paymentAdapter'
import { selectPaymentAdapter } from '../payment/selectPaymentAdapter'
import { trackPassPaywallView, trackPassPurchaseCancel, trackPassPurchaseError, trackPassPurchaseStart, type PassPaywallSource } from '../utils/analytics'
import { sfx } from '../utils/sound'

interface Props {
  source: PassPaywallSource
  onBack: () => void
  onHome: () => void
  onPurchased: () => void
}

interface ValuePoint {
  icon: string
  title: string
  description: string
  comingSoon?: boolean
}

/**
 * 次フェーズ（DOPA PASS基盤ラウンド）: DOPA PASS購入画面。
 *
 * 価値訴求の優先順位（ユーザー指示、絶対にHeart無制限や広告非表示をトップに出さない）:
 * 1.PRIVATE ROOM作成権 2.友達は無料参加 3.Heart無制限 4.広告非表示
 * 5.履歴の完全保存 6.詳細分析 7.クラウド保存/将来のWeb-iPhone同期（COMING SOON）
 * 8.Profile強化 9.複数Title表示 10.PASS限定バッジ/装飾。
 * 今回実装していないもの（クラウド保存/将来同期）は「COMING SOON」と明示し、
 * 「今すぐ使える」かのように見せない。
 *
 * 価格・キャンペーン判定は必ずconfig/dopaPassConfig.ts経由（UIへハードコードしない）。
 * 残り日数表示は秒単位カウントダウンにしない。クライアントの時計は最終的な購入価格の
 * 権威にはしない——ここで表示する価格はあくまで購入前の目安であり、実決済プロバイダ
 * （iOSネイティブ: payment/applePaymentAdapter.ts、StoreKit2）が確定する価格が最終的な
 * 権威になる。
 *
 * [Phase10] StoreKit displayPrice配線 + キャンペーンフラグのクロスチェック: 非消耗型の
 * 買い切り商品にはAppleの自動キャンペーン価格機構が存在しない（イントロ価格はサブスク
 * 専用）ため、発売キャンペーンの実際の値引きをApp Store側の価格として自動的に反映させる
 * 手段は無い。したがって実際に取得できたStoreKitの価格（displayPrice）は常にそのまま
 * 「今から課金される金額」として最優先表示し、config/dopaPassConfig.tsのisLaunchCampaign
 * 判定はバナー文言・「初代ドパガキ」Title付与対象の判定にのみ使う——価格の数字そのものを
 * ローカル判定で上書き・値引き表示することは絶対にしない（実際に課金される額と表示が
 * 食い違う、Apple審査上も問題になりうる状態を避けるため）。StoreKitから取得できなかった
 * 場合（Web/Preview、ネイティブプラグイン失敗時）だけ、既存のconfig見積もり表示へ
 * フォールバックする（既存のPreview挙動を一切変えない）。
 */
const VALUE_POINTS: ValuePoint[] = [
  {
    icon: '🤝',
    title: '最大8人で「友達と対戦」を作れる',
    description: '友達だけで集まれる専用ルームを、何度でも作成できます。単発のフレンド対戦URLはもう存在しません——友達との対戦はこのモードだけの特別な体験です。',
  },
  { icon: '👥', title: '友達の参加はいつでも無料', description: 'あなたが作ったルームに、友達は誰でも無料で何度でも参加・対戦できます。' },
  { icon: '❤️', title: 'Heart無制限', description: 'DOPA RUSH/ENDLESSの挑戦回数を気にせず、いつでもプレイできます。' },
  { icon: '🚫', title: '広告非表示', description: 'バナー・インタースティシャル広告が一切表示されなくなります。' },
  { icon: '📜', title: '履歴を完全保存', description: 'Challenge・World Battleの全履歴を、件数制限なく確認できます。' },
  { icon: '📊', title: '詳細分析', description: '世界対戦の平均パフォーマンス等、PASS限定の詳細分析画面が使えます。' },
  { icon: '☁️', title: 'クラウド保存 / Web-iPhone同期', description: '将来、複数端末でのデータ共有に対応予定です。', comingSoon: true },
  { icon: '🎨', title: 'Profile強化', description: 'プロフィール画面がPASS専用の見た目で強化されます。' },
  { icon: '🏷️', title: '複数Titleを表示', description: '装備中Titleに加えて、お気に入りTitleを最大3個まで表示できます。' },
  { icon: '👑', title: 'PASS限定バッジ・装飾', description: 'DOPA PASS所有者だけの特別な見た目が手に入ります。' },
]

/**
 * [post-QA統合ラウンド P0-1] 実機で「購入を完了できませんでした」しか出ない問題への対応:
 * 理由ごとに案内文を分け、StoreKit側の購入は既に成立している可能性がある理由
 * （サーバー検証失敗全般）では「購入情報を復元」導線を案内する——これは
 * verifyAndGrantPurchaseをもう一度通すだけの正規の検証であり、検証スキップには当たらない。
 * account_token_unavailable・native_purchase_failedはStoreKitの購入自体が成立していない
 * ため、復元を案内しない。
 */
/**
 * [第2回post-QA統合ラウンド P0-2] 第1回QA後の修正では診断ログ(worker側のconsole.error)は
 * 改善したが、UIに表示される文言自体は理由を問わず数種類の汎用メッセージへ丸められており、
 * CEOが実機で再現させてもどの理由コードで失敗したのかをその場で確認できなかった
 * （サーバーログはCEOから見えないため）。各メッセージの末尾に理由コードを常に添えることで、
 * 次に実機で失敗が再現した場合、画面の文言だけで原因を一意に特定できるようにする
 * （コード自体はPurchaseFailureReasonの型安全な値のみ――任意文字列や機密情報は出さない）。
 */
function describePurchaseFailure(reason: PurchaseFailureReason): string {
  const suffix = `（コード: ${reason}）`
  switch (reason) {
    case 'account_token_unavailable':
      return `購入準備に失敗しました。通信状態を確認してもう一度お試しください${suffix}`
    case 'native_purchase_failed':
      return `購入処理に失敗しました。もう一度お試しください${suffix}`
    case 'sign_in_required':
      return `以前のご購入の確認にはサインインが必要です。プロフィール画面でサインイン後、下の「購入情報を復元」をお試しください${suffix}`
    case 'network_error':
    case 'apple_lookup_failed':
    case 'not_configured':
    case 'identity_deleted':
    case 'token_mismatch':
      return `購入の確認中に通信エラーが発生しました。少し時間を置いて、下の「購入情報を復元」をお試しください${suffix}`
    case 'sandbox_not_allowed':
      return `この購入はApple Sandbox環境のものと判定され、現在の設定では確認できませんでした。開発側の設定確認が必要です${suffix}`
    case 'internal_error':
      return `購入の確認処理中にサーバー側で問題が発生しました。開発側の設定確認が必要です。少し時間を置いて、下の「購入情報を復元」もお試しください${suffix}`
    default:
      return `購入を完了できませんでした。しばらくしてから「購入情報を復元」をお試しください${suffix}`
  }
}

/**
 * [本番公開ラウンド] Web版Ver.6の一般公開に伴い、qaPaymentAdapter.startPurchaseを
 * 本番ビルドでは無効化した（qaPaymentAdapter.ts参照、無料でDOPA PASSが付与される穴を
 * 閉じるため）。ボタンを押させてから汎用エラーを出すのではなく、そもそも購入できない
 * ことを事前に正直に伝え、iOS版への誘導（CEO指示のApp Store誘導を兼ねる）に置き換える。
 */
function isRealPurchaseAvailable(): boolean {
  return Capacitor.getPlatform() === 'ios' || __DOPAGAKI_PREVIEW_ENABLED__
}

export function PassPaywallScreen({ source, onBack, onHome, onPurchased }: Props) {
  const [adapter] = useState(() => selectPaymentAdapter())
  const [purchaseAvailable] = useState(isRealPurchaseAvailable)
  const appStoreUrl = getAppStoreUrl()
  const [product, setProduct] = useState<PassProduct | null>(null)
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [restoreMessage, setRestoreMessage] = useState<string | null>(null)
  const now = Date.now()
  const releaseAt = getEffectiveReleaseAtMs()
  const fallbackPrice = getCurrentPassPrice(now, releaseAt)
  const campaignActive = isLaunchCampaignActive(now, releaseAt)
  const daysLeft = daysRemainingInLaunchCampaign(now, releaseAt)
  // StoreKitの実価格が取れた場合は常にそれを最終表示とする（上のクラス doc参照）。取れなければ既存の目安表示。
  const priceText = product?.displayPrice ?? `¥${fallbackPrice.toLocaleString()}`
  const isRealPrice = product?.displayPrice !== undefined

  useEffect(() => {
    trackPassPaywallView(source)
    let cancelled = false
    void adapter.getProducts().then((products) => {
      if (!cancelled) setProduct(products.find((p) => p.id === 'dopa_pass') ?? null)
    })
    return () => {
      cancelled = true
    }
  }, [source, adapter])

  async function handlePurchase() {
    sfx.uiTap()
    setBusy(true)
    setErrorMessage(null)
    setRestoreMessage(null)
    trackPassPurchaseStart()
    const result = await adapter.startPurchase('dopa_pass')
    setBusy(false)
    if (result.ok) {
      onPurchased()
      return
    }
    if (result.reason === 'cancelled') {
      // ユーザー自身がApple購入シートでキャンセルした場合、何かが壊れたかのような
      // エラー表示はしない(既存のUX文言をそのまま変えず、何も表示しないだけに留める)。
      trackPassPurchaseCancel()
      return
    }
    trackPassPurchaseError(result.reason)
    setErrorMessage(isRealPrice ? describePurchaseFailure(result.reason) : '購入を完了できませんでした（QA）')
  }

  async function handleRestore() {
    sfx.uiTap()
    setBusy(true)
    setErrorMessage(null)
    setRestoreMessage(null)
    const result = await adapter.restorePurchases()
    setBusy(false)
    if (!result.ok) {
      // [第2回post-QA統合ラウンド P0-2] 購入時のdescribePurchaseFailureと同じ理由で、
      // 復元失敗時も理由コードを表示する(以前は常に同じ汎用文言で握りつぶしていた)。
      setRestoreMessage(`復元に失敗しました。もう一度お試しください（コード: ${result.reason}）`)
      return
    }
    if (result.restoredCount > 0) {
      setRestoreMessage('購入情報を復元しました')
      onPurchased()
    } else {
      setRestoreMessage('復元できる購入情報が見つかりませんでした')
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-black">
      <NavBar onBack={onBack} onHome={onHome} />

      <div className="flex flex-1 flex-col items-center gap-4 px-6 py-4">
        <h1 className="text-2xl font-black tracking-wide text-amber-300">DOPA PASS</h1>

        {campaignActive && (
          <p className="rounded-full border border-amber-400/50 bg-amber-500/10 px-3 py-1 text-[11px] font-black text-amber-300">
            発売記念価格・リリースから1か月限定（残り{daysLeft}日）
          </p>
        )}

        <div className="flex items-end gap-1">
          {/*
            [第2回post-QA統合ラウンド P1-8] 以前はStoreKitの実価格(displayPrice)が取れると
            「通常価格¥1,980」の取り消し線を一律で消していた——CEOが実機で「キャンペーン
            framingが見えない」と報告した原因そのもの（実機では必ずdisplayPriceが取れる
            ため、常に取り消し線無しの素の価格表示にしかならなかった）。
            実際に課金される額は常にStoreKitのdisplayPrice（priceText、下で使用）が権威であり
            ここでは一切上書きしない——変えるのは「通常価格の参考として¥1,980の取り消し線を
            添えるかどうか」という表示上の付加情報だけ。displayPriceの文字列自体に「¥」が
            含まれる場合（＝日本のストアフロント、またはStoreKit取得前のローカル目安
            フォールバック）だけ¥建ての取り消し線を出す——他のストアフロント(ドル/ユーロ等)
            では当地の「通常価格」をこちらが把握できないため、誤った数字を出さない。
          */}
          {campaignActive && (!isRealPrice || product?.displayPrice?.includes('¥')) && (
            <span className="text-sm font-bold text-white/30 line-through">通常価格¥{DOPA_PASS_STANDARD_PRICE_YEN.toLocaleString()}</span>
          )}
          <span className="text-4xl font-black text-white">{priceText}</span>
          <span className="text-xs font-bold text-white/40">買い切り</span>
        </div>

        {/*
          [post-QA統合ラウンド P2-11] 実機でStoreKit実価格が取れている間は取り消し線の
          表示自体を出さない設計(上記)のため、キャンペーン中でも割引額が実機では一切
          伝わらなくなっていた。ここでは「現在課金される金額」(priceText、常にStoreKitの
          実価格が最優先の権威)には一切触れず、config/dopaPassConfig.tsの固定値
          （DOPA_PASS_STANDARD_PRICE_YEN - DOPA_PASS_LAUNCH_CAMPAIGN_PRICE_YEN）だけを
          使った「キャンペーン自体の説明」として常に表示する——実際の課金額と矛盾しうる
          数字を一切主張しないため、StoreKit実価格の有無に関わらず安全に出せる。
          「非サブスクリプションの買い切り」も明示する(CEO指示)。
        */}
        {campaignActive && (
          <p className="text-[11px] font-bold text-amber-200/80">
            通常価格¥{DOPA_PASS_STANDARD_PRICE_YEN.toLocaleString()}から¥
            {(DOPA_PASS_STANDARD_PRICE_YEN - DOPA_PASS_LAUNCH_CAMPAIGN_PRICE_YEN).toLocaleString()}引きの発売キャンペーン中です
          </p>
        )}
        <p className="text-[10px] font-bold text-white/40">サブスクリプションではありません。1回のお支払いで永久にご利用いただけます。</p>

        {campaignActive && (
          <p className="text-[11px] font-bold text-amber-200/80">今購入すると「初代ドパガキ」Titleが永久に付与されます</p>
        )}

        <div className="w-full max-w-xs space-y-2">
          {VALUE_POINTS.map((point) => (
            <div key={point.title} className="flex items-start gap-2 rounded-xl bg-white/5 px-3 py-2.5">
              <span aria-hidden="true" className="text-lg leading-none">
                {point.icon}
              </span>
              <div className="flex-1 text-left">
                <p className="flex items-center gap-1.5 text-xs font-black text-white">
                  {point.title}
                  {point.comingSoon && (
                    <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-black text-white/50">COMING SOON</span>
                  )}
                </p>
                <p className="text-[11px] leading-snug text-white/50">{point.description}</p>
              </div>
            </div>
          ))}
        </div>

        {errorMessage && <p className="text-xs font-bold text-rose-300">{errorMessage}</p>}
        {restoreMessage && <p className="text-xs font-bold text-sky-300">{restoreMessage}</p>}

        {purchaseAvailable ? (
          <>
            <button
              onClick={handlePurchase}
              disabled={busy}
              className="w-full max-w-xs rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 py-3.5 text-base font-black text-black shadow-[0_6px_0_0_rgba(180,130,0,0.6)] transition-transform active:translate-y-1 active:shadow-[0_2px_0_0_rgba(180,130,0,0.6)] disabled:opacity-60"
            >
              {busy ? '処理中…' : isRealPrice ? `${priceText} で購入` : `${priceText} で購入（QA）`}
            </button>
            <button onClick={() => void handleRestore()} disabled={busy} className="text-xs font-bold text-white/40 underline disabled:opacity-60">
              購入情報を復元
            </button>
            {!isRealPrice && (
              <p className="text-[9px] leading-tight text-white/25">
                ※ Previewの検証用QA購入です。実際の決済は発生しません（iOSアプリでは実際のApp Store決済になります）。
              </p>
            )}
          </>
        ) : (
          <>
            <p className="text-center text-[11px] font-bold text-white/50">現在、DOPA PASSのご購入はiOSアプリからのみご利用いただけます</p>
            {appStoreUrl && (
              <a
                href={appStoreUrl}
                onClick={() => sfx.uiTap()}
                className="w-full max-w-xs rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 py-3.5 text-center text-base font-black text-black shadow-[0_6px_0_0_rgba(180,130,0,0.6)] transition-transform active:translate-y-1 active:shadow-[0_2px_0_0_rgba(180,130,0,0.6)]"
              >
                App Storeでドパガキを開く
              </a>
            )}
          </>
        )}
      </div>
    </div>
  )
}
