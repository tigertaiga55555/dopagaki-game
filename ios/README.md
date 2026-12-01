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
