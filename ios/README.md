# iOS native project（Capacitor）

このディレクトリは `npx cap add ios`（Capacitor 9、SPM構成）で生成したXcodeプロジェクトそのもの。
Linux上の開発コンテナでは`npx cap add ios`自体は成功する（テンプレートのコピーだけなので）が、
実ビルド・署名・シミュレータ起動・TestFlightアップロードにはmacOS + Xcodeが必須（Capacitor 9は
Xcode 27+を要求、Apple側も2026-04-28以降のApp Store提出でXcode 26+/iOS 26 SDKを要求）。

## 実機ビルド前に毎回必要な作業（Macで）

```sh
npm run build          # Webビルド（dist/生成）
npx cap sync ios       # dist/をios/App/App/publicへコピー + ネイティブ依存を同期
npx cap open ios       # Xcodeで開く
```

`ios/App/App/public`は`dist`の単純コピーであり、ビルド成果物のため`.gitignore`済み
（`npx cap sync`/`npx cap copy`が毎回作り直す。手でコミットしない）。

## CocoaPods不使用

Capacitor 8以降のデフォルトはSwift Package Manager（`CapApp-SPM/`）。CocoaPodsは使っていない
（プラグインが要求しない限り、`pod install`は不要）。

## Node要件

`@capacitor/cli@9.0.0`はNode >=24を**強制**する（Node 22ではCLI自体が起動を拒否する、警告ではなく
fatal error）。このリポジトリのCI（`.github/workflows/cloudflare-preview-ver6.yml`）は現状Node 22を
使っており、Web側のビルド・デプロイには影響しないが、CI上で`npx cap sync`等を将来実行する場合は
Node 24へのアップグレードが必要。

## TestFlightまでのビルドパイプライン（GitHub Actions）

`.github/workflows/ios-testflight.yml`（Node 24・macOS runner・`workflow_dispatch`のみ）が
`npm run build` → `npx cap sync ios` → `fastlane beta`（署名はmatch readonly、
TestFlightへアップロード）まで一気通貫で実行する。署名は`ios/fastlane/Fastfile`、
アカウント情報は`ios/fastlane/Appfile`参照。

以下のGitHub Secretsが全て揃うまでは、このワークフローは警告を出して自動的に
スキップする（空のSecretsでmatch/fastlaneを呼んで失敗させない設計）:

| Secret名 | 内容 | 備考 |
| --- | --- | --- |
| `APPLE_TEAM_ID` | Apple Developer PortalのTeam ID（10桁） | CEO確認事項 |
| `APP_STORE_CONNECT_KEY_ID` | App Store Connect APIキーのKey ID | CEOが発行 |
| `APP_STORE_CONNECT_ISSUER_ID` | 同Issuer ID | 同上 |
| `APP_STORE_CONNECT_KEY_CONTENT` | 同`.p8`ファイルをBase64エンコードした文字列 | 同上 |
| `MATCH_GIT_URL` | 署名証明書を保管する専用の非公開Gitリポジトリ（HTTPS URL） | 新規作成が必要 |
| `MATCH_PASSWORD` | match暗号化用パスフレーズ | CEOが新規に決める |
| `MATCH_GIT_BASIC_AUTHORIZATION` | GitHub Actions実行者から上記リポジトリへの読み取り専用アクセス用。`username:fine-grained-PAT`をbase64エンコードした文字列 | そのリポジトリだけに読み取りアクセスを絞ったfine-grained PATを発行して作る |

Xcode側の署名方式は「`xcodebuild -allowProvisioningUpdates`による都度自動発行」ではなく
`fastlane match`を採用した。CI実行のたびに新しい証明書を発行する方式は、Appleの証明書発行数
上限に繰り返しのCI実行で抵触しうるため避けた。

## DOPA PASS購入が"sandbox_not_allowed"で弾かれていた根本原因（確定・修正済み）

3ラウンドに渡り再現し続けていたDOPA PASS購入失敗の真の根本原因が、CEOの実機
再テストで得られた具体的なエラーコード"sandbox_not_allowed"をきっかけに確定した。

**根本原因**: `.github/workflows/cloudflare-preview-ver6.yml`がver6 Preview Workerの
デプロイに使っている`npx wrangler preview`（Cloudflare Workers Previews、open beta、
`wrangler deploy`/`wrangler dev`とは別の配信経路）は、wrangler.tomlのトップレベル
`[vars]`を一切継承しない（[Cloudflareの公式ドキュメント](https://developers.cloudflare.com/workers/previews/configuration/)
の通り、非シークレット変数を渡す唯一の手段は`--var`フラグ）。実際にデプロイ済みの
`preview-output.json`（Cloudflare自身のデプロイAPIレスポンス）を直接確認した結果、
`env`一覧に`APPLE_IAP_ALLOW_SANDBOX`・`ENVIRONMENT`のどちらも存在しないことを
確認——つまり`worker/appleIap.ts`の
`info.environment === 'Sandbox' && env.APPLE_IAP_ALLOW_SANDBOX !== 'true'`判定が
常にtrueになり、Sandbox購入が全て`sandbox_not_allowed`で弾かれていた。

**修正**: 同ワークフローの`wrangler preview`呼び出しに
`--var APPLE_IAP_ALLOW_SANDBOX:true`を追加し、ver6 Preview Workerのみ再デプロイした。
修正後の`preview-output.json`で`"APPLE_IAP_ALLOW_SANDBOX": { "text": "true", "type":
"plain_text" }`が実際に`env`一覧へ現れることを確認済み。

**スコープ**: このフラグはver6 Preview専用ワークフローにしか存在せず、本番
（Web Production Ver.5/main、将来追加される本番wrangler.toml環境）の`wrangler deploy`
経路には一切影響しない——本番ユーザーへSandbox許可が漏れる経路にはならない。
restore-purchasesも`worker/index.ts`の同一エンドポイント・`verifyAndGrantPurchase()`
内の同一ゲートを通るため、別途の修正は不要（今回の修正で新規購入・restoreの
どちらも直る）。

**iOS/クライアント側は無変更**——サーバー側（Cloudflare Worker）の設定・デプロイのみの
修正のため、ビルド番号は1.0(4)のまま。CEOは既存のTestFlightビルド1.0(4)の
まま再テスト可能（Workerの再デプロイは完了済み）。

## 署名無しのビルド疎通確認（GitHub Actions）

`.github/workflows/ios-build-check.yml`（`workflow_dispatch`のみ）は、Apple Developer/
App Store Connect関連のSecretsを一切使わず、`CODE_SIGNING_ALLOWED=NO`でシミュレータ向けに
ビルドするだけの疎通確認。Capacitor 9・Node 24・Xcode・SPM・iOS SDKの組み合わせが実際に
ビルド可能かどうかを、CEOの初期設定（Apple Developer Program・証明書・App Store Connect
APIキー等）を待たずに確認できる。ios-testflight.ymlより先に、こちらを一度実行して
グリーンであることを確認するのが望ましい。

## AdMob（Phase11）

`App/App/Info.plist`の`GADApplicationIdentifier`は、CEOから実際のAdMob App IDが
提供されるまでの仮置きとして、Googleが公式に配布している常時安全なテスト用App ID
（`ca-app-pub-3940256099942544~1458002511`）を入れている。本番配信前に、CEOから
提供される実App IDへこの1行だけを差し替える（`src/config/adMobConfig.ts`の
各広告ユニットID側は`VITE_ADMOB_*_AD_UNIT_ID`環境変数で既に差し替え可能な設計なので、
そちらはビルドコマンド側の変更だけで済む）。

`SKAdNetworkItems`はGoogle自身のSKAdNetwork識別子（`cstr6suwn9.skadnetwork`）のみを
登録している——このアプリはAdMobを直接利用するのみでメディエーションを使っていないため。
将来メディエーションを導入する場合は、各メディエーションパートナーのSKAdNetwork識別子を
追加する必要がある。

`ios-build-check.yml`はシミュレータ向けの署名無しビルドのみで、アプリを実際に起動
（＝`AdMob.start()`やATT許諾プロンプトを実行）しないため、Info.plistの設定漏れによる
起動時クラッシュはこのCIでは検出できない。実機/シミュレータでの起動確認、またはTestFlight
配信後の確認が別途必要（CEOまたはXcodeを持つ担当者による手動確認）。

## Universal Links / AASA（post-QA統合ラウンド P3-13）

共有URL（`/challenge/:id`・`/s/:id`）をタップした時、アプリがインストール済みの端末では
ブラウザを経由せずアプリへ直接遷移する機能。3箇所が揃って初めて動く:

1. **`ios/App/App/App.entitlements`**: `com.apple.developer.associated-domains`に
   `applinks:ver6-dopagaki-game.tiger-taiga-55555.workers.dev`を宣言済み（Associated
   Domainsケイパビリティ自体は`ios/fastlane/Fastfile`の`ensure_associated_domains_capability`
   がApp Store Connect API経由で自動的にApp IDへ有効化する——`ensure_apple_sign_in_capability`
   と同じ仕組み）。
2. **`src/worker/appleAppSiteAssociation.ts`**（`/.well-known/apple-app-site-association`を
   配信）: appIDの中のTeam ID部分は、Workerシークレット`APPLE_TEAM_ID`から読む
   （**CEO確認事項**: `wrangler secret put APPLE_TEAM_ID`で、fastlane/GitHub Secretsの
   既存`APPLE_TEAM_ID`と同じ10桁の値を設定する——別名の同じ値を2箇所に置くだけで、
   コード変更は一切不要）。未設定の間はプレースホルダーのままで、Universal Linksは
   無効なだけ（他の機能には一切影響しない）。
3. **Apple Developer Portal側のApp ID Capability**: `ensure_associated_domains_capability`
   lane（`init_signing`から自動的に呼ばれる）が有効化を試みるが、新しいCapabilityは
   プロビジョニングプロファイルの生成時点のスナップショットに焼き込まれるため、
   既存のTestFlightビルドに反映するには**CEOが`ios-match-init.yml`をもう一度実行する**
   必要がある（Sign In with Apple Capability追加時と同じ前提）。

**本番カットオーバー時（P4-16、CEO承認事項）の注意**: 上記のドメイン
（`ver6-dopagaki-game.tiger-taiga-55555.workers.dev`、現状はPreview Worker）は
`config/apiOrigin.ts`の`DEFAULT_NATIVE_API_ORIGIN`（実機ビルドが共有URL生成に使う
オリジン）と常に一致させる必要がある。本番ドメインへ切り替える際は、
entitlements・AASA（Team ID）・`VITE_NATIVE_API_ORIGIN`ビルド時環境変数の3つを
セットで更新すること——1つだけ変えるとUniversal Linksが壊れる（存在しないドメインを
指す、または本番ドメインのAASAがPreviewのTeam IDのままになる等）。

## Google Sign-Inブランディング / OAuth同意画面（post-QA統合ラウンド P4-14）

監査の結果、2つの問題を発見・切り分けた:

**コードで修正した問題**: ネイティブ版サインインボタン（`src/auth/NativeSignInButtons.tsx`）
がプレーンテキストのみで、GoogleのSign in with Googleブランドガイドライン
（https://developers.google.com/identity/branding-guidelines）が必須とする公式"G"ロゴマークを
一切含んでいなかった（Web版の`GoogleSignInButton.tsx`はGoogle Identity Servicesの
`renderButton()`——Google自身が描画する公式ボタン——を使っているため元々問題なし。
この問題はネイティブ版だけが自前でボタンUIを組んでいたために発生していた）。
公式Googleロゴ・Apple公式ロゴ（Sign in with AppleのHuman Interface Guidelinesも同様に
ロゴ表示を要求する）をどちらも追加済み。コード変更だけで完結する問題だったため、
CEOの追加作業は不要。

**コードでは直せない、CEO確認事項（Google Cloud ConsoleのOAuth同意画面「ブランディング」タブ）**:

| 項目 | 現状 | 必要な対応 |
| --- | --- | --- |
| プライバシーポリシーURL | **解決済み（第2回post-QA統合ラウンド P3-11、CEO承認済み）**: `/legal/privacy`・`/legal/terms`からドラフト注記を撤去し、退会・データ削除/不正利用対策/知的財産権の実態に即した内容を加筆済み（`src/worker/legalPages.ts`）。このVer.6 Preview Worker上では対応不要 | 下記「dopagakigame.comに対するGoogleブランディング確認の指摘」参照——`dopagakigame.com`（本番Ver.5）側には legalPages機能自体が存在しないため、別途CEO対応が必要 |
| ユーザーサポートメール | **解決済み（最終ビルド準備ラウンド）**: CEOが正式なサポート窓口`torachanai.27@gmail.com`を確定し、`/support`ページに反映済み（`src/worker/legalPages.ts`） | Google Cloud ConsoleのOAuth同意画面にも同じアドレスを入力する必要がある（コードでは直せない、CEO操作） |
| ホームページURL | 現在のPreview Worker URL（`https://ver6-dopagaki-game.tiger-taiga-55555.workers.dev/`、SPAのルート）をそのまま使える | 対応不要（本番カットオーバー時はドメインが変わる点に注意） |
| 認可済みドメイン | 上記ドメインをGoogle Cloud Consoleへ登録する必要がある | CEO操作（Search Console等によるドメイン所有権確認を含む場合がある） |
| アプリのロゴ画像 | 未アップロード | Google Cloud Console側でロゴ画像をアップロードする必要がある |

**補足**: 現在のGoogle Sign-Inが要求するスコープは`openid`/`profile`/`email`相当の非機密
スコープのみ（`@capawesome/capacitor-google-sign-in`の`GoogleSignIn.initialize()`・
`signIn()`はどちらもカスタムスコープを一切指定していない、`src/auth/nativeSignIn.ts`参照）
——Googleの「本番公開」審査（ブランディング確認）が必須になるのは主に100人を超える
一般ユーザーへ公開する場合であり、現在のCEOによるTestFlight実機QA（100人未満の
テスターのみ）の段階では、OAuth同意画面が「テスト」ステータスのままでも
Googleアカウントでのサインイン自体は問題なく動作する（ただし「このアプリは
Googleで確認されていません」という警告画面がテスターに表示される——動作上の
不具合ではなく、Googleの仕様どおりの挙動）。

### dopagakigame.comに対するGoogleブランディング確認の指摘（第2回post-QA統合ラウンド P3-12）

CEOより、Googleのブランディング確認（OAuth同意画面の審査）が
`dopagakigame.com/legal/privacy`・`dopagakigame.com/legal/terms`に対して
「プライバシーポリシーへのリンクがホームページに無い」「プライバシーポリシーURLが
応答しない」「内容が不十分」「ホームページがログインページと誤認識される」
という指摘を返した、との報告を受けた。

**根本原因を特定した（コードで直接は修正できない）**: `dopagakigame.com`は
`main`ブランチ（Web Production Ver.5、実際に稼働中のゲーム）がデプロイされている
本番ドメインであり、本ラウンドおよび先行する複数ラウンドで追加した
`/legal/privacy`・`/legal/terms`・`/support`（`src/worker/legalPages.ts`）と
Google/Apple Sign-In機能自体が、**`main`ブランチには一切存在しない**
（`git cat-file -e origin/main:src/worker/legalPages.ts`で確認済み、ファイルごと
存在しない）。つまりGoogleの指摘はそのまま事実で、`dopagakigame.com`には
そもそもプライバシーポリシーページが実在しない（ので「応答しない」「内容が
不十分」はその通り）。

このセッションは「本番（Web Production Ver.5/main/production）への変更は
CEOの明示的な承認が無い限り一切行わない」というこのラウンドの方針、かつ
このセッションのブランチ運用上`main`へ直接pushする権限が無いため、
`dopagakigame.com`側を直接修正することはできない（誤って本番の稼働中ゲームに
触れるリスクを避けるため、意図的に行っていない）。

**CEOが選べる対応（どちらもコード変更は完了済み・あとはコンソール操作のみ）**:
1. **（推奨・即時対応可）** Google Cloud ConsoleのOAuth同意画面の
   プライバシーポリシーURL・利用規約URL・ホームページURLを、一時的に
   このVer.6 Preview Worker（`https://ver6-dopagaki-game.tiger-taiga-55555.workers.dev/legal/privacy`
   等）へ向け直す。このラウンドで内容監査・ドラフト注記撤去まで完了済み
   （本READMEの「Google Sign-Inブランディング」節の表を参照、プライバシー
   ポリシーURLの行は解決済みへ更新した）。
2. 下記「本番カットオーバー準備状況」の手順に沿って、CEO承認のもとVer.6一式を
   `dopagakigame.com`へ正式にカットオーバーしてから、本番ドメイン上の
   URLをそのまま使う（この場合は上記1の一時変更は不要になる）。

## Full App Review readiness audit（post-QA統合ラウンド P4-15）

terms/privacy/data/manifestsの観点で監査した結果の記録。

**CapApp-SPM/Package.swiftについて（確認済み・対応不要）**: このファイルは
`capacitor-ios`しか依存に持っておらず、一見すると`@capgo/capacitor-admob`・
`@capawesome/capacitor-google-sign-in`・`@capawesome/capacitor-apple-sign-in`の
ネイティブコードが全くリンクされていないように見えた。しかし——
(1) ファイル冒頭に"DO NOT MODIFY THIS FILE - managed by Capacitor CLI commands"と
明記されている通り、`npx cap sync ios`実行のたびにCapacitor CLIが自動再生成する
ファイルであり、手で直す対象ではない、
(2) 上記3パッケージはいずれも`node_modules/<pkg>/Package.swift`を持つSPM対応
プラグインであり、Capacitor 7+の自動SPM統合の対象になる、
(3) 実際のビルド経路（`.github/workflows/ios-testflight.yml`・`ios-build-check.yml`・
`ios-match-init.yml`）は全て`npx cap sync ios`をビルド直前に毎回実行しており、
かつ実機TestFlightビルド（#186で既に成功済み）はこれらのプラグインのネイティブ
機能（AdMob・Google/Apple Sign-In）を実際に含んでいる前提で動いている——
以上から、リポジトリにコミットされているPackage.swiftが古い（stale）のは
単なる見た目の問題であり、実際のビルドでは`cap sync`がmacOS runner上で都度
正しい状態へ作り直している、と判断した。確証はXcode実機ビルドでしか取れないため
（#186が既に実機ビルド成功の実績を持つことを根拠に）あくまで「高確度」の判断として
記録する。

**Privacy Manifest（PrivacyInfo.xcprivacy）**: 2024年春以降、Appleは特定の
「Required Reason API」（UserDefaults等）を使うアプリ/SDKにPrivacy Manifestの
同梱を要求している。このプロジェクトのAppターゲット自体に独自のネイティブコードは
無く（Capacitor WebView + 公式プラグインのみ）、各プラグインが自分自身の
Privacy Manifestを同梱する責務を負う（SPM配布の前提）。App Store Connectへの
実際のアップロード時に、不足があれば警告（ITMS-91061等）として表示される——
これはXcode/App Store Connect側でしか検出できず、このセッション（Linux、Xcode無し）
では確証を持てない。CEOまたはXcodeを持つ担当者が次回のTestFlightアップロード時に
Xcode OrganizerもしくはApp Store Connectの警告を確認し、不足があればその時点で
対応する（事前に確証のないPrivacy Manifestを憶測で作成するのは、不正確な
プライバシー開示を行うことになり、無いよりも悪いため、このラウンドでは作成しない）。

**App Store Connect「Appのプライバシー」データ種類申告ドラフト**: 実装・収集実態
（`src/worker/legalPages.ts`のプライバシーポリシー本文と一致させた）に基づく
申告内容の下書き。実際の入力はApp Store ConnectのWeb画面でCEOが行う必要がある。

| データ種類 | 収集有無 | 本人との紐付け | 用途 |
| --- | --- | --- | --- |
| メールアドレス | Google/Appleサインイン利用時のみ | あり（アカウントに紐付く） | App機能（複数端末間のデータ引き継ぎ） |
| ユーザーID（playerId/accountId） | あり | あり | App機能 |
| デバイスID（広告識別子IDFA） | ATT許諾時のみ | あり（トラッキング目的） | サードパーティ広告（AdMob） |
| 購入履歴 | DOPA PASS購入時 | あり | App機能（購入の復元・検証） |
| ゲームプレイコンテンツ（実績・称号・対戦記録） | あり | あり | App機能 |
| 使用状況データ | あり（Google Analytics） | 原則なし（個人を特定できる情報を含めない） | 分析 |
| 診断データ | 収集なし | － | － |
| 連絡先・健康・位置情報・閲覧履歴等 | 収集なし | － | － |

## Full App Review readiness audit v2（第2回post-QA統合ラウンド P3-13）

P4-15（上記）以降に実装した内容（P0〜P2の各修正、legal pages内容監査・ドラフト
注記撤去、共有フローのApp Store外部リンク追加）を踏まえた再監査。新たに
ガイドライン抵触の懸念が出た箇所は無かったが、確認した内容と、CEOがApp Store
Connectへそのまま使える資料を以下に記録する。

**共有フロー（P1-9）の外部App Storeリンクについて（Guideline 3.1.3 / 4.x再確認）**:
`AppOrWebChoice`の「アプリで開く」は`VITE_APP_STORE_URL`（Appleの公式App Store
URL）への通常の`<a href>`リンクであり、決済・外部課金導線ではなく単なる
アプリ誘導リンク（Smart App Banner相当）のため、外部リンク・代替課金関連の
ガイドライン（3.1.3/4.5.4等）には抵触しない。コード変更は不要と判断。

**Guideline 4.8（Login Services）再確認**: Google Sign-Inを提供しているため
Sign in with Appleの同格提供が必須——既に`src/auth/nativeSignIn.ts`・
`NativeSignInButtons.tsx`で両方を実装済み（P4-14で確認済み、本ラウンドでの
変更なし）。取得スコープも`openid`/`profile`/`email`相当のみで変更なし。

**Guideline 5.1.1(v)（アカウント削除）再確認**: 第2回ラウンドのP0-4で
「削除ボタンを押しても実際にはデータが消えない」という不具合を修正済み
（`AccountScreen.tsx`、サーバー側`worker/`の削除エンドポイント）。ゲスト
（サインイン未連携）でも「この端末のデータを削除」は常に導線が出る——
実装自体は`src/screens/AccountScreen.tsx:134-137`のコメント通り元々
Guideline 5.1.1(v)を意識した設計であり、今回は「導線はあるが実際には
削除されない」という中身の不具合を直したのみ（導線の設計自体は変更なし）。

**App Privacy（Appのプライバシー）申告ドラフト v2 ——
Apple公式カテゴリ（App Store Connect「Appのプライバシー」の実際の選択肢）に
沿って再整理**。P4-15版（上記の表）を、Appleが実際にApp Store Connect上で
提示する大分類（連絡先情報/識別子/購入/ユーザーコンテンツ/使用状況データ/
診断）に合わせて書き直したもの。実装・収集実態に変更は無いため内容は同一だが、
CEOがApp Store Connectの画面でどの選択肢をチェックすればよいかが分かる粒度へ
揃えた:

| Appleの大分類 | 小分類 | 収集有無 | 本人との紐付け | トラッキング目的 |
| --- | --- | --- | --- | --- |
| 連絡先情報 | メールアドレス | Google/Appleサインイン利用時のみ | あり | いいえ |
| 識別子 | ユーザーID（playerId/accountId、サーバー発行） | あり | あり | いいえ |
| 識別子 | デバイスID（広告識別子IDFA） | ATT許諾時のみ | あり | **はい**（AdMob広告配信・測定目的） |
| 購入 | 購入履歴（DOPA PASS） | DOPA PASS購入時のみ | あり | いいえ |
| ユーザーコンテンツ | その他のユーザーコンテンツ（ニックネーム・アバター選択・実績/称号・対戦記録・Challenge） | あり | あり | いいえ |
| 使用状況データ | 製品とのやり取り（プレイ開始・実績解除・DOPA%到達度等、Google Analytics） | あり | 原則なし（個人特定情報を含めない） | いいえ |
| 使用状況データ | 広告データ（広告の表示・クリック、AdMob） | 広告表示時のみ | ATT許諾時のみあり | **はい**（AdMob） |
| 診断 | クラッシュデータ・パフォーマンスデータ | 収集なし（独自のクラッシュレポーターSDKは未導入） | － | － |
| （収集なし） | 健康・位置情報・閲覧履歴・検索履歴・連絡先・金融情報・機密情報 | 収集なし | － | － |

「トラッキング目的」が「はい」の行があるため、App Store Connectの
「トラッキングに使用されますか？」設問には「はい」を選択し、ATT許諾状況との
整合（UMP/ATT実装は既存、Phase12で対応済み）を保つ必要がある——ATTで
拒否された場合はIDFAを使わない設計（`src/ads/`参照、既存のまま変更なし）。

**レビュー担当者向け注記ドラフト（App Store Connect「App Review情報」の
メモ欄にそのまま貼り付け可能）**:

> 本アプリはログイン不要でゲストのままメイン機能（DOPA RUSH/ENDLESSモード等）を
> プレイ可能です。Google/Appleサインインは任意で、複数端末間のデータ引き継ぎ
> （DOPA PASSの利用権・Heart残高）のみに使用します。アプリ内課金「DOPA PASS」は
> 買い切り型の広告非表示+機能解放で、Sandbox環境でのテスト購入に対応しています。
> アカウント削除は「プロフィール」画面の「アカウント連携」ボタンから開く
> 「アカウント」画面の「データの削除」から、サインインの有無に関わらず
> いつでも行えます。

上記はドラフトであり、実際の入力・送信はCEOがApp Store Connect上で行う
必要がある（本文中のサインインの有無によるメニュー名・導線は実装と照合済み）。

## 本番カットオーバー準備状況（post-QA統合ラウンド P4-16）

**CEOの明示的な承認が無い限り、本番（Web Production Ver.5/main/production）への
変更は一切行わない**——このセクションは「カットオーバー時に何をセットで変える
必要があるか」の準備チェックリストであり、実際の切り替え作業そのものではない。

| 項目 | 現状 | カットオーバー時に必要な作業 |
| --- | --- | --- |
| 暗号化輸出申告（`ITSAppUsesNonExemptEncryption`） | **完了**（このラウンドでInfo.plistへ追加、`false`＝標準HTTPS/TLS以外の独自暗号化は無し） | 対応不要（実装が変わらない限りこのまま） |
| Cloudflare Workerの本番環境 | wrangler.tomlにはPreview環境（`ENVIRONMENT=preview`・`APPLE_IAP_ALLOW_SANDBOX=true`）しか存在しない | CEOが本番用の`[env.production]`等を新設し、`APPLE_IAP_ALLOW_SANDBOX`を省略（Sandbox取引を拒否させる）。D1/Durable Objectsも本番用に別途プロビジョニングが必要 |
| 実機ビルドのAPIオリジン（`VITE_NATIVE_API_ORIGIN`） | 未設定＝Preview Worker URLを指す（`config/apiOrigin.ts`） | 本番Workerの実URLをビルドコマンドへ渡す |
| Universal Links（Associated Domains・AASA） | 現在のPreview workers.devドメインを指す | `App.entitlements`・`worker/appleAppSiteAssociation.ts`経由の`APPLE_TEAM_ID`共々、本番ドメインへ更新（詳細は上記「Universal Links / AASA」節） |
| Google/Apple OAuth同意画面の認可済みドメイン | Preview workers.devドメインのみ登録想定 | 本番ドメインも追加登録（上記「Google Sign-Inブランディング」節） |
| `GADApplicationIdentifier`（AdMob App ID） | CEO提供の実App IDを設定済み | 対応不要（環境を問わない固定値） |
| プライバシーポリシー等のドラフト注記 | **解決済み（P3-11、CEO承認済み）**: Ver.6側は既に注記を撤去し、内容監査も完了済み | 対応不要（カットオーバー時にVer.6のlegalPages.tsがそのまま本番へ載る） |
| サポートメールアドレス | **解決済み（最終ビルド準備ラウンド）**: `torachanai.27@gmail.com`を`/support`へ反映済み（`/legal/privacy`は`/support`へのリンクのみのため、これで両方対応済み） | CEOがGoogle OAuth同意画面の「サポートメール」欄にも同じアドレスを設定（コードでは直せない） |

上記はいずれも「コードがどこを参照しているか」の整理であり、実際の値の確定・
Cloudflare/Apple/Google各コンソールでの操作そのものはCEOが行う。

### 最終ビルド準備ラウンドでの変更点（記録）

- CEOがGitHub SecretsへADMOB_BANNER_AD_UNIT_ID・ADMOB_INTERSTITIAL_AD_UNIT_ID・
  ADMOB_REWARDED_AD_UNIT_ID・GOOGLE_IOS_CLIENT_IDを登録済み。`ios-testflight.yml`
  のビルドステップで、本番広告ユニットID（バナー・インタースティシャルのみ、下記の
  理由によりリワードは意図的に未配線）・Google Sign-InのiOS向けGIDClientID/URL
  スキームを反映している。
- `vite.config.ts`の`isProductionBuild()`がiOS TestFlightビルドを一切認識せず、
  QAボタン・各QAパネルがTestFlight実機に残っていた不具合を修正（`ios-testflight.yml`
  が`IOS_TESTFLIGHT_BUILD=true`を渡すようになった）。これにより、上の「本番カット
  オーバー準備状況」チェックリストにはもう1行足す必要がある: **QAボタン等の無効化**
  （現状: 解決済み。カットオーバー時に必要な作業: 無し——iOS側はこのビルドパイプライン
  自体が常にIOS_TESTFLIGHT_BUILD=trueを渡すため、Web本番側（Ver.5/main/production）の
  既存のWORKERS_CI_BRANCH判定と合わせて両系統ともProduction扱いになる）。
- 通常の結果シェア（`/s/:id`）が、アプリ導入済み/未導入・Android/PCいずれの場合も
  （App/Web選択が必要な1パターンを除き）ホームへ直接誘導するよう変更
  （`ResultShareLandingScreen.tsx`）。Universal Links/AASA/Associated Domains/
  App Store URLの設定自体はこのラウンド以前から正しく機能しており、変更不要だった
  （アプリ導入済み実機でUniversal Linksが発火しない事象をCEOが報告したが、サーバー側
  AASA/Associated Domains/共有URLドメインはすべて正しく、原因はiOS自身が古いビルド
  （APPLE_TEAM_ID修正反映前）インストール時にUniversal Links関連付けの検証失敗を
  キャッシュした可能性が高いと判断——アプリの完全削除→再インストールで解消する見込み）。
- リワード広告のSSVコールバックが約6秒のクライアント側ポーリング窓を超えて遅延
  した場合でも、再視聴を要求せず・重複なく、後からローカルHeartへ安全に反映できる
  仕組みを追加（`GET /api/ads/reward-session-status`、`ads/pendingAdRewardSessions.ts`）。
- **リワード広告（「動画を見て+1 Heart」）はCEO決定によりUIから一時的に非表示
  （`config/adPolicyConfig.ts` `REWARDED_AD_FOR_HEART_UI_ENABLED = false`）**。
  根本原因はGoogle AdMobのアーキテクチャ上の制約で、SSVコールバックURLは広告ユニット
  所有者自身のAdMobアカウントでしか設定できず、Google共有のテスト広告ユニットIDには
  原理的に届かない。一方、CEOの本番広告ユニット（バナー・インタースティシャル・
  リワード）は発行直後で、ビルド1.0(5)の実機確認で読み込み自体に失敗した
  （広告ユニットのApp ID紐付け・ステータス・形式・アカウント配信制限等、AdMob
  コンソール側の確認が必要——コード側の不具合ではないことをクライアント/
  ネイティブプラグイン（`@capgo/capacitor-admob`のSwift実装）まで追跡して確認済み）。
  実装・SSV・紫HEART表示の仕組み自体は一切削除していないため、AdMobコンソールで
  リワード広告ユニットの配信が確認でき次第、上記フラグをtrueへ戻すだけで次の
  アップデートから再び有効化できる。バナー・インタースティシャルは本番広告ユニットIDを
  使用しており（Googleポリシー上、公開ビルドで共有テスト広告IDを使い続けることは
  許されないため）、配信されない場合でも`ads/adMobClient.ts`の既存のtry/catchにより
  ゲーム進行には影響しない。

### バックエンド/広告/セキュリティ 再監査（第2回post-QA統合ラウンド P4-14）

上記チェックリストと既存のPhase9セキュリティ強化ラウンドの実装を基準に、
今回の第2回post-QA統合ラウンド（P0〜P3）で変更したバックエンドコードを
再監査した。

**監査対象（このラウンドでバックエンド側に変更があったファイルのみ、
`git log --oneline -- src/worker/`で特定）**: `appleIap.ts`（診断ログ追加）・
`index.ts`（IAP検証の例外処理・`/legal/*`・`/support`ルート追加）・
`legalPages.ts`（内容監査・ドラフト注記撤去）・`accountDeletion.ts`（変更なし、
P0-4は呼び出し側のクライアントコードのみが原因だったため）。

**確認した内容**:
- `handleDeleteDevice`/`handleDeleteAccount`（削除エンドポイント）: `playerId`/
  `accountId`はどちらも`authenticateRequest()`が検証したトークンから取得しており、
  クライアントから任意のIDを渡して他人のデータを消せる余地は無い（変更前から
  この設計のまま、今回のP0-4修正でも崩れていないことを再確認）。
- `appleIap.ts`の新規診断ログ（`console.error`）: 出力内容はAPIのbase URL・
  HTTPステータスコード・JSのエラーメッセージ文字列のみで、JWT本文・署名鍵
  （`APPLE_IAP_KEY_CONTENT`）等の秘匿情報は一切含まれていないことを確認。
- `index.ts`の新規`internal_error`レスポンス（IAP検証で未知の例外が発生した場合）:
  クライアントへ返すJSONは`{ok:false, error:'internal_error'}`のみで、
  詳細なエラーメッセージ・スタックトレースは`console.error`（サーバー側ログ）
  にしか出力されず、クライアントへは漏れないことを確認。
- CORS許可オリジン（`src/worker/auth.ts`の`ALLOWED_ORIGINS`）: 引き続き
  `https://dopagakigame.com`・Preview workers.devドメインの2つのみ（Phase9の
  厳格化以降、緩んでいないことを確認）。
- `wrangler.toml`: Preview環境（`ENVIRONMENT=preview`・`APPLE_IAP_ALLOW_SANDBOX=true`）
  のみで、本番用`[env.production]`等は依然として未追加（上記チェックリストの
  記載と相違なし）。

**結論**: このラウンドでバックエンドに新たに持ち込んだセキュリティ上の懸念は
見つからなかった。既存のチェックリスト項目（本番カットオーバー時の作業）にも
変更は無い。

## App Store スクリーンショット素材（第2回post-QA統合ラウンド P5-15）

**修正履歴**: 最初に送付した5枚（ホーム画面/ACHIEVEMENT一覧/ENDLESS難易度選択/
BATTLE選択等のメニュー画面中心・キャプションも独自案）はCEO指定と一致しておらず、
コーディネーターの指摘を受けて全面的に撮り直した。古い5枚は破棄済み・CEOにも
差し替えを送付済み。以下は撮り直し後（最終版）の記録。

**CEO指定の5画面・5キャプション（原文どおり使用）**:
| # | 画面（必ず実プレイ中、メニューではない） | キャプション |
| --- | --- | --- |
| 1 | DOPA RUSH 実プレイ | 60秒で、ドパガキ度100%を目指せ。 |
| 2 | トリック問題画面（SKIP/GO待ち・文字と図形が食い違う問題等） | 素早く、正確に。指示を見逃すな。 |
| 3 | OVERDRIVE演出 | 100%は、まだ通過点。 |
| 4 | ENDLESS 実プレイ（難易度選択画面ではない） | 一度のミスも許されない。 |
| 5 | ONLINE BATTLE 実際の1vs1対戦中（マッチング画面ではない） | 世界中のドパガキと1対1。 |

**ネタバレ防止**: ACHIEVEMENT一覧は一切使用しない（LIMIT BREAKER等の称号名が
写り込みFINAL/LIMIT BREAK/500%のネタバレになるため）。OVERDRIVEは専用のQA
確認画面（`dev/OverdrivePreviewScreen.tsx`、`?preview=overdrive`）を使用——
このプレビュー自体が119%で止まるよう意図的に設計されており（120%以降の
FINAL DOPA TRIALには一切到達しない）、ネタバレにならない黄金OVERDRIVE演出
だけを安全に撮影できる。

**撮影方法**: 5枚とも`npx wrangler dev`（ローカルでWorker本体・D1・Durable
Objectsをフル再現する開発サーバー、`http://localhost:8787`）に対してPlaywright
（`/opt/pw-browsers/chromium`、iPhone 6.7"/6.5"クラス=論理解像度430×932・
`deviceScaleFactor: 3`＝出力1290×2796px）で撮影した、実際の動作画面。
ONLINE BATTLE（#5）は2つの独立したブラウザコンテキストを同時に`世界対戦`へ
参加させ、実際にマッチングさせた上で一方の画面を撮影——スタブ・モックは
一切使っていない。各画面にCEO指定のキャプション文言を、画面下部の半透明
グラデーション帯（濃紺〜黒、派手な装飾は加えない）として合成した。

**撮影時の注意点（次回以降のため記録）**:
- ローカルで`npm run build`を素で実行すると、`vite.config.ts`の
  `isProductionBuild()`が`VERCEL_ENV`/`WORKERS_CI_BRANCH`のどちらも無い環境を
  「Production外」と判定し、`__DOPAGAKI_PREVIEW_ENABLED__`が`true`のままになる
  ——ホーム画面等では本来ユーザーに見えないはずの🔧QAボタンが映り込む。
  （ホーム画面を撮る場合は）`WORKERS_CI_BRANCH=main npm run build`としてから
  配信すること。ただし今回の最終5枚はホーム画面を含まないため、この問題には
  該当しない。
- `?preview=overdrive`・`?preview=endless`自体がPreview専用QA画面のため、
  逆に`__DOPAGAKI_PREVIEW_ENABLED__=true`のビルドが必要（Productionビルドだと
  これらのルート自体に到達できない）。それぞれの画面が独自に表示する
  「🔧 ... PREVIEW（本番には出ません）」という小さな注記は、撮影スクリプト側で
  非表示にしてから撮影している（実装自体は変更していない）。

実際にApp Store Connectへ提出する最終素材（正確な配置・文言・「VS BOAT」との
比較調整）はCEOの確認・差し替えが必要——このラウンドの成果物は叩き台。

## リリースCM 制作計画（第2回post-QA統合ラウンド P5-16、記録のみ・非ブロッキング）

CEO指示どおり「記録のみ・非ブロッキング」——実際の動画/音声の制作は行わない
（このセッションには動画編集・音声収録の手段が無く、またTestFlight/App Store
提出の必須経路でもない）。CEOが後日、実際の制作（外注・CEO自身・別ツール）に
着手する際のたたき台として、構成案だけをここに記録する。

**尺・フォーマット案**: 15秒版（X/Instagram Reels/TikTok用、縦9:16）を基本とし、
素材に余裕があれば30秒版（YouTube/App Store Connect用プレビュー動画、
縦9:16または横16:9）を追加。

**構成案（15秒ベース、秒数は目安）**:
| 秒 | シーン | 狙い |
| --- | --- | --- |
| 0.0-2.5 | タイトル画面（ロゴ＋「一瞬の判断力で『ドパ度』を測定」のコピー、P5-15のshot1相当） | アプリ名と一言コンセプトを最初に刷り込む |
| 2.5-7.0 | DOPA RUSHの実プレイを早回し（複数の異なるミニゲーム種別を2-3個連続でカット） | 「次々と違う指示が来る」という中核の面白さを見せる |
| 7.0-10.0 | ACHIEVEMENT画面（レアリティ演出、MYTHIC/SECRETのカードを強調） | やり込み要素・収集欲を見せる |
| 10.0-12.5 | BATTLE画面→対戦中の演出（可能であれば実際の対戦画面） | 対人要素があることを見せる |
| 12.5-15.0 | DOPA PASSロゴ/アプリアイコン＋「無料ではじめる」等のCTA＋ストア検索導線 | ダウンロードへの行動喚起 |

**素材について**: 上記P5-15で撮影した静止画（本番ビルド・QAボタン非表示状態）
がそのまま各シーンの参考絵コンテとして使える。実際の動画化では静止画ではなく
画面録画（iOS実機の収録機能、またはXcode Simulatorの録画）を使うことを推奨
——Playwrightでの自動操作は、タイミング系のミニゲーム（HOLD系等）で本物の
指先操作のような滑らかな動きにならないため、動画用素材としては実機録画の方が
見栄えが良い。

**音楽・ナレーションについて**: 具体的な選曲・台本はCEOの世界観判断が必要な
領域のため、このラウンドでは提案しない。テンポの速いBGM（DOPA RUSHの
「瞬間判断」というゲーム性に合わせ、1秒未満で展開が変わるカット割りが映える曲）
が合う、という方向性のみ記録する。

**このラウンドでの立ち位置**: TestFlight配布・App Store提出のいずれにも
このCM自体は必須ではない——あくまでマーケティング用の別トラックであり、
#224（最終ビルド再アップロード）をブロックしない。

## 横断監査・回帰チェック 第2回ラウンド（タスク#223、バナー重なり/ライフサイクル/状態同期）

CEO指示どおり、独立した検証として「実際のコード・ログを見る」方式で行った。
対象は0282ed3（第2回ラウンド開始直前）からHEADまでの全コミット。

**1. フリーズ対象（DOPA RUSHルール/OVERDRIVE/FINAL/LIMIT BREAK 500%/ENDLESS各難易度/
世界対戦・友達対戦/Challenge/ランキング/実績称号85個/既存の購入特典/ホーム画面デザイン）
への不用意な変更が無いか**: `git diff --stat 0282ed3 HEAD`で全変更ファイルを洗い出し、
ゲームロジック本体（`src/engine/`・`src/config/scoreConfigV4.ts`・
`src/config/finalTrialConfig.ts`・`src/config/achievements.ts`・`src/config/titles.ts`・
`src/config/passTitles.ts`・`src/config/ads.ts`等）に変更が無いことを確認した。
フリーズ対象側で変更があったのは以下4ファイルのみで、いずれも中身を直接確認済み:
`RankingScreen.tsx`/`BattleHomeScreen.tsx`/`PrivateRoomHomeScreen.tsx`
（P0-3のバナー余白`style={{paddingBottom:...}}`とコメント追加のみ、ルール・判定ロジックは
無変更）、`TitleScreen.tsx`（P1-8でCEO承認済みのキャンペーン価格導線ボタン追加のみ、
既存のPROFILE/ACHIEVEMENT/RANKING行には触れていない）。

**2. Heart報酬の状態同期（広告視聴 vs 結果共有、P0-5の修正が他の付与経路と矛盾しないか）**:
`src/share/shareRewardRepository.ts`を確認した結果、共有報酬も`utils/heartRepository.ts`の
同じ`grantRewardedHeart()`（P0-5で直した、差分+1だけを足す関数）を呼んでおり、
広告視聴報酬専用の別ロジックを複製していないことを確認——2つの付与経路が別々の
カウンタを持って食い違う、という状態同期バグの余地は無い。

**3. Heart表示の色分け（P1-6）が極端な所持数でも壊れないか**: `utils/heartDisplay.ts`の
`computeHeartSlotsView()`を確認。`filledSlots`は`Math.min(safeCount, cap)`で常に
0〜5に固定され、`overflow`（色分けのトリガーにしか使わない値）がどれだけ大きくても
（所持数が99でも99999でも）表示されるハート自体は常に5個のまま変化しない——
P1-6で「可変長の+Nバッジ」自体を廃止した設計のおかげで、本質的に極端な値でも
崩れようがない。既存テスト（`heartDisplay.test.ts`、所持数8でoverflow3のケース）で
clampの分岐自体は検証済み。

**4. ShareLandingGate（P1-9で追加した共有リンクのApp/Web選択ラッパー）のライフサイクル**:
コードを読み直した結果、**実際に未発見だった回帰リスクを1件発見・修正した**:
`src/share/resultShareLanding.ts`の`resolveShareLandingDestination()`に
`isNativePlatform()`のガードが無く、`VITE_APP_STORE_URL`を設定した後（本番公開後）に
Universal Links経由で既にインストール済みのネイティブアプリ自身が`/s/:id`・
`/challenge/:id`へ遷移してきた場合にも、「アプリで開きますか？それともこのまま
Webで見ますか？」という2択を出してしまう状態だった——既にアプリの中にいる人に
聞く、壊れたUX。`isIOS() && !isNativePlatform()`の条件へ修正し、ネイティブアプリ内では
常に`kind:web`（＝素通りして普段どおりの画面）にフォールスルーするようにした。
`src/share/resultShareLanding.test.ts`に専用のテストケースを追加し、
`vitest run`で確認済み（修正前にテストを書いて失敗することも確認してから直した）。

**5. アカウント/端末削除後の画面遷移（P0-4）**: コードを読み直した結果、もう1件
**実際に未発見だった問題を発見・修正した**: `src/screens/AccountScreen.tsx`の
`handleConfirmDeletion()`が、削除成功時に`setMessage('削除が完了しました。
ホームに戻ります')`の直後で同期的に`onHome()`を呼んでいた。React
18の自動バッチ処理により、この2つの`setState`呼び出し（子のメッセージ更新・
親のnavStack更新）は同じコミットにまとめられ、結果としてこのコンポーネント自体が
画面から消える前にメッセージが一度も描画されない——「ホームに戻ります」という
文言どおりの体験を、ユーザーは実際には一度も見られない状態だった。
`onHome()`を`setTimeout(onHome, 1200)`で次のマクロタスクへ遅らせることで、
メッセージが実際にコミット・描画されてから遷移するよう修正した。この経路の
完全なE2E実機確認（実際の削除成功レスポンスまで）は、このセッションのローカル
`wrangler dev`環境のD1/認証まわりのセットアップが整わず実施できなかった——
ただし`setTimeout`でコールバックをマクロタスクへ遅延させることでReactの
バッチコミットと分離される、という修正の妥当性自体はReactのバッチ処理の
仕様から直接導かれるものであり、別途推測に頼っていない。

**6. Google/Apple Sign-In導線**: `git diff --stat 0282ed3 HEAD -- src/auth/`で
確認した結果、このラウンドで`src/auth/`配下のファイルに変更は無く
（`providerSignIn.ts`の変更はP0-4のローカルキャッシュ削除呼び出し追加のみ、
サインインのロジック自体は無変更）、Google/Apple Sign-Inの導線そのものに
この第2回ラウンドが回帰を持ち込む余地は無い。

**結論**: 上記4・5は、タスク#223の横断監査で実際に発見・修正した回帰（どちらも
軽微〜中程度、クラッシュやデータ破損は無いがユーザー体験上の実在するバグ）。
1・2・3・6は確認の結果、問題なしと判断。修正後、`tsc -b --force`・`lint`・
`vitest run`（1197件）・`build`・`wrangler deploy --dry-run`のフル検証を
再実施し、いずれもクリーン。
