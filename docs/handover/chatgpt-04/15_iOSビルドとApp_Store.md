# 15. iOSビルド・配信基盤 ＆ App Store審査・公開準備

> 「ChatGPT④への完全情報引き継ぎ依頼」の **第18章（iOSビルド・配信基盤）** と、**第19章（App Store審査・公開準備）のうちコードから検証可能な部分** に対応する。
> ライブのApp Store Connect上の状態（実際の審査ステータス、実際に設定済みの価格・スクリーンショット等）はClaude Codeから直接確認できないため、該当箇所は明示的に「確認不能」と記載する。

## 15.1 現在のビルド状態（現行コードで確認済み）

| 項目 | 値 | 根拠 |
|---|---|---|
| Bundle ID | `com.yugonakai.dopagakigame` | `ios/App/App.xcodeproj/project.pbxproj` の `PRODUCT_BUNDLE_IDENTIFIER`、`ios/fastlane/Fastfile` の `BUNDLE_IDENTIFIER` 定数 |
| マーケティングバージョン | `1.0` | `project.pbxproj` の `MARKETING_VERSION` |
| 現在のビルド番号 | **9**（`1.0(9)`） | `project.pbxproj` の `CURRENT_PROJECT_VERSION`（2箇所、Debug/Release Configuration） |
| ホーム画面表示名 | `ドパガキ` | `Info.plist` の `CFBundleDisplayName`（App Store掲載名やBundle IDには影響しない、アイコンラベルのみ） |
| 暗号化輸出申告 | `ITSAppUsesNonExemptEncryption = false` | `Info.plist`。標準HTTPS/TLS・Appleの標準フレームワーク（StoreKit, Sign in with Apple）以外の独自暗号化が無いという申告 |
| AdMob App ID | `ca-app-pub-3409269926205415~2046016628` | `Info.plist` の `GADApplicationIdentifier`（CEO提供の実App ID、広告ユニットIDとは別物で環境に関わらず固定） |
| Associated Domains（Universal Links） | `applinks:dopagaki-game-production.tiger-taiga-55555.workers.dev` | `App.entitlements`。本番Worker切替に合わせて更新済み（直前はPreview `ver6-dopagaki-game...`を指していた） |
| Sign In with Apple capability | entitlementsに`com.apple.developer.applesignin: [Default]`あり | `App.entitlements` |
| SKAdNetworkItems | `cstr6suwn9.skadnetwork`（Google AdMob用） | `Info.plist` |

### ビルド番号の変遷（git logで確認済み、直近5件）
`21a90cc`→9, `ef88411`→8, `f961474`→7, `42746a0`→6, `653f655`→5（それ以前の1〜4は個別コミットメッセージが"Bump"表記でないため未追跡、必要なら`git log -p -- ios/App/App.xcodeproj/project.pbxproj`で全履歴を追える）。

## 15.2 GitHub Actionsワークフロー一覧（`.github/workflows/`、現行コードで確認済み）

| ファイル名 | 役割 | トリガー |
|---|---|---|
| `ios-testflight.yml` | Web資産ビルド→Capacitor同期→fastlane `beta`でアーカイブ＆TestFlightアップロード | `workflow_dispatch`のみ（自動実行なし） |
| `ios-match-init.yml` | fastlane matchの署名証明書・プロビジョニングプロファイルを**初回のみ**新規生成しMATCH_GIT_URLへpush（`readonly: false`） | `workflow_dispatch`のみ |
| `ios-build-check.yml` | 署名無しのビルド疎通確認（証明書Secrets未設定でも実行できる、CIの健全性チェック用） | 詳細は同ファイル参照（未読込） |
| `cloudflare-preview-ver6.yml` | Web版Ver.6 PreviewのCloudflare Worker（D1作成・migration・デプロイ・実地検証） | push等（既存の自動CI） |
| `cloudflare-production-ios-init.yml` | iOS版Ver.6専用の独立した本番Cloudflare Worker環境の一回限りセットアップ（D1作成・migration・デプロイ・Secrets同期・スモークテスト） | `workflow_dispatch`のみ |
| `cloudflare-production-ios-sandbox-toggle.yml` | 本番WorkerのApple IAP Sandbox許可(`APPLE_IAP_ALLOW_SANDBOX`)をApp Review期間だけ一時的にON/OFFする | `workflow_dispatch`（`action: enable\|disable`） |
| `cloudflare-secrets-sync.yml` | Preview Worker用Secretsの一括同期 | `workflow_dispatch`? （既存、未読込） |
| `diagnose-apple-iap-credentials.yml` | Apple App Store Server APIキー（kid/issuer/bundle/署名鍵）がAppleに認証されるかを、Worker/D1/クライアントを経由せず直接検証する読み取り専用診断 | `workflow_dispatch`のみ |
| `diagnose-iap-verify-diagnostics.yml` | `iap_verify_diagnostics`テーブル（秘密情報を含まない購入検証の失敗段階ログ）を読み取り専用で確認する診断 | `workflow_dispatch`のみ |
| `migrate-iap-transactions-to-production.yml` | Preview D1の検証済みIAP購入履行をProduction D1へ複製する一回限りの移行（`INSERT OR IGNORE`のみ） | `workflow_dispatch`のみ |

**直近の不具合対応で新設された4つの診断/移行用ワークフロー**（`cloudflare-production-ios-init.yml`以降）は、2026年12月のApp Store審査提出準備ラウンドで、本番Cloudflare環境への切替に伴う実認証・購入不具合（第16章・19章参照）を調査・修正するために追加されたもの。

## 15.3 ビルド〜TestFlightアップロードの実際の手順（`ios/fastlane/Fastfile`で確認済み）

1. **署名方式**: fastlane match（readonly運用）。CI実行ごとに新規証明書を発行する方式（`xcodebuild -allowProvisioningUpdates`）はAppleの証明書発行数上限に抵触しうるため、専用の非公開Gitリポジトリ（`MATCH_GIT_URL`）で1つの証明書を使い回す。
2. **`authenticate_and_sync_signing`**（内部lane）: `app_store_connect_api_key`でApp Store Connect API認証→`match(type: "appstore", readonly: true)`で既存証明書を取得→`update_code_signing_settings`でXcodeプロジェクトを**Automatic→Manual署名へ強制切り替え**（CapacitorのデフォルトはAutomatic署名で、ヘッドレスCIでは原理的に失敗するため）。
3. **`beta`レーン**（`ios-testflight.yml`から呼ばれる本番経路）: 上記の署名同期→`build_app`でアーカイブ→`upload_to_testflight(skip_waiting_for_build_processing: true)`。
4. **`init_signing`レーン**（`ios-match-init.yml`専用、初回限定）: `match(readonly: false)`で証明書を**新規生成**してpush。この回だけ`MATCH_GIT_BASIC_AUTHORIZATION`の裏のPATに書き込み権限が必要（他は読み取り専用で足りる）。このlane内で、App Store Connect API経由でApp ID の **Sign In with Apple** capability と **Associated Domains** capabilityの有効化も自動的に試みる（`Spaceship::ConnectAPI::BundleIdCapability`を直接呼ぶ、失敗しても処理は止めずCEOへ手動確認を促す警告のみ）。
5. **新しいビルドを作る手順（再現可能な手順）**:
   - `ios/App/App.xcodeproj/project.pbxproj`の`CURRENT_PROJECT_VERSION`を2箇所（Debug/Release）とも増やす。
   - コミット・push。
   - GitHub Actionsの`ios-testflight.yml`を`workflow_dispatch`で実行（必要なSecretsが揃っていれば自動でアーカイブ〜アップロードまで完走する——`steps.secrets_check`が未設定Secretsを検出した場合はビルド/署名/アップロードそのものをスキップする安全策あり）。
   - ジョブログで`Successfully uploaded the new binary to App Store Connect`の行を確認して完了を確認する。

### 既知のハング問題と対策（過去の重要な不具合、`Fastfile`コメントに記録済み）
- **Manual signing化の直後、`Build & upload to TestFlight`ステップが50〜60分以上ハングし、エラーも出さない**問題が発生した。原因: `match`で取得した証明書の秘密鍵がCI runnerのデフォルトログインkeychainへインポートされるが、そのkeychainのパスワードが不明なため`codesign`が鍵を使う際に非対話的な認可ダイアログ待ちで永久停止する。対策: `setup_ci`（fastlane公式action）を呼び、既知パスワードの一時keychainを作成・デフォルト化させる。`authenticate_and_sync_signing`・`init_signing`の両laneとも先頭で呼んでいる。

## 15.4 Secrets一覧（値そのものは記載しない、名称と用途のみ）

`ios/fastlane/Fastfile`冒頭コメントに明記されている必須Secrets:

| Secret名 | 用途 |
|---|---|
| `APPLE_TEAM_ID` | Apple Developer PortalのTeam ID（10桁） |
| `APP_STORE_CONNECT_KEY_ID` | App Store Connect APIキーのKey ID |
| `APP_STORE_CONNECT_ISSUER_ID` | 同Issuer ID |
| `APP_STORE_CONNECT_KEY_CONTENT` | 同`.p8`ファイルの中身（生PEMテキストでもbase64でも登録可、Fastfileが自動判定） |
| `MATCH_GIT_URL` | 証明書を保管する専用の非公開Gitリポジトリ |
| `MATCH_PASSWORD` | match暗号化用パスフレーズ |
| `MATCH_GIT_TOKEN` / `MATCH_GIT_BASIC_AUTHORIZATION` | match用リポジトリへの読み取り（通常運用）/書き込み（`init_signing`実行時のみ）アクセス |
| `GOOGLE_WEB_CLIENT_ID` / `GOOGLE_IOS_CLIENT_ID` | Google Sign-In用（Web共通クライアントID・iOS専用クライアントID） |
| `ADMOB_BANNER_AD_UNIT_ID` / `ADMOB_INTERSTITIAL_AD_UNIT_ID` | 本番AdMob広告ユニットID（バナー・インタースティシャルのみ。リワードは現在UI非表示のため未使用、第7章参照） |
| `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` | Cloudflare Worker/D1操作用（iOS以外のWeb版と共通） |
| `AUTH_SECRET`, `GOOGLE_CLIENT_IDS`, `APPLE_AUDIENCES`, `APPLE_IAP_KEY_ID`, `APPLE_IAP_ISSUER_ID`, `APPLE_IAP_KEY_CONTENT`, `APPLE_BUNDLE_ID`, `APPLE_IAP_ALLOW_SANDBOX` | 本番/PreviewのCloudflare Worker側Secrets（詳細は13_データベースとAPI.mdまたは06_HEARTとDOPA_PASS.md参照） |

## 15.5 ドパガキ固有の設定 ｜ 他プロダクトでも再利用できる共通基盤（CEO指示により明確に区別）

CEOの方針（「今回構築した仕組みは、今後のとら不動産開発の別プロダクトにも再利用する予定」）に基づき、再利用可否を明示する。

### 他プロダクトでそのまま再利用できる共通基盤（仕組み・パターンそのもの）
- **fastlane match（readonly運用）による署名管理パターン全体**——証明書発行数上限を避けるための「1つの証明書を専用非公開Gitリポジトリで使い回す」設計そのものは、Bundle IDとリポジトリURLを変えるだけで他アプリに転用できる。
- **`init_signing`（初回限定・書き込み可）と`beta`/`build_only`（通常運用・読み取り専用）を分離する2段構えの設計**——Mac/Xcodeを持たないCEOでも、GitHub Actionsだけで初回の証明書発行から日常のTestFlightアップロードまで完結できる仕組みそのもの。
- **`setup_ci`によるCI keychainハング対策**——fastlane+matchを使うiOSビルドCI全般で起きる既知の定型問題への対処であり、アプリ固有ではない。
- **App Store Connect API経由でのApp ID Capability自動有効化**（`Spaceship::ConnectAPI::BundleIdCapability`を直接呼ぶ手法）——Sign In with Apple・Associated Domains以外のCapability（例: Push通知等）にも同じパターンを適用できる。
- **Cloudflare Workerの「named environment」によるPreview/Production分離パターン**（`wrangler.toml`の`[env.production]`ブロック、D1・Durable Objectsをアプリごとに独立命名）、および**D1 REST API経由でのデータベース作成（`wrangler d1 execute`は冪等なlist-then-create）**という運用手法。
- **GitHub Actions Secretsのbase64ラップ/非ラップの判定パターン**（PEM系の鍵をCEOが生テキストのまま登録しても動くようにする`is_key_content_base64?`的な自動判定ロジック）は、他プロダクトでも同種の鍵を扱う際にそのまま転用できる設計思想。
- **読み取り専用の診断ワークフロー（`diagnose-*.yml`）という運用パターン自体**——「本番の実際の認証情報が機能しているかを、コードを経由せず直接検証する」「秘密情報は一切ログに出さない」という設計方針は、他プロダクトの同種の障害調査にも使える型。

### ドパガキ固有の設定（他アプリでは置き換えが必要）
- Bundle ID (`com.yugonakai.dopagakigame`)、AdMob App ID、Google/Apple各クライアントID、Associated Domainsのドメイン名そのもの。
- DOPA PASSの商品ID（`com.yugonakai.dopagakigame.dopapass`、06_HEARTとDOPA_PASS.md参照）。
- `MATCH_GIT_URL`が指す証明書リポジトリ、`dopagaki-challenges-production`等のD1データベース名、`dopagaki-game-production`というCloudflare Worker名。
- `google_sign_in_xcargs`のようなアプリ固有のビルド時変数注入（他アプリがGoogle Sign-Inを使わない場合は不要）。

## 15.6 App Store審査・公開準備（第19章、コードから検証可能な範囲）

### App Privacy（Appのプライバシー）申告ドラフト — `ios/README.md` 290〜309行目より**一字一句そのまま転記**

> **App Privacy（Appのプライバシー）申告ドラフト v2 —— Apple公式カテゴリ（App Store Connect「Appのプライバシー」の実際の選択肢）に沿って再整理**。P4-15版（上記の表）を、Appleが実際にApp Store Connect上で提示する大分類（連絡先情報/識別子/購入/ユーザーコンテンツ/使用状況データ/診断）に合わせて書き直したもの。実装・収集実態に変更は無いため内容は同一だが、CEOがApp Store Connectの画面でどの選択肢をチェックすればよいかが分かる粒度へ揃えた:
>
> | Appleの大分類 | 小分類 | 収集有無 | 本人との紐付け | トラッキング目的 |
> | --- | --- | --- | --- | --- |
> | 連絡先情報 | メールアドレス | Google/Appleサインイン利用時のみ | あり | いいえ |
> | 識別子 | ユーザーID（playerId/accountId、サーバー発行） | あり | あり | いいえ |
> | 識別子 | デバイスID（広告識別子IDFA） | ATT許諾時のみ | あり | **はい**（AdMob広告配信・測定目的） |
> | 購入 | 購入履歴（DOPA PASS） | DOPA PASS購入時のみ | あり | いいえ |
> | ユーザーコンテンツ | その他のユーザーコンテンツ（ニックネーム・アバター選択・実績/称号・対戦記録・Challenge） | あり | あり | いいえ |
> | 使用状況データ | 製品とのやり取り（プレイ開始・実績解除・DOPA%到達度等、Google Analytics） | あり | 原則なし（個人特定情報を含めない） | いいえ |
> | 使用状況データ | 広告データ（広告の表示・クリック、AdMob） | 広告表示時のみ | ATT許諾時のみあり | **はい**（AdMob） |
> | 診断 | クラッシュデータ・パフォーマンスデータ | 収集なし（独自のクラッシュレポーターSDKは未導入） | － | － |
> | （収集なし） | 健康・位置情報・閲覧履歴・検索履歴・連絡先・金融情報・機密情報 | 収集なし | － | － |
>
> 「トラッキング目的」が「はい」の行があるため、App Store Connectの「トラッキングに使用されますか？」設問には「はい」を選択し、ATT許諾状況との整合（UMP/ATT実装は既存、Phase12で対応済み）を保つ必要がある——ATTで拒否された場合はIDFAを使わない設計（`src/ads/`参照、既存のまま変更なし）。

### レビュー担当者向け注記ドラフト — `ios/README.md` 315〜324行目より**一字一句そのまま転記**（App Store Connect「App Review情報」のメモ欄にそのまま貼り付け可能）

> 本アプリはログイン不要でゲストのままメイン機能（DOPA RUSH/ENDLESSモード等）をプレイ可能です。Google/Appleサインインは任意で、複数端末間のデータ引き継ぎ（DOPA PASSの利用権・Heart残高）のみに使用します。アプリ内課金「DOPA PASS」は買い切り型の広告非表示+機能解放で、Sandbox環境でのテスト購入に対応しています。アカウント削除は「プロフィール」画面の「アカウント連携」ボタンから開く「アカウント」画面の「データの削除」から、サインインの有無に関わらずいつでも行えます。

上記2点は`ios/README.md`自身が「ドラフトであり、実際の入力・送信はCEOがApp Store Connect上で行う必要がある」と明記している。**現時点でこの内容が実際にApp Store Connectへ入力・保存されているかどうかは、Claude Codeからは確認不能——CEO確認が必要。**

### App Store Connect上でしか確認できない事項（情報不足により確認不能）
- 現在の審査提出状況（審査待ち／審査中／承認済み等の実際のステータス）。
- 実際に設定されている価格（発売記念価格1,500円 / 通常価格1,980円）がApp Store Connectの「価格および配信状況」に反映されているか。
- 実際にアップロードされているスクリーンショット・プレビュー動画の内容。
- Age Rating（年齢レーティング）の実際の回答内容。
- 配信地域設定。
- App Privacy・App Review情報が実際に入力・保存されているか（上記参照）。

これらはすべて **CEOがApp Store Connect管理画面を直接見るか、Claude Codeに該当情報を貼り付けて共有する必要がある**事項として引き継ぐ。
