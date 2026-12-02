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
