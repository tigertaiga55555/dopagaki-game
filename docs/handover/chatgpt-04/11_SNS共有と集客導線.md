# 11. SNS共有・拡散機能

> 根拠区分の凡例: 【コード確認済み】【設定確認済み】【過去記録確認済み】【CEO決定事項】【実機確認済み】【自動テスト確認済み】【未検証】【無効化中】【将来構想】【廃止済み】【確認不能】

## 11.1 共有機能の全種類

ドパガキには、目的が明確に異なる2系統の共有/外部リンク導線が存在する。この区別はコード上も明示的に守られている（`src/share/resultShareLanding.ts` 冒頭コメント「Challenge URL（対戦の誘い）とは意味が異なる」）。

| 系統 | パス | 目的 | 対象コンポーネント |
| --- | --- | --- | --- |
| 結果共有（Result Share） | `/s/:id` | 「この結果を見て／ゲームを知って」という**認知獲得専用**の導線。見た人を対戦に誘わない | `src/screens/ResultShareLandingScreen.tsx` |
| 挑戦状共有（Challenge Share） | `/challenge/:id` | 「この記録を超えろ」という**対戦の誘い**。見た人は該当Challengeのプレイ画面に誘導される | `src/screens/ChallengeReceiveScreen.tsx`（本ファイルの対象外、04/08系ドキュメント参照） |

【コード確認済み】両者はURLのパスプレフィックス自体が完全に別（`RESULT_SHARE_PATH_PREFIX = '/s/'`、Challenge側は別ファイル `src/challenge/url.ts` が管理）。

結果共有の発生源（起点）としては以下が実装されている:
- DOPA RUSH結果画面からの共有（§64/65相当のROUND）
- ENDLESS結果画面からの共有（初級/中級/上級）
- 「結果を共有」ボタン（Web Share API、後述）
- X（旧Twitter）への投稿導線（X intentへのディープリンク）

## 11.2 結果共有（`/s/:id`）の仕組み

### URL生成
`src/share/resultShareUrl.ts`:
```ts
const RESULT_SHARE_PATH_PREFIX = '/s/'
export function buildResultShareUrl(resultId: string): string {
  return `${getApiOrigin()}${RESULT_SHARE_PATH_PREFIX}${resultId}`
}
```
`getApiOrigin()`（`src/config/apiOrigin.ts`）が、Web実行時は`window.location.origin`、iOSネイティブ実行時はビルド時に注入された固定オリジン（`VITE_NATIVE_API_ORIGIN`、未設定時のデフォルトは旧Preview URL）を返す。つまり**同じ関数1つが、Web版Ver.6 PreviewでもiOS版でも常にそのビルドの正しいオリジンを埋め込む**ように設計されている（Challenge URL・友達対戦ルームURLも同じ `apiOrigin.ts` を共有）。

resultIdの生成・保存ロジック自体（どのサーバーエンドポイントがこのIDを発行するか）は未調査——05番ドキュメント（スコア・成績）または別のバックエンド担当範囲を参照。本ファイルはURLの「見せ方・遷移先」のみを対象とする。

### 着地画面の挙動（最重要・直近で仕様変更済み）

【コード確認済み】【CEO決定事項】`src/screens/ResultShareLandingScreen.tsx` のコメントに明記:

> [最終ビルド準備ラウンド] CEO決定済み仕様（以前の「結果専用ページを表示してホームボタンを押させる」仕様から変更）: 通常の結果シェアは、プラットフォームを問わずホーム画面へ直接誘導する——アプリ導入済みiPhoneはアプリのホームへ、Android・PCはWeb版のホームへ。

実装は非常に薄い:
```tsx
function AutoRedirectToHome({ onHome }: { onHome: () => void }) {
  useEffect(() => { onHome() }, [onHome])
  return null
}
export function ResultShareLandingScreen({ onHome }: Props) {
  return (
    <ShareLandingGate>
      <AutoRedirectToHome onHome={onHome} />
    </ShareLandingGate>
  )
}
```
つまり**結果表示用の専用UIは既に撤去済み**で、`ShareLandingGate`を一度通した後、必ずホームへ自動遷移する。「結果の内容そのものを見せる」役割はSNS側のOGP/画像プレビュー（§11.4）に完全に委譲されている。

【過去記録確認済み】→【現行実装では廃止済み】の差異: 過去のタスク履歴（#201, #215, #237）を見ると、この画面は複数ラウンドを経て仕様が変遷している——
1. 当初: 結果カードをフルで表示し、ユーザー自身がホームボタンを押す仕様
2. 中間: Web/App選択＋結果表示を組み合わせたPlan B
3. 現行（#237「結果シェア: ネイティブでホーム直接誘導に修正」）: 全プラットフォーム共通で即ホーム誘導

ChatGPT側が古い仕様書（結果カード表示あり）を持っている場合、**現行コードとは異なる**ので要注意。

### アプリ/Web選択ゲート（`ShareLandingGate`）

【コード確認済み】`src/components/ShareLandingGate.tsx` と `src/share/resultShareLanding.ts` が共通ロジックを提供し、結果共有・Challenge共有の両方から使われる。

`resolveShareLandingDestination()` の判定ロジック:
```ts
if (appStoreUrl && isIOS() && !isNativePlatform()) return { kind: 'ios-app-or-web-choice', appStoreUrl }
return { kind: 'web' }
```
つまり分岐が発生するのは「iOS Safari等（isIOS()がtrue）」かつ「ネイティブアプリの中ではない（isNativePlatform()がfalse）」かつ「App Store URLが設定済み（`VITE_APP_STORE_URL`、ビルド時env変数）」の3条件すべてを満たす場合のみ。

- **Android・PCからのアクセス**: `isIOS()`がfalseのため、常に`{kind:'web'}`——選択UIは出さず、即Web版を表示（結果共有なら即ホームへ）。
- **iOSネイティブアプリ内からのアクセス**（Universal Linksで既にアプリが開いた場合）: `isNativePlatform()`がtrueのため、常に`{kind:'web'}`相当のフォールスルー——「既にアプリの中にいる人にアプリで開きますかと聞く、壊れたUX」を避けるための明示的なガード（#223横断監査で発見・修正、コード内コメントに経緯あり）。
- **iOS Safari等、未インストール想定**: `VITE_APP_STORE_URL`が設定されていれば「アプリで開く（App Store）」「このままWebで見る」の2択UIを表示。未設定（=本番未公開の間）は常に`{kind:'web'}`——**つまり現状、審査提出前のこのビルドではApp Store URLがまだ存在しないため、この2択UIは実質的に一度も表示されない状態にある**（公開後、CEOが`VITE_APP_STORE_URL`を設定した瞬間から有効化される設計）。

【コード確認済み】「アプリで開く」ボタンは`VITE_APP_STORE_URL`への通常の`<a href>`リンクであり、独自のURL Scheme起動試行は行わない。理由はコード内コメントに明記: Universal Linksがサードパーティ製インアプリブラウザ（X等）で抑制されるケースと「未インストール」を確実に見分ける方法がWeb側JSには無いため、カスタムスキーム起動試行のような不安定な手法を採用せず、常に正直に2択を提示する方針（CEO指示の文言どおり、とコードコメントに明記）。

### Universal Links / Associated Domains

【コード確認済み】サーバー側: `src/worker/appleAppSiteAssociation.ts`
```ts
const BUNDLE_ID = 'com.yugonakai.dopagakigame'
export function buildAppleAppSiteAssociation(teamId?: string): string {
  const resolvedTeamId = teamId?.trim() || 'TEAMID_PLACEHOLDER'
  return JSON.stringify({ applinks: { apps: [], details: [{ appID: `${resolvedTeamId}.${BUNDLE_ID}`, paths: ['/challenge/*', '/s/*'] }] } })
}
```
Team IDは`env.APPLE_TEAM_ID`（Workerシークレット）から読み、未設定ならプレースホルダーのまま（Universal Linksは無効だが他機能には影響しない設計）。

【コード確認済み・本セッションで直接確認】本番環境（独立したCloudflare Worker `dopagaki-game-production`）では、このWorkerシークレットが実際に設定され、AASAが実Team IDを含んで配信されていることをスモークテストで確認済み（今回の本番環境構築作業の記録）。

クライアント側: `ios/App/App/App.entitlements` の `com.apple.developer.associated-domains` に `applinks:dopagaki-game-production.tiger-taiga-55555.workers.dev` を設定済み（**本番カットオーバー作業で更新したばかりの値。`ios/capacitor.config.ts`のコメントは旧Preview URL（`ver6-dopagaki-game...`）を参照したまま更新されておらず、現行のentitlementsの実際の値と食い違っている——これは古いドキュメント（コードコメント）と現行設定の実差異として報告する**）。

Universal Links有効化にはサーバー側（AASA）とクライアント側（entitlements + Xcode Associated Domains capability）の両方が揃う必要がある、という点はコード内コメントに明記されている。

### SNS側（サードパーティブラウザ）の既知の制約

【コード確認済み・コードコメントに明記】X等のインアプリブラウザの多くは、既知の挙動としてUniversal Linksの発火自体を抑制し、常にその場のWebView内でリンクを開く。これは本アプリ固有の不具合ではなくiOS/各SNSアプリ側の仕様であり、`resultShareLanding.ts`のコメントに詳述されている。したがって「Xでシェアされたリンクをタップしてもアプリが開かない」という現象は、多くの場合はアプリ未導入ではなく、この抑制によるもの——この2つをWeb側JSから確実に区別する方法は無いため、上記の2択UIで対応する設計になっている。

## 11.3 挑戦状共有（`/challenge/:id`）との差異（概要のみ、詳細は08系ドキュメント）

- 着地画面は`ShareLandingGate`を共通で使うが、ゲートの後に表示される内容が異なる（結果共有は即ホーム、Challenge共有はそのChallengeの受信/プレイ導線）。
- URLビルダーが別ファイル（`src/challenge/url.ts`、本ファイルでは内容未確認——08番ドキュメント参照）。

## 11.4 OGP（Open Graph）/ シェア画像

【コード確認済み】クローラー（X等のリンクプレビュー取得ボット）にだけ、人間用のSPA配信とは別に、Worker自身がOGPメタタグと動的PNG画像を生成して返す仕組みが存在する（`wrangler.toml`の`run_worker_first`に`/s/*`・`/challenge/*`を明示的に含めている理由そのもの）。

関連ファイル:
- `src/worker/ogpCard.ts` — OGPカードの構造定義
- `src/worker/ogImageHtml.ts` — 画像生成用のHTML組み立て
- `src/worker/ogImageRenderer.ts` — 実際のPNGレンダリング（`workers-og`パッケージを使用、`package.json`の依存関係に明記）
- ルーティング: `/s/:id/image.png`・`/challenge/:id/image.png`（`src/worker/index.ts`の正規表現ルート）

人間の実ブラウザがこれらのパスにアクセスした場合は、Worker内のクローラー判定に外れるため`env.ASSETS.fetch(request)`へフォールスルーし、通常のSPA（React側のルーティング）がそのまま動作する——`wrangler.toml`のコメントに明記された設計。

OGP画像の内容詳細（DOPA%やSTREAK等の実際の表示内容、レイアウトの変遷）は未確認——05/08系ドキュメントまたは別途の画像生成担当範囲を参照。

## 11.5 ネイティブ共有・X投稿導線

- 「結果を共有」ボタン: Web Share API（`navigator.share()`相当）を使った、OS標準の共有シートを開くボタン（タスク履歴 #99「結果を共有 (Web Share API) button」で追加）。具体的な呼び出しコードの詳細（`src/share/`配下の別ファイル）は本調査では未確認——必要なら追加調査が必要。
- Xへの投稿: X intent（`https://x.com/intent/tweet?...`形式のURL）を開く導線。共有文言の具体的なテンプレート文字列（DOPA TYPE・DOPA%を含む）は本ファイルでは未確認——05番（スコア）または04番（実績/称号）ドキュメントで共有文言に触れている可能性がある。**ChatGPT④は、共有文言の正確な現在のテキストが必要な場合、`src/share/`配下のファイルを直接grepして確認すること**（本ドキュメントは導線の仕組みを確認したもので、文言そのものの悉皆調査は範囲外）。

## 11.6 公開後に設定・確認が必要な項目（CEO確認事項）

| 項目 | 現状 | 公開後に必要な作業 |
| --- | --- | --- |
| `VITE_APP_STORE_URL` | 未設定（本番未公開のため実在するURLが無い） | App Store審査通過・公開後、実際のApp Store URLをこの環境変数に設定する。設定した瞬間からiOS Safari訪問者への2択UIが自動的に有効化される（コード変更不要） |
| Universal Links本番ドメイン | 本番Worker（`dopagaki-game-production...`）を指すよう設定済み（entitlements・AASA双方で確認済み） | 追加作業なし（本番環境構築ラウンドで完了済み） |
| `capacitor.config.ts`のコメント | 旧Preview URLを参照した古い記述のまま | コードコメントの実害は無いが、将来の読者の誤解防止のため更新を推奨（必須ではない） |

## 11.7 Preview URL混入防止について

ユーザーの依頼書にある「Preview URL混入防止」という項目について: `getApiOrigin()`の設計自体が、Web版は常に`window.location.origin`（今動いているそのオリジン）を使い、iOS版は明示的にビルド時env変数で注入する方式のため、**「どこかにPreview URLがハードコードされて本番ビルドに混入する」という種類の不具合は構造的に起きにくい設計**になっている。ただし、`ios-testflight.yml`のビルドステップで`VITE_NATIVE_API_ORIGIN`を明示的に渡し忘れた場合は、`apiOrigin.ts`内のデフォルト値（現在はPreview URL）にフォールバックする——このデフォルト値自体がまだPreview URLを指している点は、将来本番が完全に安定稼働したタイミングで、デフォルト値自体を本番URLに切り替える判断をCEOが行う余地がある（現状は「明示的に渡さなければPreviewへ安全にフォールバックする」という意図的な安全策であり、不具合ではない）。
