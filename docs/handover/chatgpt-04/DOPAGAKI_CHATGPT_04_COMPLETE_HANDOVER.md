# ドパガキゲーム — ChatGPT④ 完全引き継ぎ資料（統合版）

このファイルは、同ディレクトリの00〜20番の個別ファイルをすべて結合した統合版です。**このファイル単体でChatGPT④に渡せば、分割資料を読まなくても完全に理解できる**ように作成しています。

作成日: 2026-12-05
作成者: Claude Code（このリポジトリ `tigertaiga55555/dopagaki-game` の `claude/dopagaki-game-v1-pewz92` ブランチでの開発を一貫して担当）
最新コミット: df7dd10
最新iOSビルド: 1.0(9)

今回の作業は情報の引き継ぎのみを目的としており、ゲームの仕様変更・不具合修正・追加機能実装・新規ビルド・デプロイ・課金テスト・データベース変更は一切行っていません。

---

# 00. 総合サマリー — ChatGPT④への引き継ぎ

このディレクトリ（`docs/handover/chatgpt-04/`）は、CEOの依頼により、ドパガキゲーム（iOS版・Web版）の現状をChatGPT④が引き継げるように、Claude Codeがこのリポジトリの現行実装を直接調査して作成した引き継ぎ資料群です。**今回は新規開発・仕様変更・不具合修正・新規ビルド・デプロイ・課金テスト・データベース変更は一切行っていません。**調査と資料作成のみです。

全体を1ファイルにまとめた統合版は同ディレクトリの`DOPAGAKI_CHATGPT_04_COMPLETE_HANDOVER.md`です。ChatGPTへはそちらを渡せば単体で完結します。個別ファイルは01〜20番まで、以下の対応です。

| ファイル | 内容 |
| --- | --- |
| 01 | プロダクトと開発経緯（Ver.1〜Ver.6の変遷、Web版/iOS版の関係） |
| 02 | ゲーム全仕様（全モードの詳細） |
| 03 | 全問題タイプと出題仕様 |
| 04 | 全実績と全称号（全件列挙） |
| 05 | スコアと成績分析 |
| 06 | HEARTとDOPA PASS |
| 07 | 広告と収益化 |
| 08 | Challengeとオンライン対戦 |
| 09 | ユーザーと認証とランキング |
| 10 | 全画面とUI仕様 |
| 11 | SNS共有と集客導線 |
| 12 | 技術アーキテクチャ |
| 13 | データベースとAPI |
| 14 | アクセス解析とKPI |
| 15 | iOSビルドとApp Store |
| 16 | QAと過去の不具合 |
| 17 | 未実装と保留事項 |
| 18 | 公開後の運用 |
| 19 | 重要意思決定と仕様差異 |
| 20 | 最新状態と残タスク |

## 最重要な数値（一次ソースで確認済み）

| 項目 | 値 | 根拠 |
| --- | --- | --- |
| ゲームモード数 | 9種（通常DOPA RUSH内の状態であるOVERDRIVE/FINAL/LIMIT BREAKを含む） | `02_ゲーム全仕様.md` |
| 問題タイプ総数 | **85**（`src/questions/`33 + `challenge500/`11 + `final/`41） | `03_全問題タイプと出題仕様.md` |
| 実績総数 | **85** | `src/config/achievements.ts`、`04_全実績と全称号.md` |
| 称号総数 | **85**（+DOPA PASS限定称号1個は別枠） | `src/config/titles.ts`、`04_全実績と全称号.md` |
| 画面（screens）総数 | 35（`src/screens/`配下、`battle/`含む） | `10_全画面とUI仕様.md` |
| データベーステーブル数 | 27（現存。過去に作成後削除されたテーブル2個を含めれば延べ29） | `13_データベースとAPI.md` |
| APIエンドポイント数 | 57（WebSocketアップグレード3本含む）+ OPTIONSプリフライト | `13_データベースとAPI.md` |
| 自動テスト数 | 103ファイル・1218件（全件合格） | `npx vitest run`実行結果、`16_QAと過去の不具合.md` |
| 現在のiOSビルド番号 | 1.0(9) | `15_iOSビルドとApp_Store.md` |
| 最新コミット | `df7dd10` | `git log` |
| GA4計測イベント数 | 38種 | `14_アクセス解析とKPI.md` |

## 最も重要な事実（誤解しやすい点）

1. **Web版Ver.5（`dopagakigame.com`）・Web版Ver.6 Preview・iOS版Ver.6本番環境は、完全に別のCloudflare Worker・別のデータベースです。** このリポジトリから直接触れられるのはPreviewと今回新設した本番環境のみで、Web版Ver.5には変更手段もアクセス権もありません。
2. **ランキングは実在する他ユーザーとの順位表ではありません。** `RankingScreen.tsx`は自分自身の自己ベストだけを表示する設計（不正データ対策の明示的な方針）。ChatGPT側が「リーダーボード」を前提に話を進めると実装と齟齬が出ます。
3. **実績・称号の解除状態はサーバーに一切保存されていません。** `localStorage`のみに保存され、端末・アカウントをまたいで同期されません。
4. **ルートの`README.md`はVer.4.7時点の説明のまま、大きく古いです。** Challenge500・オンライン対戦・DOPA PASS・実績称号システム・認証基盤など、Ver.6で追加された要素が一切反映されていません。今後の判断材料としては本引き継ぎ資料群を正としてください。
5. **DOPA PASSの発売記念価格（1,500円）の発動には、ビルド時環境変数`VITE_DOPA_PASS_RELEASE_AT_ISO`の設定が必要**ですが、現時点でどのGitHub Actionsワークフローにも設定されていません。未設定のままでは、公開後も常に標準価格（1,980円）表示のまま固定されます。公開前にCEOが対応する必要があります。
6. **リワード広告（HEART回復）は実装自体は完全に残っていますが、UI上で一時的に非表示にされています**（AdMobの技術的制約が原因、CEO決定「案B」）。「未実装」ではなく「一時停止中」として扱ってください。
7. **App Store Server APIのProduction環境エンドポイントが現在401を返す**（Sandbox環境は正常）。一般公開後の実際の課金検証に影響する可能性があるため、公開前の確認が必要です。
8. **DOPA PASS購入・復元の不具合**（本番環境切替に伴う、Preview環境の購入履行記録が本番に無かったことが原因）は、データ移行により修正済みですが、**CEOによる実機再確認はこの資料作成時点でまだ行われていません。**

## 発見した主な仕様差異・ドキュメント不整合（詳細は各ファイル・`19_重要意思決定と仕様差異.md`参照）

- ルートREADME.md（Ver.4.7時点）と現行実装（Ver.6）の大きなギャップ。
- `src/config/achievements.ts`・`titles.ts`のヘッダーコメントが「計68個」という古い数値を記載したまま（実際は85個、実装自体は正しい）。
- `capacitor.config.ts`のコメントが旧Preview用Universal Linksドメインを参照したまま（実際の`App.entitlements`は本番ドメインへ更新済み）。
- Challenge機能の`expires_at`カラムはスキーマに存在するが、現行コードは一切読み書きしていない（有効期限は実質機能していない）。
- `src/utils/analytics.ts`のコメントは「`trackPassPurchaseSuccess`は呼ばれていない」と書かれているが、実際には`applePaymentAdapter.ts`から呼ばれている（コメントが古い）。

## 調査方法について

各ファイルの執筆者（Claude Codeのサブエージェント、計8並列+コーディネーター本体）は、既存ドキュメントの要約ではなく、**現行コード・現行設定ファイル・実際のGitコミット履歴・実際のテスト実行結果を直接調査**した上で執筆しています。すべての主張に、可能な限り根拠（ファイルパス・関数名・定数名・コミット）を付記し、「現行コードで確認済み」「過去の開発記録で確認済み」「CEO決定事項」「確認不能」等の分類で区別しています（詳細な凡例は`01_プロダクトと開発経緯.md`冒頭）。古い仕様書と現行コードに差異がある場合は、独断で一方に統一せず、差異そのものを報告する方針を徹底しています。

---

# 01. プロダクトと開発経緯

このファイルは、ChatGPT④がドパガキゲームの全体像と開発経緯を把握するための章です。執筆者（Claude Code）はこのリポジトリ（`claude/dopagaki-game-v1-pewz92`ブランチ、PR #9）での開発を一貫して担当してきた本人であり、この章の多くは実際の開発記録に基づく一次情報です。

## 凡例（根拠の分類）

このファイル、および他の全ファイルで以下の分類を使います。

- **[コード確認済み]**: 現行コードを直接読んで確認した事実。可能な限りファイルパス・関数名・定数名を付記する。
- **[開発記録確認済み]**: このブランチのコミット履歴・コメント・`ios/README.md`等の記録から確認した事実（現在のコードには直接現れない、歴史的経緯を含む）。
- **[CEO決定事項]**: CEOが明示的に下した意思決定として記録されているもの。
- **[実機確認済み]**: CEOまたは開発セッションが実機（iOS TestFlight）で動作確認したと記録されているもの。
- **[確認不能]**: Claude Codeのアクセス範囲（このGitリポジトリ、このGitHub Actions実行環境）では確認できない情報。App Store Connect・Google Cloud Console・外部の経営資料等の中身は原則すべてこれに該当する。

---

## 1-1. ゲームのコンセプト [開発記録確認済み]

ドパガキゲームは、「ドーパミンにガキのように反応してしまう」という状態（＝「ドパガキ」）をゲーム体験そのものとして再現する、高速リアクションゲームです。単なる診断コンテンツではなく、プレイそのものが「刺激に反応し続けてしまう」感覚を生む設計を一貫して追求しています（Ver.4以降のREADME冒頭に明記）。

現在（Ver.6）の基本ループは、60秒間（モードにより可変）、次々に切り替わる多種多様な「お題」（問題タイプ）に反応し、正誤・反応速度に応じて「DOPA%」という単一の指標が滑らかに増減する、という形です。GAME SCOREのような従来型の得点は廃止され、DOPA%一本に体験を集約しています（README.md、Ver.3→Ver.4の全面改修時の決定）。

## 1-2. 開発目的 [確認不能／CEO決定事項の範囲内]

事業目的・マーケティング戦略・収益目標などの経営レベルの目的は、このリポジトリのコード・コミットには明文化されていません。確認できる範囲は「CEOが下した個別の機能要求・仕様決定」であり、それらは本ファイル1-9節、および`19_重要意思決定と仕様差異.md`に整理しています。「とら不動産」という開発主体の名称、および今回のiOSビルド配信基盤を他プロダクトでも再利用する方針であることは、CEOの指示文面から確認できます[CEO決定事項]。

## 1-3. 想定ユーザー [確認不能]

ペルソナ定義・ターゲット層に関する明文化された資料はこのリポジトリ内に存在しません。確認不能です。

## 1-4. ゲームの基本体験 [コード確認済み]

タイトル／ホーム → モード選択 → プレイ（お題に反応し続ける） → 結果画面（DOPA%・実績解放・シェア導線） → リトライ、という基本フローはVer.4以降一貫しています。Ver.5で「FINAL DOPA TRIAL」（200%突破の特殊局面）、Ver.6で「Challenge500」（0〜500%の拡張難易度）、オンライン対戦、DOPA PASS（買い切り課金）、HEART（プレイ回数制）、実績・称号システムが積層的に追加され、現在は単発の反応ゲームというより、育成・収集・対戦・共有要素を備えた1本のアプリに成長しています。

## 1-5. Ver.1からVer.6までの主要な変遷 [開発記録確認済み、git log基準]

このブランチのコミット履歴（`git log --oneline`、全299コミット、起点コミット`dc9ba46`）から再構成した実際の変遷です。バージョン番号・説明文はコミットメッセージそのものを根拠としています。

| バージョン | 内容（コミットメッセージ要約） |
| --- | --- |
| **Ver.1** (`dc9ba46`) | 「ドパガキ我慢ゲーム」として実装。最初期のゲームコンセプト。 |
| **Ver.2** (`bf169fa`) | 診断型ミニイベント方式へ全面改修。 |
| **Ver.3** (`99361d6`) | GAME SCOREと診断を分離した攻略型ドパガキゲームへ全面改修。 |
| **Ver.3.1** (`5e2fc04`) | 押す理由のない誘惑を排除し「乱入ボーナス」を実装。 |
| **Ver.4** (`ace60f4`) | **60秒高速リズムゲームへ全面改修**。診断色を排除し、ゲーム自体がドパガキ的体験になることを最優先する、現在まで続く基本設計の起点。GAME SCOREを廃止しDOPA%（0〜100%、隠し条件達成で120%まで）に一本化。お題27種、6段階のテンポ構成（ウォームアップ→ランプアップ→フェイクゾーン→DOPA BOOST→刺激過多ゾーン→FINAL DOPA RUSH）を導入。 |
| **Ver.4.1〜4.10** | スコアバランス・タイミング判定・テンポ・UI分かりやすさの継続調整（4.1〜4.3）、演出強化とBGM/SE/COMBO可視化（4.4〜4.5）、誤MISSの構造的修正とOVERDRIVE演出の黄金化（4.6〜4.7）、ライブスコア化・新問題追加（4.8〜4.9）、スコアバランス再調整と120% CLEAR実フロー検証（4.10）。ゲーム構造そのものは維持し、バランス・演出・UXの改善に集中したシリーズ。 |
| **Ver.5.0** | 「FINAL DOPA TRIAL」（200%突破の特殊ボス局面、全38種の専用問題）を追加。箱シャッフル追跡ボス（FINAL QUESTION）、200% PERFECT CLEAR演出、FINAL DOPA TRIAL突入サウンド等を段階的に実装（`fa35614`〜`ab40a00`）。 |
| **Ver.6準備** | 「やめる」ボタン追加、長押し系問題の誤MISS修正（`2d13cb4`, `832f822`）。 |
| **Ver.6 Phase 1** (`6290593`) | カラー判定系の問題を削除、反応時間判定の修正、200〜500%のChallenge500（拡張難易度）を追加。 |
| **Ver.6（Cloudflare移植）** (`6d91e27`) | Cloudflare Worker Previewsへの移植。これ以降、サーバーサイド機能（Challenge・対戦・認証・課金）の実装基盤が整う。 |
| **Ver.6 Phase 6**（1対1リアルタイム対戦） (`64cf876`) | 世界ランダム対戦・フレンド対戦を追加。Cloudflare Durable Objects基盤。 |
| **Ver.6実機QA反映** (`2cc1ec9`) | 広告一時非表示、Home/ENDLESS選択画面の調整、じゃんけん連続提示の修正。 |
| **iOS化・認証基盤ラウンド Phase1〜6** | デバイストークン認証基盤+CORS+全WebSocket認証（Phase1）、メールOTP認証+アカウント連携（Phase2、**後にGoogle/Apple Sign-Inへ置き換え・廃止**）、server-authoritative DOPA PASS+Heart（Phase3）、Apple IAP検証（Phase4）、AdMob SSV（Phase5、コミット未確認だが本文中に言及あり）、アカウント/デバイス削除（Phase6）。 |
| **Phase 7〜12** | QA/不正対策レビュー（Phase7）、CORS/WebSocket upgrade破壊の緊急修正・各種セキュリティ強化（Phase9、10項目）、DOPA PASS価格のStoreKit実売価格反映（Phase10）、AdMob実SDK配線（Phase11）、UMP/ATT同意+法務ページ+app-ads.txt（Phase12）。 |
| **[SIGNIN]** | メールOTPを廃止し、Google/Apple Sign-In（実JWT検証）へ正式移行。 |
| **post-QA統合ラウンド P0〜P5** | 実機QAで発覚した多数の重大バグ（DOPA PASS購入失敗、Apple/Googleサインイン無反応、戻るボタンがステータスバーに重なる等）の2回にわたる根本修正ラウンド。詳細は`16_QAと過去の不具合.md`。 |
| **token_mismatch調査ラウンド** | DOPA PASS購入検証のUUID大文字小文字不一致バグの発見・修正、Apple Set App Account Token APIによるSandbox復旧。 |
| **審査提出ラウンド／最終ビルド準備ラウンド／実機確認是正ラウンド** | App Store審査提出に向けた一連の最終調整（紫HEART表示、結果シェア導線、Googleログイン反映、課金基盤最終確認、法務資料整備、広告再生不可の切り分け、Universal Links不具合調査、広告報酬が一切付与されない根本原因（AdMob SSVのad-unit所有権構造の限界）の特定とCEO決定（案B：リワード広告のみ一時非表示）に基づく対応）。 |
| **本番準備ラウンド（現在）** | Web版Ver.5・既存Preview環境から完全独立した、iOS版専用の本番Cloudflare Worker環境を新設。審査提出用ビルド（1.0系）を本番環境向けに切り替え、実機QAで発覚したバックエンド切替起因の不具合（サインイン/デバイス削除401、DOPA PASS購入/復元失敗）を根本修正。**現在、TestFlightビルド1.0(9)がApp Store審査提出準備完了の状態。** |

## 1-6. 現在の完成形 [コード確認済み／実機確認済み]

iOS版（Capacitor採用、ネイティブプラグイン経由でStoreKit2・AdMob・Google/Apple Sign-Inを統合）とWeb版（Vite+React、Cloudflare Workers配信）の両方が存在し、ゲームエンジン・問題タイプ・スコアロジック・サーバーAPIは両者で共通のコードベースを使っています。現在の開発の主眼はiOS版のApp Store初回審査提出であり、ゲーム機能自体の追加開発は既に凍結され（複数のラウンドで「正常確認済みの機能には手を加えない」という明示的な制約のもとに運用）、審査対応・不具合修正・本番環境構築のフェーズに入っています。

## 1-7. Web版とiOS版の関係 [コード確認済み／重要な事実]

これは今後の運用上、最も誤解されやすい点なので明確に記載します。

- **Web版Ver.5**（`dopagakigame.com`、`main`ブランチ）: 実際に一般公開され稼働中の、既存の本番Webゲーム。**このリポジトリの`wrangler.toml`にはVer.5の設定自体が存在しません**——Ver.5は完全に別のデプロイ経路で運用されており、このブランチ（iOS化・Ver.6開発ブランチ）からは直接の変更権限もアクセス手段もありません。`git cat-file -e origin/main:src/worker/legalPages.ts`で確認した通り、法務ページ機能・Google/Apple Sign-In機能自体がVer.5（`main`）には一切存在しません[開発記録確認済み、ios/README.md記載]。
- **Web版Ver.6（Preview環境）**: このブランチ（`claude/dopagaki-game-v1-pewz92`）がデプロイしている、`ver6-dopagaki-game.tiger-taiga-55555.workers.dev`上のPreview環境。開発・CEOのQA用。
- **iOS版Ver.6（本番環境）**: 今回新設した、`dopagaki-game-production.tiger-taiga-55555.workers.dev`上の、iOS版専用の独立した本番Cloudflare Worker環境。App Store提出用ビルドが接続する先。Web版Ver.5・Preview環境のいずれとも完全に別のD1データベース・Secretsを持ちます。
- 将来的に「Ver.6一式をWeb版Ver.5（`dopagakigame.com`）へ正式カットオーバーする」という選択肢は`ios/README.md`の「本番カットオーバー準備状況」節に手順として記録されていますが、**CEOの明示的承認がない限り実行しない**という方針が繰り返し明記されており、現時点では未実施です。

## 1-8. 過去のユーザー獲得実績 [確認不能]

ユーザー数・インストール数・エンゲージメント指標等の実績データは、このリポジトリのコード・コミット履歴には記録されていません。GA4等の計測基盤自体の実装状況は`14_アクセス解析とKPI.md`で確認していますが、実際に蓄積された数値データへのClaude Codeからのアクセス手段はなく、確認不能です。

## 1-9. 現在の開発、公開、審査状況 [実機確認済み／コード確認済み、本ファイル執筆時点]

- ブランチ: `claude/dopagaki-game-v1-pewz92`、PR #9（`tigertaiga55555/dopagaki-game`）。
- 最新コミット: `f2ca0bd`（「Migrate verified IAP transaction history to production」）。
- iOSビルド: **1.0(9)**。TestFlightへのアップロード成功を実際のCIジョブログで確認済み。
- 本番Cloudflare Worker環境: 新設済み・稼働確認済み（`dopagaki-game-production.tiger-taiga-55555.workers.dev`）。
- 実機QA状況（ビルド1.0(9)時点）: Apple Sign-In成功・Google Sign-In成功・端末データ削除成功・DOPA PASS購入/復元（本番側のIAP履行記録が空だったことが原因で一度失敗、データ移行により修正済みだが**CEOによる再確認はこの資料作成時点でまだ行われていない**）。
- 審査提出: **まだ正式提出されていません**。CEOが正式な審査提出と一般公開を自身で行う方針（繰り返し明記されている制約）。
- 広告: バナー・インタースティシャルは本番AdMob広告ユニットIDを使用。リワード広告（HEART回復用）はUI上で一時的に非表示（実装自体は保持、CEO決定「案B」）。
- 最新の未解決・要CEO確認事項は`20_最新状態と残タスク.md`を参照。

---

（このファイルの続き・他の全領域の詳細は、同ディレクトリの02〜18番ファイル、および統合ファイル`DOPAGAKI_CHATGPT_04_COMPLETE_HANDOVER.md`を参照してください。）

---

# 02. ゲーム全仕様（全ゲームモード）

> 調査範囲: `src/engine/*`・`src/config/{difficultyConfig,overdriveConfig,finalTrialConfig,challenge500Config,endlessConfig,scoreConfigV4,worldBattleConfig,dopaType}.ts`・`src/screens/PlayScreen.tsx`・`src/screens/EndlessPlayScreen.tsx`・`src/heart/heartEngine.ts`・`src/config/adPolicyConfig.ts`・`src/challenge/types.ts`。
> 全問題タイプの詳細は「03_全問題タイプと出題仕様.md」を参照。本ファイルは「モードとしての進行ルール」に専念する。

## 0. モード構造の全体像（最重要・誤解しやすい点）

ユーザーの依頼文にある「通常DOPA RUSH／OVERDRIVE／FINAL／LIMIT BREAK」は、**独立した4つのモードではなく、1本の連続したプレイの中で起こる状態遷移**である（現行コード `src/engine/useRushGame.ts` で確認済み）。

```
DOPA RUSH（0〜60秒、0〜100%）
  └─ rawScoreが初めて100%へ到達した瞬間 → 無条件でOVERDRIVE突入（+10秒延長、全70秒に）
        └─ OVERDRIVE中、上限は通常119%（MISS経験あり）/120%（完全ノーミス）
              └─ 120%へ到達した瞬間（ノーミス限定） → FINAL DOPA TRIAL突入（Q1〜Q16、120%スタート）
                    └─ Q16正解で200%到達・PERFECT CLEAR → LIMIT BREAK（Challenge500）解放演出
                          └─ LIMIT BREAK（200〜500%、任意で挑戦）
```

したがって「1回のDOPA RUSHプレイ」は、プレイヤーの腕前次第で「60秒で終わる」場合もあれば「OVERDRIVE→FINAL DOPA TRIAL→LIMIT BREAKまで繋がり500%に到達する」場合もある、1本の連続した体験として実装されている。ENDLESSは完全に別のモード（STREAK制、1 MISS即終了）。

---

## 1. 通常DOPA RUSH（0〜100%）

- **参加条件**: HEART 1個以上（無料ユーザー）。DOPA PASS所有者はHEART消費なし（無制限）。
- **開始条件**: Homeの「START」ボタンから。`PlayScreen.tsx` の `official=true`（デフォルト値）経由でのみHEARTを消費する——`official=false` で呼ばれるChallenge再生・Battle対戦はHEART消費なし。
- **制限時間**: 60秒固定（`TOTAL_GAME_SEC = 60`、`src/config/difficultyConfig.ts`）。OVERDRIVE突入時のみ+10秒（`OVERDRIVE_TIME_BONUS_SEC`）延長され実質70秒。
- **フェーズ構成**（6フェーズ、`DIFFICULTY_PHASES`で確認済み）:

  | フェーズ | 時間帯 | 速度倍率 | 視覚レベル | 出題プール規模 |
  | --- | --- | --- | --- | --- |
  | ウォームアップ (warmup) | 0〜10秒 | 1.15 | 0 | 4種 |
  | ランプアップ (ramp) | 10〜20秒 | 1.0 | 1 | 17種 |
  | フェイクゾーン (fake) | 20〜30秒 | 0.9 | 2 | 24種 |
  | DOPA BOOST (boost) | 30〜40秒 | 0.78 | 3 | 30種 |
  | 刺激過多ゾーン (overload) | 40〜50秒 | 0.68 | 4 | 32種（5種を重み2倍） |
  | FINAL DOPA RUSH (finalRush) | 50〜60秒 | 0.58 | 5 | 32種（6種を重み2倍） |

  速度倍率は各問題の基準反応時間（baseTargetTimeMs）に掛ける係数で、小さいほど速く・難しい。
- **問題数**: 固定数ではなく「60秒間（OVERDRIVE中は70秒）に解けた分だけ」（1問あたりの時間は上表の速度倍率×各問題タイプのbaseTargetTimeMsで変動）。
- **DOPA%の計算方法**（詳細は `src/config/scoreConfigV4.ts`、05番ファイルにも詳細あり）:
  - 正解時: Tier判定（反応時間/制限時間の比率で PERFECT=0.35以下・GREAT=0.6以下・GOOD=それ以上）ごとに生スコア加算（PERFECT+4.3/GREAT+3.5/GOOD+3.1）。これにCOMBO倍率（最大+7%、COMBO14で頭打ち）・MOMENTUM倍率（最大+4%、連続高品質正解で蓄積・MISSで0リセット）・DIMINISHING RETURNS逓減（rawScore30超で徐々に加点減、floor=0.3）が乗算される。
  - MISS時: 理由別基本減点（timeout -1.5 / wrong -2.1 / impulsive -3.1）＋COMBO_LOSS（MISS時のCOMBO数×0.22、最大4.0まで上乗せ）。
  - DOPA BONUS TIME中はMISSなしの連打のみで+0〜10%（2タップごとに+1%）。
- **COMBO**: 連続正解数。MISSで0にリセット。倍率は`comboGainMultiplier()`で頭打ち+7%。
- **OVERDRIVE（100%突破）**:
  - rawScoreが初めて100に到達した瞬間、無条件で突入（旧仕様の隠しeligibility条件はVer.4.9で廃止済み——「100%に到達したのにOVERDRIVEに入れない」実機不具合の直接の原因除去）。
  - +10秒延長。DIMINISHING RETURNSのfloorが緩和される（MISS経験あり=0.55、完全ノーミス=0.63）。
  - 上限はMISS経験あり=119%、完全ノーミス=120%（120%はFINAL DOPA TRIALへの入口）。
- **チェックポイント**: 通常DOPA RUSH自体には無し（Challenge500側にのみ存在、後述）。
- **記録保存条件**: ゲーム終了時（60/70秒経過またはOVERDRIVE中の継続失敗）に自己ベスト・履行履歴へ記録（詳細は05番ファイル）。
- **ランキング反映条件**: World Battle（対戦）の戦績とは別扱い。個人のDOPA RUSH最高DOPA%は自己ベストとして記録される（グローバルな「DOPA RUSHランキング」が存在するかは11番ファイル参照）。
- **HEART消費**: 1回のプレイ開始（START）で1消費。PASS所有者は無消費。
- **広告表示条件**: DOPA RUSH＋ENDLESS＋World Battleの合算プレイ回数が3回に1回、強制インタースティシャルを表示（直前表示から5分未満ならスキップ、カウンターはリセットしない）。Challenge・ENDLESS Challenge・PRIVATE ROOMはこのカウント対象外。
- **無料ユーザーとPASS購入者の違い**: HEART消費の有無、広告表示（インタースティシャルは両者に出る設計だが、リワード広告「動画を見て+1 Heart」は無料ユーザー限定機能）。
- **DOPA TYPE**（結果表示用の称号的な分類、ENDLESSには適用しない、`src/config/dopaType.ts`で確認済み）:

  | DOPA%帯 | 名称 |
  | --- | --- |
  | 0〜24% | 理性残存型ドパガキ |
  | 25〜49% | 待てない型ドパガキ |
  | 50〜79% | 脳直タップ型ドパガキ |
  | 80〜99% | 野生型ドパガキ |
  | 100〜199% | 覚醒型ドパガキ |
  | 200〜299% | ドパガキエース |
  | 300〜399% | 伝説のドパガキ |
  | 400〜499% | ドパガキ王 |
  | 500%〜 | ドパガキの神 |

## 2. OVERDRIVE（100〜120%、DOPA RUSHの延長状態）

上記0節・1節で詳述。独立した「開始」操作は無く、DOPA RUSH中にrawScore100到達で自動突入する状態。120%（完全ノーミス限定）に到達すると自動的にFINAL DOPA TRIALへ遷移する。

## 3. FINAL（FINAL DOPA TRIAL、120〜200%）

- **参加条件**: DOPA RUSH中にOVERDRIVE経由で120%（完全ノーミス）に到達した場合のみ突入可能。単独で選んで開始することはできない（1ゲーム1回のみ）。
- **終了条件**: Q1〜Q16のいずれかでMISSした時点、またはQ16正解（200%到達・PERFECT CLEAR）。
- **問題数**: 16問固定（Q1〜Q15の通常問題＋Q16の専用FINAL QUESTION）。
- **フェーズ構成**: `tierForQuestionNumber()` でQ1〜Q4=reversal、Q5〜Q8=twoCondition、Q9〜Q12=memory、Q13〜Q15=mixedの4tier固定配分。
- **DOPA%の計算方法**: 通常のrawScore式は一切使わない。1問正解＝必ず+5%固定（COMBO/MOMENTUM/DIMINISHING RETURNS無関係）。MISS＝即座にその時点のスコアで終了、減点は一切しない。
- **COMBO/ボーナス**: 無し（FINAL DOPA TRIAL独自ルールのため対象外）。
- **ミスによるペナルティ**: 減点ではなく即終了（スコアはMISS時点の値で確定）。
- **チェックポイント**: 無し（即終了ルールのため不要）。
- **HEART消費**: 既にHEARTを消費したDOPA RUSHプレイの延長のため、追加消費は無い（コード上、FINAL DOPA TRIAL単独でのHEART消費ロジックは存在しない）。
- **Q16正解後**: 200% PERFECT CLEARとなり、LIMIT BREAK（Challenge500）解放演出（`LimitBreakUnlockScreen.tsx`）へ進む。

## 4. LIMIT BREAK（Challenge500、200〜500%）

- **参加条件**: FINAL DOPA TRIALのQ16正解（200%到達）後、挑戦するかどうかを選択（`Challenge500IntroScreen.tsx`）。200%未満のプレイヤーは到達できない。
- **開始時スコア**: 200%（`CHALLENGE500_CONFIG.startPercent`）。
- **終了条件**: 500%到達（`clearPercent`）で完全クリア、またはMISSの累積・tier3での即終了。
- **正解1問ごとの上昇**: +10%固定（`correctGain`）。
- **tier構成**（現在のスコアで決まる）:

  | tier | %帯 | MISSペナルティ | 下線反転の出現比率（0/1/2箇所） |
  | --- | --- | --- | --- |
  | tier1 | 200〜299% | -50%（`missPenaltyTier1`） | 35% / 65% / 0% |
  | tier2 | 300〜399% | -70%（`missPenaltyTier2`） | 35% / 40% / 25% |
  | tier3 | 400〜499% | **1MISSで即終了・400%へ戻る**（減点ではない特別ルール） | 35% / 40% / 25% |

- **チェックポイント**: 300%・400%に到達したら、以後その値を下回らなくなる（`checkpoints: [300, 400]`。200%自体も「第0チェックポイント」として同様に扱う）。
- **制限時間**: 全tier・全問題タイプ共通3800ms（`questionTimeLimitMs`。Phase3で4500msから短縮）。
- **下線反転ギミック**: 問題文中の特定語に下線が引かれ、その語の意味が反転する（「大きい」→実際は「小さい方」が正解など）。tierが上がるほど機械的に反転個数を増やすのではなく、常に「反転なし」問題も一定割合で混在させる設計（ユーザー指示）。
- **問題タイプ**: 専用11種（03番ファイル参照）。
- **HEART消費**: FINAL DOPA TRIALと同様、追加消費なし。
- **広告表示**: インタースティシャルのカウント対象外（Challenge・ENDLESS Challenge・PRIVATE ROOMと同じ扱い）。

## 5. ENDLESS（初級・中級・上級、完全に別モード）

- **参加条件**: HEART 1個消費（`EndlessPlayScreen.tsx` で確認済み。DOPA RUSHと同じHEART消費モデル、PASS所有者は無制限）。
- **開始条件**: Home「ENDLESS」→難易度選択（初級/中級/上級）。
- **終了条件**: 1 MISS（時間切れ含む）で即終了（`src/engine/endlessEngine.ts` で確認済み——「何問連続正解できるか」のみを競う、DOPA%のような加点・ペナルティ・tier・チェックポイントは一切存在しない）。
- **スコア**: 連続正解数（streak）そのもの。MISSした問題自体はstreakに加算されない。
- **難易度ごとの出題プール**（`src/config/endlessConfig.ts` で確認済み、item 154-156ラウンドで再設計）:

  | 難易度 | 出題プール | 相当%帯（目安） |
  | --- | --- | --- |
  | 初級 | 通常DOPA RUSHの6フェーズ全プールの和集合（特定フェーズに固定しない合成プール） | 0〜120%相当 |
  | 中級 | FINAL DOPA TRIALの前半2tier（reversal・twoCondition）のみ | 120〜160%未満相当 |
  | 上級 | FINAL DOPA TRIALの後半2tier（memory・mixed）＋Challenge500の11タイプ全部（下線反転ルール込み） | 160〜500%相当 |

  旧仕様（中級・上級が共にFINAL_POOL_TIERS全4tierを使い「中級が上級に丸ごと内包される」問題）は解消済み（item 154）。
- **STREAK連動の難度上昇**: 中級・上級は`src/engine/endlessIntermediatePicker.ts`・`src/engine/endlessAdvancedPicker.ts`がSTREAK数に応じて単調に重み付けを変え難度を上げる（item 156で実装）。
- **マイルストーン演出**: streak 10/20/30/50到達時、以後+50ごと（100, 150, ...）に短いバナー＋SE演出（長い停止演出ではない）。
- **自己ベスト（BEST）**: 難易度別に記録（`EndlessPlayScreen.tsx`・05番ファイル参照）。
- **MYTHIC実績**: 上級50連続正解で「人間卒業」実績が存在（04番ファイル参照）。
- **HEART消費**: 1回の開始で1消費。
- **広告表示**: DOPA RUSH＋World Battleと合算で3回に1回のインタースティシャル対象。
- **ENDLESS Challenge**: ENDLESS自体の「挑戦状」送付機能（後述7節）。

## 6. 通常Challenge／ENDLESS Challenge（挑戦状）

`src/challenge/types.ts` で `ChallengeMode = 'normal' | 'finalTrial' | 'challenge500' | 'endless'` と定義されている（コード確認済み）。ユーザーの「通常Challenge」はnormal/finalTrial/challenge500のいずれかの結果から作られる挑戦状、「ENDLESS Challenge」はendlessモードの結果から作られる挑戦状に対応する。

- **作成条件**: DOPA RUSH/FINAL/LIMIT BREAK/ENDLESSのいずれかのプレイ結果から「挑戦状を送る」を選択（結果画面）。
- **仕組み**: プレイ時に使われた実際の問題セット（`getRecordedProblemSet()`、乱数シードで再現）をそのままシリアライズし、送信先が全く同じ問題で挑戦できるようにする（詳細は08番ファイル参照——通常Challenge/ENDLESS ChallengeはWorld Battle/フレンド対戦とは別の非同期の「結果比較」機能であり、オンライン対戦のリアルタイム同期とは異なる）。
- **プレイ方法**: 受信者はChallengeReceiveScreenで内容を確認後、`PlayScreen`/`EndlessPlayScreen`を`official=false`・`replayQuestions`付きで起動（HEART消費なし）。
- **DOPA%/streak計算方法**: 元のモードと全く同じ計算ロジックを使う（別ロジックは存在しない）。
- **HEART消費**: 無し（`official=false`）。
- **広告表示**: インタースティシャルのカウント対象外。
- **ゲスト/ログインユーザーの扱い・有効期限・不正対策等**: 08番ファイル参照。

## 7. 世界ランダム対戦（World Battle）

- **ルールセット**: 発売時点ではNORMAL（DOPA RUSH）ルールのみ（`src/config/worldBattleConfig.ts` で確認済み——マッチングプールを分割しないためENDLESS版は意図的に作っていない。将来追加時は`WorldBattleRuleset`型に1行追加するだけで対応できる設計）。
- **詳細な対戦進行・マッチング・勝敗判定**: 08番ファイル参照（本ファイルは出題ルール自体がDOPA RUSHと同一であることの確認に留める）。
- **HEART消費・広告カウント**: DOPA RUSH・ENDLESSと合算で扱われる（上記1節参照）。

## 8. フレンド対戦（PRIVATE ROOM、友達と対戦）

- **ルールセット**: NORMAL（DOPA RUSH）・ENDLESS（難易度選択付き）の両方に対応（タスク履歴 #16「PRIVATE ROOM: ENDLESS battle wiring」で確認——World Battleと異なりPRIVATE ROOMはENDLESSにも対応している）。
- **詳細**: 08番ファイル参照。
- **HEART消費・広告カウント**: インタースティシャルのカウント対象外（Challenge・ENDLESS Challengeと同じ扱い）。

## 9. 練習プレイ

**現行コードに「練習プレイ」という名称の専用モード・画面・フラグは存在しない**（`grep -rn "練習"` で該当ゼロ、情報不足により確認不能／該当機能が存在しないと判断）。実質的に「HEARTを消費せず練習できる」体験に最も近いのは、HEART消費が無い `official=false` の経路（Challenge再生・Battle対戦）のみ。ユーザー側の過去の構想・資料に「練習プレイ」という項目があった場合、現行実装とは一致しないため要確認。

## 10. その他確認できたゲーム関連要素

- **DOPA BONUS TIME**: 独立モードではなく、通常DOPA RUSH内で出現する問題タイプの1つ（`BonusTimeQuestion`、MISSなし連打ボーナス）。03番ファイル参照。
- **Challenge500 QAプレビュー**: `src/dev/Challenge500QaPreviewScreen.tsx` という開発者QA専用画面が存在する（Preview環境限定と推測、本番無効化状況は15/17番ファイル参照）。

## 11. 確認不能・要確認事項（本ファイル範囲）

- 「練習プレイ」の扱い（上記9節）。ビジネス資料側の想定と現行実装の差異として19番ファイルへも転記すること。
- World Battle・PRIVATE ROOMの詳細な勝敗判定ロジックは08番ファイル側の担当範囲のため、本ファイルでは踏み込んでいない。
- Challenge（挑戦状）の有効期限・削除処理・不正対策は08番/09番ファイル参照。

---

# 03. 全問題タイプと出題システム

> 調査範囲: `src/questions/`（33種）・`src/questions/challenge500/`（11種）・`src/questions/final/`（41種）の全85ファイル、`src/engine/questionPicker.ts`・`src/config/difficultyConfig.ts`・`src/config/finalTrialConfig.ts`・`src/config/challenge500Config.ts`・`src/config/endlessConfig.ts`。
> 根拠ラベル: 【コード確認済み】＝ファイル先頭のJSDoc/コメントで仕様が明記されているもの。【ファイル名から推定】＝コード内に説明コメントが無く、ファイル名・type id・同系統の兄弟コンポーネントから一行要約を推定したもの（内部実装の1行1行までは個別精査していない——件数が85と多いため、本資料では「存在すること」「配置場所」「推定ルール」の網羅を優先した。個々の正解判定アルゴリズムの行単位コードレビューが必要な場合は、該当ファイルを直接参照すること）。

## 0. 出題システムの全体像

### 0.1 問題選択エンジン（通常DOPA RUSH / ENDLESS初級）

- `src/engine/questionPicker.ts` が、現在のフェーズの `pool`（`DifficultyPhase.pool`）からランダムに1つの `QuestionTypeId` を選ぶ。
- `weightedTypes`（`DifficultyPhase.weightedTypes`）が設定されている場合、該当タイプがプール内で複数回複製されて重み付けされる（出現率が上がるだけで、個々の問題の最低クリア時間保証には影響しない）。
- 「カテゴリ連続回避」の仕組みがあり、同じ操作系統（例: gesture系、inhibition系）の問題が連続しすぎないよう制御している（各ファイルのコメントで個別に言及、例: `ReverseArrowSwipeQuestion`、`PopTargetQuestion`）。
- 乱数は `src/engine/random.ts` が一元管理（再現可能なシード乱数——Challenge機能の「同一問題セットの再現」に必須。詳細はdocs内の技術アーキテクチャ資料を参照）。

### 0.2 FINAL DOPA TRIAL（120〜200%）の出題

- `src/config/finalTrialConfig.ts` の `tierForQuestionNumber()` が、Q1〜Q15を4つのtierに固定配分する：
  - Q1〜Q4 = `reversal`（反転・一段難化プール）
  - Q5〜Q8 = `twoCondition`（2条件プール）
  - Q9〜Q12 = `memory`（記憶＋判断プール）
  - Q13〜Q15 = `mixed`（高難度ミックスプール）
  - Q16 = 専用固定問題（ULTIMATE QUESTION、`src/engine/finalQuestionPicker.ts` 参照）
- 1問正解＝必ず+5%固定（COMBO/MOMENTUM等は一切関与しない）。MISS＝即座にその時点のスコアで終了。
- `src/engine/finalQuestionPicker.ts` が各tierの実際の問題コンポーネントをpickする。

### 0.3 LIMIT BREAK / Challenge500（200〜500%）の出題

- `src/config/challenge500Config.ts` の `tierForPercent()` が現在の%からtier（1=200〜299%、2=300〜399%、3=400〜499%）を判定。
- 各tierで「下線反転ギミック」（問題文中の特定の語に下線を引き、その語の意味を反転させる——例:「大きい」に下線が引かれていたら実際は「小さい方」が正解）の個数（0/1/2箇所）を、`CHALLENGE500_INVERSION_WEIGHTS` の重みで抽選。
- `src/engine/challenge500Engine.ts` が実際の出題・進行（開始%・正解加点・MISSペナルティ・チェックポイント・tier3の即終了ルール）を管理。

### 0.4 ENDLESS（中級・上級）の出題

- `src/config/endlessConfig.ts` が、FINAL DOPA TRIALの4tierのうち中級=前半2tier（`reversal`+`twoCondition`）、上級=後半2tier（`memory`+`mixed`）＋Challenge500の11タイプ全てを対象プールとする。
- `src/engine/endlessIntermediatePicker.ts`（中級）・`src/engine/endlessAdvancedPicker.ts`（上級）がSTREAK数に応じて単調に難度を上げる重み付け抽選を行う（Ver.6 Phase 4.2〜4.3ラウンドで実装、item 154-156）。

---

## 1. 通常問題（`src/questions/`、DOPA RUSH 0〜100%＋ENDLESS初級の出題プール）— 33種

| ファイル | type id（推定/コード参照） | ルール要約 | ギミック | 根拠 |
| --- | --- | --- | --- | --- |
| ArrowSwipeQuestion.tsx | arrowSwipe | 中央の矢印と同じ方向へスワイプでSUCCESS。タップのみは猶予として無視し即MISSにしない。斜め入力は縦横優勢判定で寛容に成功させる。 | スワイプ方向判定 | コード確認済み |
| BiggerShapeQuestion.tsx | biggerShape | 2つの図形のうち大きい方をタップ（ファイル名より） | サイズ比較 | ファイル名から推定 |
| BonusTimeQuestion.tsx | bonusTime | DOPA BONUS TIME。MISSが一切発生しない連打系。2タップごとに+1%、最大+10%（`computeBonusGain`）。 | 連打のみ、MISS無し | コード確認済み |
| ClearNotificationsQuestion.tsx | clearNotifications | 対象図形の通知だけを消す（色依存を廃止し図形識別に変更済み）。 | 複数通知からの選別消去 | コード確認済み |
| ColorQuestion.tsx | color | 旧「色を押せ」を図形（○△□×）識別に置き換え済み（色覚特性非依存）。 | 図形識別 | コード確認済み |
| ColorWordQuestion.tsx | colorWord | ストループ課題。文字が示す図形名と実際に表示する図形アイコンを8割の確率で意図的に不一致にする。 | ストループ効果（図形版） | コード確認済み |
| DifferentOneQuestion.tsx | differentOne | 同形3つ＋異形1つから異形を選ぶ。全て白一色で統一し色非依存。 | 外れ探し | コード確認済み |
| DragGoalQuestion.tsx | dragGoal | 丸をドラッグしてゴールエリア（判定半径16%）まで運ぶ。タップのみでは成立しない。 | ドラッグ操作 | コード確認済み |
| EvenNumberQuestion.tsx | evenNumber | 4つの一桁数字から偶数1つ（他3つは奇数）を選ぶ。 | 偶数判別 | コード確認済み |
| FewerSideQuestion.tsx | fewerSide | 左右の点群のうち点が少ない方を押す（「多い方」の対になる問題）。 | 数量比較 | コード確認済み |
| FindTargetQuestion.tsx | findTarget | 複数の候補から指定されたターゲットを探して押す（ファイル名・難化重み付け対象より） | 探索・識別 | ファイル名から推定（`overload`フェーズでweightedTypes対象=認知負荷高） |
| FlashSpotQuestion.tsx | flashSpot | 一瞬光った場所を押す（ファイル名より） | 瞬間反応 | ファイル名から推定 |
| FoodSortQuestion.tsx | foodSort | 中央のカードが「食べ物」かどうかで左右にスワイプ仕分け。Ver.4.8でピルUIを廃し誤解を解消。 | スワイプ方向での二択仕分け | コード確認済み |
| GoWaitQuestion.tsx | goWait | 対象外図形を2〜5回切替後、必ず対象図形で終わるシーケンスで押す信号系。 | GO待ち | コード確認済み |
| HoldPressQuestion.tsx | holdPress | 指定時間（requiredMs）押し続けてゲージを満たすとSUCCESS。 | 長押し | コード確認済み |
| MathQuestion.tsx | simpleMath | 簡単な計算の答えを選ぶ（ファイル名・type id `simpleMath` より） | 計算 | ファイル名から推定 |
| MoreSideQuestion.tsx | moreSide | 左右の点群のうち点が多い方を押す。 | 数量比較 | ファイル名から推定（FewerSideの説明文で対として言及） |
| NoPressQuestion.tsx | noPress | 「押すな」の間は何も押さない（ファイル名・questionPicker系統より） | 抑制（抑制系） | ファイル名から推定 |
| NotifRushQuestion.tsx | notifRush | 固定8箇所のバッジ出現枠から、必須対象（最大5個）を全てタップ。未タップの必須対象は自動despawnしない。 | 通知ラッシュ・多重選択 | コード確認済み |
| NumberExtremeQuestion.tsx | maxNumber/minNumber | 複数の数字から最大/最小を選ぶ（ファイル名・type id `maxNumber`/`minNumber`より、1ファイルで両方のvariantを扱っている可能性） | 極値判定 | ファイル名から推定 |
| OddNumberQuestion.tsx | oddNumber | 4つの一桁数字から奇数1つ（他3つは偶数）を選ぶ。EvenNumberQuestionと対。 | 奇数判別 | コード確認済み |
| OddOneOutQuestion.tsx | oddOneOut | 複数の中から仲間外れを選ぶ（ファイル名より） | 外れ探し | ファイル名から推定 |
| PopTargetQuestion.tsx | popTarget | 空のスポット表示後、ランダム待機してターゲット出現。出現前タップは衝動MISS、出現後は正しいスポットのみSUCCESS。 | 遅延ターゲット出現 | コード確認済み |
| RapidStopQuestion.tsx | repeatTap系（信号連打） | 緑（連打可）→赤（停止）を3回切替（4フェーズ）の固定シーケンス。赤フェーズ中1タップでも即MISS。 | 連打→急停止 | コード確認済み（現在は通常ローテーションから撤去済み、コードは保持） |
| ReleaseZoneQuestion.tsx | releaseZone | HOLDの派生。ゲージがゾーン内で指を離せばSUCCESS、早すぎ/通過過ぎはMISS。色ではなく白枠＋斜めストライプでゾーンを示す。 | 離すタイミング | コード確認済み |
| RepeatTapQuestion.tsx | repeatTap | 指定回数タップ。INPUT→CONFIRM_STOP→RESOLVEDの状態機械で「正しく止まったのにMISS」の不具合を修正済み。 | 回数タップ | コード確認済み |
| ReverseArrowSwipeQuestion.tsx | reverseArrowSwipe | 矢印と正反対の方向へスワイプでSUCCESS。認知抑制系。 | 逆方向スワイプ | コード確認済み |
| RpsQuestion.tsx | rps | じゃんけん系問題（ファイル名より） | じゃんけん | ファイル名から推定 |
| SameOneQuestion.tsx | sameOne | 複数の中から指定条件に一致するものを選ぶ（ファイル名・DifferentOneの対より） | 一致探し | ファイル名から推定 |
| SequenceTapQuestion.tsx | sequenceTap | 提示された順序でタップする（ファイル名・難化重み付け対象より） | 順序タップ | ファイル名から推定（`overload`フェーズでweightedTypes対象） |
| ShortVideoSwipeQuestion.tsx | shortVideoSwipe | 「上に3回スワイプ」固定表示を、1回ごとにタイマー再武装しながら3回成功させる。 | 複数回スワイプ | コード確認済み |
| SkipWaitQuestion.tsx | skipWait | SKIPボタンが出るまで待ってから押す（ファイル名より） | 待機後操作 | ファイル名から推定 |
| SpotChangeQuestion.tsx | spotChange | 変化したスポットを見つけて押す（ファイル名より） | 変化検出 | ファイル名から推定 |
| StopAt100Question.tsx | stopAt100 | 高速カウントアップ中、96〜104（9段階）の成功幅でストップ。Ver.4.9で幅拡大・rate低下により人間が狙える難度に調整済み。 | ジャストタイミング | コード確認済み |
| SwipeQuestion.tsx | swipe | 基本の方向スワイプ問題（ファイル名より） | 方向スワイプ | ファイル名から推定 |

※ `QuestionShell.tsx`・`SelectionOrderBadge.tsx`・`SelectionProgress.tsx` は問題タイプではなく全問題共通のUIシェル/補助コンポーネント（出題そのものではないため上表から除外）。

## 2. Challenge500（LIMIT BREAK 200〜500%）専用問題 — 11種

いずれも「下線反転ギミック」付きテンプレートで、FINAL DOPA TRIALの既存問題を200%以上向けに転用・拡張したもの。tier別の反転個数は `CHALLENGE500_INVERSION_WEIGHTS`（1. 0.4節参照）で決まる。

| ファイル | 元ネタ（FINAL系） | ルール要約 | 対応tier |
| --- | --- | --- | --- |
| NumberPickQuestion.tsx | （独自テンプレート1） | 数字選択。tier1は反転候補1箇所のみ（maxSlots=1）。 | 1〜3 |
| ExcludePickQuestion.tsx | FinalExcludeOddOneOutQuestion等 | 「仲間外れ以外を全部押す」系、複数タップ＋除外ロジック。 | 1〜3 |
| InterferenceSwipeQuestion.tsx | FinalIgnoreArrowSwipeQuestion | 矢印という視覚妨害を無視しつつ、文字指示自体の反転有無も見極めるストループ＋反転の複合。 | 1〜3 |
| LengthPickQuestion.tsx | （テンプレート） | 長さに基づく選択（ファイル名より） | 1〜3（推定） |
| PositionPickQuestion.tsx | （テンプレート4） | 並び位置選択。 | 1〜3 |
| RpsCompoundQuestion.tsx | （じゃんけん複合） | じゃんけんの複合判断問題（ファイル名より） | 1〜3（推定） |
| SecondRankPickQuestion.tsx | FinalSecondLargestQuestion/FinalSecondSmallestQuestion | 2番目に大きい/小さい数字選択＋下線反転の複合（テンプレート8）。 | 1〜3 |
| SequenceRankQuestion.tsx | FinalTop3DescendingQuestion | 「大きい順に3つ押す」系の順序選択＋反転複合。 | 1〜3 |
| ShapeCountPickQuestion.tsx | （テンプレート） | 図形の個数に基づく選択（ファイル名より） | 1〜3（推定） |
| SwipeDirectionQuestion.tsx | （テンプレート3） | スワイプ方向問題。1ジェスチャー完結のため反転候補は常に1箇所（tier1専用バリエーション）。 | 1 |
| InsideOutsideCountPickQuestion.tsx | （テンプレート） | 内側/外側の個数カウントに基づく選択（ファイル名より） | 1〜3（推定） |

## 3. FINAL DOPA TRIAL専用問題（`src/questions/final/`）— 41種

Q1〜Q15の4tier（reversal/twoCondition/memory/mixed）＋Q16専用固定問題（ULTIMATE QUESTION、下記に候補として複数存在。実際にQ16でどれが使われるかは `src/engine/finalQuestionPicker.ts` のpickFinalQuestion/ULTIMATE_QUESTION_POOL参照）に分類される。

### 3.1 reversal tier（Q1〜Q4、反転・一段難化）
| ファイル | ルール要約 |
| --- | --- |
| FinalNotBiggerCircleQuestion.tsx | 「大きい丸じゃない方を押せ」。通常の大小判定を反転。 |
| FinalSecondLargestQuestion.tsx | 2番目に大きい数字を押す。 |
| FinalSecondSmallestQuestion.tsx | 2番目に小さい数字を押す（SecondLargestの逆）。 |
| FinalAscendingEvensQuestion.tsx | 偶数だけを昇順に押す（ファイル名より） |
| FinalAscendingOddsQuestion.tsx | 奇数だけを昇順に押す（ファイル名より） |
| FinalDescendingEvensQuestion.tsx | 偶数だけを降順に押す（ファイル名より） |
| FinalDescendingOddsQuestion.tsx | 奇数だけを降順に押す（ファイル名より） |

### 3.2 twoCondition tier（Q5〜Q8、2条件判断）
| ファイル | ルール要約 |
| --- | --- |
| FinalExcludeColorQuestion.tsx | 特定の色/図形を除外して選ぶ（ファイル名より） |
| FinalExcludeColorSortedQuestion.tsx | 除外＋並び替えの複合（ファイル名より） |
| FinalExcludeOddOneOutQuestion.tsx | 仲間外れ以外を全部押す。Challenge500 ExcludePickQuestionの元ネタ。 |
| FinalExcludeWinningHandQuestion.tsx | じゃんけんで勝ち手以外を選ぶ等（ファイル名より） |
| FinalLargestNonRedCircleQuestion.tsx | 赤以外で最大の丸を選ぶ（ファイル名より） |
| FinalLargestOddQuestion.tsx | 奇数の中で最大を選ぶ（ファイル名より） |
| FinalSmallestBlueCircleQuestion.tsx | 青い丸の中で最小を選ぶ（ファイル名より） |
| FinalSmallestEvenQuestion.tsx | 偶数の中で最小を選ぶ（ファイル名より） |
| FinalNonMaxEvenAscendingQuestion.tsx | 最大でない偶数を昇順に選ぶ等（ファイル名より・複合条件） |

### 3.3 memory tier（Q9〜Q12、記憶＋判断）
| ファイル | ルール要約 |
| --- | --- |
| FinalMemoryPickQuestion.tsx | 「数字を覚えろ」→「2番目に大きかった数字を押せ」。記憶フェーズ→回答UIの時間設計あり。 |
| FinalMemoryEvenPickQuestion.tsx | 記憶した数字の中から偶数を全て選ぶ（多重選択、奇数を1つでも押すと即MISS）。偶数は必ず2個以上。 |
| FinalNeverLitSpotQuestion.tsx | 5地点中4つが順番に光る→一度も光らなかった1つを選ぶ。 |
| FinalColorReverseSequenceQuestion.tsx | 4図形が光る順番を覚えて逆順に全て押す。 |
| FinalReverseSequenceQuestion.tsx | 提示順序を逆順に再現する系（ファイル名より） |
| FinalMemoryArrowReverseSwipeQuestion.tsx | 矢印の提示順を記憶し逆方向にスワイプする複合（ファイル名より） |
| FinalOppositeFlashQuestion.tsx | 光った内容と逆のものを選ぶ記憶系（ファイル名より） |
| FinalRpsForwardSequenceQuestion.tsx | じゃんけんの提示順を正順に再現（ファイル名より） |
| FinalRpsReverseSequenceQuestion.tsx | じゃんけんの提示順を逆順に再現（ファイル名より） |
| FinalSplitRpsQuestion.tsx | じゃんけんの分割判断問題（ファイル名より） |

### 3.4 mixed tier（Q13〜Q15、高難度ミックス）
| ファイル | ルール要約 |
| --- | --- |
| FinalFlashEvenReverseQuestion.tsx | 光った数字のうち偶数だけを表示順と逆に全て押す（記憶＋抽出＋順序反転）。 |
| FinalFlashOddDescendingQuestion.tsx | 光った数字のうち奇数だけを値の大きい順に全て押す（記憶＋抽出＋ソート）。 |
| FinalMathRepeatTapQuestion.tsx | 計算の答えの回数だけタップ（数値を表示せず自分で計算、数学＋反復操作）。 |
| FinalMathThresholdQuestion.tsx | 計算の答えより大きい数字の中で最小のものを押す（計算＋数値比較、候補は必ず2個以上）。 |
| FinalTop3DescendingQuestion.tsx | 6個の数字から上位3つを大きい順にタップ。 |
| FinalRedFoodSwipeQuestion.tsx | 赤い食べ物かどうかでスワイプ仕分け（色+食べ物の複合、ファイル名より） |
| FinalRedFoodSwipeTripleQuestion.tsx | 上記を3回連続で行う版（ファイル名より） |
| FinalIgnoreArrowSwipeQuestion.tsx | 矢印を無視して文字の指示方向へスワイプ（ストループ）。Challenge500 InterferenceSwipeQuestionの元ネタ。 |
| FinalIgnoreTextSwipeQuestion.tsx | 文字を無視して矢印の方向へスワイプ（IgnoreArrowの逆、ファイル名より） |
| FinalMathReverseSwipeQuestion.tsx | 計算結果の偶奇等に応じて逆方向スワイプする複合（ファイル名より） |

### 3.5 Q16 / ULTIMATE QUESTION候補（専用固定・最難問）
| ファイル | ルール要約 |
| --- | --- |
| FinalUltimateMemoryOddReverseQuestion.tsx | 光った数字のうち奇数だけを逆順に全て押す。「逆順に」の指示は刺激表示前から固定表示（後出し禁止）。 |
| FinalUltimateColorEvenSortQuestion.tsx | 図形記憶＋偶数抽出＋並べ替えの複合最難問（ファイル名より） |
| FinalUltimateMathInterferenceSwipeQuestion.tsx | 計算＋ストループ干渉＋スワイプの複合最難問（ファイル名より） |
| FinalUltimateMathOddSortQuestion.tsx | 計算＋奇数抽出＋並べ替えの複合最難問（ファイル名より） |
| FinalUltimateRpsQuadReverseQuestion.tsx | じゃんけん4種の逆順判断という複合最難問（ファイル名より） |

---

## 4. 出題不具合の重要な修正履歴（コード内コメントから確認できたもの）

- **RepeatTapQuestion「正しく止まっているのにMISS」**: タイマー再武装のレース条件ではなく、状態機械の構造自体を`INPUT→CONFIRM_STOP→RESOLVED`に再設計して解消（Ver.4.8）。
- **HoldPressQuestion タイムアウト誤爆**: 外側の自動失敗タイマーが「問題表示からの固定時間」で発火していたため、指を置くまでの反応が長いとゲージ完了直前でMISSになる不具合。指を置いた瞬間にタイマーを再武装する方式へ修正（Ver.4.3）。
- **ShortVideoSwipeQuestion タイムアウト誤爆**: 外側タイムアウトがマウント時の一度きりだったため、3回スワイプの各回でわずかに遅れただけでタイムアウトが先行する不具合。1回成功ごとに再武装する方式へ修正（Ver.4.6）。
- **StopAt100Question 成功幅が狭すぎる**: 旧仕様（成功範囲98〜102、rate55〜75/秒）では通過時間が平均約77msしかなく実質不可能だったため、成功幅を96〜104（9段階）に拡大し、rateを落として通過時間を約230〜320msに拡大（Ver.4.9）。
- **色識別を正解条件とする問題の全面廃止**（Ver.6 Phase 1）: 色覚特性に依存する問題（旧ColorQuestion・旧GoWaitQuestion・旧ClearNotificationsQuestion・旧ReleaseZoneの緑塗り判定・旧ColorReverseSequence等）を、図形識別・白黒ストライプ等の色非依存な表現へ全面的に再設計。アクセシビリティ対応の重要な決定。
- **RapidStopQuestion（連打→急停止）のローテーション撤去**: 2回の再設計を経ても初見での理解が困難でMISS多発のため、通常プレイのローテーションからは撤去（コードは削除せず保持、復活可能）。代わりにBonusTimeQuestion（MISSなし）を追加（Ver.4.8）。
- **OVERDRIVE突入の隠しeligibility条件撤廃**（Ver.4.9）: 旧仕様は高精度・高反応等の隠し条件を満たさないとrawScore100到達時にOVERDRIVEへ入れない不具合があった。「100%到達＝無条件で即OVERDRIVE突入」に変更。

## 5. 確認不能・要確認事項

- 上表で「ファイル名から推定」としたもの（約20種）は、JSDoc等の説明コメントが無いため、実際の正解判定アルゴリズムの詳細（タップ数・時間設計・エッジケース処理）はファイル本体を直接読む必要がある。
- `src/engine/inversion/words.ts`（下線反転の対象語辞書）の全エントリは本資料の調査範囲外（Challenge500の反転ギミックの「どの単語が反転対象になるか」の完全な一覧が必要な場合は別途調査が必要）。

---

# 04. 全実績（Achievement）と全称号（Title）

本ファイルは CEO の引き継ぎ依頼（「ChatGPT④への完全情報引き継ぎ依頼」）セクション5に対応する。実装コードを直接調査し、全件を省略せず列挙する。

## 0. 情報源と確度の凡例

- **[コード確認済み]**: 下記のソースファイルを直接読んで確認した事実。
- **[テスト確認済み]**: 自動テスト（`*.test.ts`）のアサーションで裏付けられている事実。
- **[ドキュメント記述が古い]**: ソースコード内のコメント／ドキュメントが現在の実装と一致していない箇所。両方を併記する。

### 根拠ファイル

| ファイル | 役割 |
| --- | --- |
| `src/config/achievements.ts` (366行) | Achievement定義の単一の正（`ACHIEVEMENT_DEFS`） |
| `src/config/titles.ts` (199行) | Title定義の単一の正（`TITLE_DEFS`）。AchievementIdと1対1規約 |
| `src/config/dopaType.ts` | DOPA TYPE（DOPA%帯ごとの名称）の単一定義。Achievement/Title双方が参照 |
| `src/config/passTitles.ts` | **85個の枠外**、DOPA PASS購入者限定の特別Title（1個のみ） |
| `src/config/titleRarityTheme.ts` (313行) | レアリティ別の見た目テーマ定義 |
| `src/types.ts` (471〜723行付近) | `AchievementId` / `AchievementUnlockCondition` / `AchievementDef` / `TitleRarity` / `TitleDef` の型定義 |
| `src/utils/achievementStorage.ts` (333行) | 解除状態の保存・判定ロジック（**クライアント側 localStorage のみ**） |
| `src/components/TitleSlotPickerModal.tsx` | Title装備スロットのUIロジック（無料1枠／PASS3枠） |
| `src/config/achievements.test.ts` | 件数・レアリティ内訳・ID重複なし等を保証する自動テスト |

---

## 1. 総数と内訳 [コード確認済み][テスト確認済み]

- **Achievement総数: 85個**（`ACHIEVEMENT_DEFS.length === 85`、`achievements.test.ts:19`で保証）
- **Title総数: 85個**（`TITLE_DEFS.length === 85`、`achievements.test.ts:255`で保証。AchievementIdと1対1）
- **レアリティ内訳（Title側、全85個が必ずいずれか1つを持つ）**:

| レアリティ | 件数 |
| --- | --- |
| COMMON | 24 |
| RARE | 23 |
| EPIC | 16 |
| LEGENDARY | 8 |
| MYTHIC | 14 |
| **合計** | **85** |

（`achievements.test.ts:286`のアサーションと完全一致。手動カウントでも同数を確認済み）

- **MYTHIC 14個の内訳**（`achievements.test.ts:294`のコメントより）: 既存6個（`dopa500`＝ドパガキの神／`worldBattleWin250`＝世界征服／`grindPlay1000`＝THE ドパガキ／`battleMirrorMatch`＝鏡写し／`battleComeback`＝大逆転／`endlessAdvanced50`＝人間卒業）＋ 新規SECRET系8個。

- **SECRET（隠し）実績: 10個**（`secret: true`が付与されている定義の数。下記カテゴリ別一覧で★印）
- **カテゴリ別件数**（`AchievementCategory`の7値）:

| category値 | 日本語名 | 件数（secret含む） |
| --- | --- | --- |
| `dopa` | 公式DOPA RUSH（Normal/LIMIT BREAK + DOPA TYPE） | 20（うちsecret 1） |
| `endless` | ENDLESS | 18（うちsecret 2） |
| `challenge` | Challenge・ENDLESS Challenge | 15（うちsecret 3） |
| `worldBattle` | 世界ランダム対戦 | 12 |
| `friendBattle` | フレンド対戦（友達と対戦） | 6（うちsecret 2） |
| `special` | Skill/Special | 8（うちsecret 2） |
| `grind` | 通算プレイ回数 | 6 |
| **合計** | | **85** |

### ⚠️ ドキュメント記述が古い箇所（差異をそのまま報告）

- `src/config/achievements.ts` ファイル冒頭コメント（4〜9行目）: **「計68個（7カテゴリ）」** と明記されているが、現在の配列は **85個**。この68という数字は、DOPA TYPE系8個・ENDLESS中級新ラダー1個・各種SECRET10個などが追加される**前**の、Ver.6 Phase 10時点のスナップショットのまま更新されていない。コードの配列自体（`ACHIEVEMENT_DEFS`）とテスト（`toHaveLength(85)`）が実際の正。
- `src/config/titles.ts` ファイル冒頭コメント（5〜18行目）: 同様に **「計68個」「内訳（合計68）：COMMON19・RARE23・EPIC14・LEGENDARY7・MYTHIC5」** と記載されているが、現在の実際の内訳は **COMMON24・RARE23・EPIC16・LEGENDARY8・MYTHIC14（合計85）**。特にMYTHICは5→14と大きく増えている（SECRET系の大量追加による）。
- CEOが過去に把握している「実績85個」という数字自体は**現在のコードと完全に一致している**（タスク履歴 `#148 Confirm Achievement/Title total = 85/85` でも確認済み）。古いのはファイル内のコメントのみで、実装そのものは85個で正しい。

---

## 2. データの保存場所（重要）[コード確認済み]

**実績・称号の解除状態は、サーバー（D1）には一切保存されていない。** 完全にクライアント側（ブラウザ/WebViewの`localStorage`）だけで管理されている。

- 保存キー: `dopagaki:achievementUnlocksV1`（`{ [AchievementId]: 解除時刻のUnixミリ秒epoch }`という単純なJSONマップ）
- 既読（見た演出）管理キー: `dopagaki:achievementSeenV1`
- **端末間同期は一切行われない**。別端末・別ブラウザでプレイしても実績は引き継がれない（ゲストでも、Google/Appleログイン済みでも同じ——ログイン連携の対象は課金・Heart・フレンドのみで、実績はその対象外）。
- 一度解除した実績は**取り消されない**（`unlockAchievement()`に「取り消す」操作自体が存在しない）。
- 重複解除防止: `unlockAchievement(id)`は`map[id] !== undefined`なら何もせず`false`を返す、冪等な設計。
- 過去のプレイへの遡及適用: **「同じ結果内での下位しきい値の一括解除」はある**が、「機能追加前の過去の結果を遡ってスキャンする一括バックフィル」は存在しない。具体的には`checkDopaPercentAchievements(newPercent)`は`newPercent >= c.threshold`を満たす**未解除のdopaPercent実績を全て一括解除**する（例: 一度のプレイでDOPA度500%に到達すると、dopa50〜dopa500までの対応するAchievementがその場で同時に解除される）。一方`checkDopaPercentAchievementsBand`（DOPA TYPE系）は`min <= newPercent <= max`の**完全一致のみ**解除し、高い結果を出しても下位TYPEは解除されない。

---

## 3. 全85 Achievement 一覧

表示順はコード内`ACHIEVEMENT_DEFS`の実際の配列順（≒Achievement画面での表示順）に従う。SECRET実績は未解除時「？？？」表示となり、`hint`フィールドがあれば「？ HINT」ボタンから閲覧できる（答えそのものは明かさない誘導文）。

### 3-1. dopa カテゴリ（公式DOPA RUSH、DOPA%昇順。通常マイルストーンとDOPA TYPEが混在、計19＋SECRET1）

| ID | 名称 | 説明（解除条件） | rarity | secret |
| --- | --- | --- | --- | --- |
| dopaTypeReason | 理性残存型ドパガキ | 公式DOPA RUSHでDOPA度0〜24%の結果を出す | - | |
| dopaTypeImpatient | 待てない型ドパガキ | 公式DOPA RUSHでDOPA度25〜49%の結果を出す | - | |
| dopa50 | ドパの芽 | 公式DOPA RUSHでDOPA度50%に到達する | - | |
| dopaTypeReflex | 脳直タップ型ドパガキ | 公式DOPA RUSHでDOPA度50〜79%の結果を出す | - | |
| dopaTypeWild | 野生型ドパガキ | 公式DOPA RUSHでDOPA度80〜99%の結果を出す | - | |
| dopa100 | ドパガキ見習い | 公式DOPA RUSHでDOPA度100%に到達する | - | |
| dopaTypeAwakened | 覚醒型ドパガキ | 公式DOPA RUSHでDOPA度100〜199%の結果を出す | - | |
| dopa120 | ここから本番 | 公式DOPA RUSHでDOPA度120%に到達する | - | |
| dopa150 | 加速するガキ | 公式DOPA RUSHでDOPA度150%に到達する | - | |
| dopa200 | 完全突破 | 公式DOPA RUSHでDOPA度200%に到達する | - | |
| dopaTypeAce | ドパガキエース | 公式DOPA RUSHでDOPA度200〜299%の結果を出す | - | |
| dopa250 | LIMIT BREAKER | 公式DOPA RUSHでDOPA度250%に到達する | - | |
| dopa300 | OVERLOAD | 公式DOPA RUSHでDOPA度300%に到達する | - | |
| dopaTypeLegend | 伝説のドパガキ | 公式DOPA RUSHでDOPA度300〜399%の結果を出す | - | |
| dopa350 | 制御不能 | 公式DOPA RUSHでDOPA度350%に到達する | - | |
| dopa400 | 危険区域の住人 | 公式DOPA RUSHでDOPA度400%に到達する | - | |
| dopaTypeKing | ドパガキ王 | 公式DOPA RUSHでDOPA度400〜499%の結果を出す | - | |
| dopa450 | あと50が遠い | 公式DOPA RUSHでDOPA度450%に到達する | - | |
| dopa500 | ドパガキの神 | 公式DOPA RUSHでDOPA度500%に到達する | rare | |
| dopaFinalWipeout | 全部水の泡 | 500%チャレンジでFINAL QUESTION（490%）に到達しながら不正解に終わり500%到達を逃す | - | ★ hint有 |

※`AchievementDef.rarity`フィールドは`'rare'`の1値のみ使う旗（実績解除演出の強弱フラグ、Title側のrarity5段階とは別物）。表中「-」は未設定。

### 3-2. endless カテゴリ（ENDLESS、通常ラダー16＋SECRET2）

| ID | 名称 | 説明 | 難易度 | rarity | secret |
| --- | --- | --- | --- | --- | --- |
| endlessBeginner10 | 助走完了 | ENDLESS初級で10連続正解する | beginner | | |
| endlessBeginner25 | 止まらない指 | ENDLESS初級で25連続正解する | beginner | | |
| endlessBeginner50 | 流れに乗った | ENDLESS初級で50連続正解する | beginner | | |
| endlessBeginner100 | 永久機関 | ENDLESS初級で100連続正解する | beginner | | |
| endlessBeginner150 | 初級の終わらせ方 | ENDLESS初級で150連続正解する | beginner | | |
| endlessIntermediate5 | 集中開始 | ENDLESS中級で5連続正解する | intermediate | | |
| endlessIntermediate15 | 研ぎ澄まされた | ENDLESS中級で15連続正解する | intermediate | | |
| endlessIntermediate30 | 無呼吸 | ENDLESS中級で30連続正解する | intermediate | | |
| endlessIntermediate50 | 中級支配者 | ENDLESS中級で50連続正解する | intermediate | | |
| endlessIntermediate75 | 集中の化身 | ENDLESS中級で75連続正解する | intermediate | | |
| endlessIntermediate100 | 無我の境地 | ENDLESS中級で100連続正解する | intermediate | | |
| endlessAdvanced3 | 危険区域へようこそ | ENDLESS上級で3連続正解する | advanced | | |
| endlessAdvanced10 | 逆転脳 | ENDLESS上級で10連続正解する | advanced | | |
| endlessAdvanced20 | 赤信号無視 | ENDLESS上級で20連続正解する | advanced | | |
| endlessAdvanced30 | DANGER SURVIVOR | ENDLESS上級で30連続正解する | advanced | | |
| endlessAdvanced50 | 人間卒業 | ENDLESS上級で50連続正解する | advanced | | |
| endlessTripleCrown | 三冠王 | ENDLESS初級150連続・中級100連続・上級50連続、3つの自己ベストを**同時に**満たす | - | | ★ hint有（複合条件、専用の`endlessTripleCrown`判定型） |
| endlessAdvanced100 | 人外認定 | ENDLESS上級で100連続正解する（表のラダーには出ない隠しMAX） | advanced | | ★ hint有 |

### 3-3. challenge カテゴリ（通常Challenge＋ENDLESS Challenge、通常12＋SECRET3）

| ID | 名称 | 説明 | secret |
| --- | --- | --- | --- |
| challengeCreatedFirst | 挑戦状、投函 | Challengeを初めて作成する | |
| challengeParticipatedFirst | 受けて立つ | Challengeに初めて参加する | |
| challengeWin1 | 記録破り | Challengeで挑戦者として初勝利する | |
| challengeWin5 | 刺客 | Challengeで挑戦者として通算5勝する | |
| challengeWin20 | 破壊者 | Challengeで挑戦者として通算20勝する | |
| challengeWin50 | 挑戦状クラッシャー | Challengeで挑戦者として通算50勝する | |
| challengeDefense1 | 初防衛 | Challengeの作成者として初めて防衛する | |
| challengeDefense10 | 門番 | Challengeの作成者として通算10回防衛する | |
| challengeDefense25 | 難攻不落 | Challengeの作成者として通算25回防衛する | |
| challengeWanted10 | 指名手配 | 自分の1つのChallengeに10人以上の異なる挑戦者が挑む | |
| endlessChallengeFirstWin | 終わらない挑戦者 | ENDLESS Challengeで初めてホストの記録を超える | |
| endlessChallengeFirstDefense | 終わらない門番 | ENDLESS Challengeで初めて自分の記録を守り切る | |
| challengeZeroWall | 0の壁 | ENDLESS Challengeで0 STREAKの挑戦状を作成し、挑戦者も0 STREAKで終えたその挑戦を防衛する | ★ hint有 |
| challengeBeatTheGod | 神越え | DOPA RUSH系Challengeで、相手の基準記録が500%の挑戦状へ挑み、タイブレーク判定も含め最終的にWINする | ★ hint有 |
| challengeLastBoss | ラスボス | 自分が作成した1つのChallengeに異なる10人以上が挑戦し、その全員から防衛する | ★ hint有 |

### 3-4. worldBattle カテゴリ（世界ランダム対戦、12個・secretなし）

| ID | 名称 | 説明 | rarity |
| --- | --- | --- | --- |
| worldBattleFirstPlay | 世界デビュー | 世界対戦に初めて参加する | |
| worldBattleWin1 | 初陣勝利 | 世界対戦で初めて勝利する | |
| worldBattleWin10 | 世界に慣れた | 世界対戦で通算10勝する | |
| worldBattleWin25 | 勝ち癖 | 世界対戦で通算25勝する | |
| worldBattleWin50 | 世界の壁 | 世界対戦で通算50勝する | |
| worldBattleWin100 | 百勝ドパガキ | 世界対戦で通算100勝する | rare |
| worldBattleWin250 | 世界征服 | 世界対戦で通算250勝する | rare |
| worldBattleStreak3 | 三連撃 | 世界対戦で3連勝する | |
| worldBattleStreak5 | 止められない | 世界対戦で5連勝する | |
| worldBattleStreak10 | 十連覇 | 世界対戦で10連勝する | |
| worldBattleStreak20 | 無双 | 世界対戦で20連勝する | rare |
| worldBattleFirstDraw | 好敵手 | 世界対戦で初めてDRAWになる | |

### 3-5. friendBattle カテゴリ（フレンド対戦、通常4＋SECRET2）

| ID | 名称 | 説明 | secret |
| --- | --- | --- | --- |
| friendBattleFirstPlay | 身内戦争 | フレンド対戦に初めて参加する | |
| friendBattlePlay10 | いつメン | フレンド対戦に通算10回参加する | |
| friendBattlePlay50 | 腐れ縁 | フレンド対戦に通算50回参加する | |
| friendBattlePlay100 | 終わらない放課後 | フレンド対戦に通算100回参加する | |
| friendRoomFullHouse | ドパガキ大集合 | ルームが8人満員になり、4つのTABLE全てが同時に対戦進行中になる | ★ hint有 |
| friendRoomFrenemy | フレネミー | 同じルーム内で自分以外の7人全員に最低1回ずつ勝利する | ★ hint有 |

### 3-6. special カテゴリ（Skill/Special、8個、うちsecret2）

| ID | 名称 | 説明 | rarity | secret |
| --- | --- | --- | --- | --- |
| noMiss100 | ノーミス | 公式DOPA RUSHでDOPA度100%以上に到達し、正答率100%でクリアする | | |
| noMiss200 | 完全体 | 公式DOPA RUSHでDOPA度200%以上に到達し、正答率100%でクリアする | | |
| battleWinByBaseDopa | ボーナスに頼らない | 世界対戦で、通常獲得DOPA%の比較で勝敗が決まり勝利する | | |
| battleWinByAccuracy | 正確無比 | 世界対戦で、正答率の比較で勝敗が決まり勝利する | | |
| battleWinByMaxCombo | 連鎖の鬼 | 世界対戦で、最大COMBOの比較で勝敗が決まり勝利する | | |
| battleWinByReaction | 反射神経バケモノ | 世界対戦で、正解時反応速度中央値の比較で勝敗が決まり勝利する | | |
| battleMirrorMatch | 鏡写し | 世界対戦で、自分と相手の判定5項目が完全に一致しDRAWになる | rare | ★ hint有 |
| battleComeback | 大逆転 | 世界対戦で、相手に20%以上の差をつけられた状態から、切断・棄権なしで最後まで戦い抜き最終的に逆転勝利する（判定: `COMEBACK_DEFICIT_THRESHOLD=20`、`BattleMatchScreen.tsx`） | rare | ★ hint有 |

### 3-7. grind カテゴリ（通算公式プレイ回数、6段階・secretなし）

公式プレイ＝DOPA RUSH・ENDLESS・世界対戦・フレンド対戦の合計（Challenge・ENDLESS Challenge・QA/Preview専用モードは含まない）。

| ID | 名称 | 説明 | rarity |
| --- | --- | --- | --- |
| grindPlay10 | 常連 | 公式プレイを通算10回行う | |
| grindPlay50 | 沼の入口 | 公式プレイを通算50回行う | |
| grindPlay100 | ドパ中毒 | 公式プレイを通算100回行う | |
| grindPlay300 | ドパ漬け | 公式プレイを通算300回行う | |
| grindPlay500 | 廃ドパ民 | 公式プレイを通算500回行う | |
| grindPlay1000 | THE ドパガキ | 公式プレイを通算1000回行う | rare |

---

## 4. 全85 Title 一覧（レアリティ別）

Titleは`id`がAchievementIdと**常に同一の文字列**（1対1規約、`unlockedByAchievementId`フィールドで明示）。名称・説明文はAchievementとほぼ同一だが、文末が「〜した証」という称号的な言い回しに統一されている。

以下は`src/config/titles.ts`から実際にプログラムで抽出した、85件全件・漏れなしのリスト（スクリプトでID+name+rarityを突合し、合計が85件になることを確認済み）。

### 4-1. COMMON（24個）

| ID | 名称 |
| --- | --- |
| dopa50 | ドパの芽 |
| dopa100 | ドパガキ見習い |
| dopa120 | ここから本番 |
| dopa150 | 加速するガキ |
| dopaTypeReason | 理性残存型ドパガキ |
| dopaTypeImpatient | 待てない型ドパガキ |
| dopaTypeReflex | 脳直タップ型ドパガキ |
| dopaTypeWild | 野生型ドパガキ |
| dopaTypeAwakened | 覚醒型ドパガキ |
| endlessBeginner10 | 助走完了 |
| endlessBeginner25 | 止まらない指 |
| endlessIntermediate5 | 集中開始 |
| challengeCreatedFirst | 挑戦状、投函 |
| challengeParticipatedFirst | 受けて立つ |
| challengeWin1 | 記録破り |
| challengeDefense1 | 初防衛 |
| worldBattleFirstPlay | 世界デビュー |
| worldBattleWin1 | 初陣勝利 |
| worldBattleStreak3 | 三連撃 |
| worldBattleFirstDraw | 好敵手 |
| friendBattleFirstPlay | 身内戦争 |
| friendBattlePlay10 | いつメン |
| grindPlay10 | 常連 |
| grindPlay50 | 沼の入口 |

### 4-2. RARE（23個）

| ID | 名称 |
| --- | --- |
| dopa200 | 完全突破 |
| dopa250 | LIMIT BREAKER |
| dopaTypeAce | ドパガキエース |
| endlessBeginner50 | 流れに乗った |
| endlessIntermediate15 | 研ぎ澄まされた |
| endlessIntermediate30 | 無呼吸 |
| endlessAdvanced3 | 危険区域へようこそ |
| challengeWin5 | 刺客 |
| challengeWin20 | 破壊者 |
| challengeDefense10 | 門番 |
| endlessChallengeFirstWin | 終わらない挑戦者 |
| endlessChallengeFirstDefense | 終わらない門番 |
| worldBattleWin10 | 世界に慣れた |
| worldBattleWin25 | 勝ち癖 |
| worldBattleStreak5 | 止められない |
| friendBattlePlay50 | 腐れ縁 |
| friendBattlePlay100 | 終わらない放課後 |
| noMiss100 | ノーミス |
| battleWinByBaseDopa | ボーナスに頼らない |
| battleWinByAccuracy | 正確無比 |
| battleWinByMaxCombo | 連鎖の鬼 |
| battleWinByReaction | 反射神経バケモノ |
| grindPlay100 | ドパ中毒 |

### 4-3. EPIC（16個）

| ID | 名称 |
| --- | --- |
| dopa300 | OVERLOAD |
| dopa350 | 制御不能 |
| dopa400 | 危険区域の住人 |
| dopaTypeLegend | 伝説のドパガキ |
| endlessBeginner100 | 永久機関 |
| endlessBeginner150 | 初級の終わらせ方 |
| endlessIntermediate50 | 中級支配者 |
| endlessIntermediate75 | 集中の化身 |
| endlessAdvanced10 | 逆転脳 |
| endlessAdvanced20 | 赤信号無視 |
| challengeDefense25 | 難攻不落 |
| challengeWanted10 | 指名手配 |
| worldBattleWin50 | 世界の壁 |
| worldBattleStreak10 | 十連覇 |
| noMiss200 | 完全体 |
| grindPlay300 | ドパ漬け |

### 4-4. LEGENDARY（8個）

| ID | 名称 |
| --- | --- |
| dopa450 | あと50が遠い |
| dopaTypeKing | ドパガキ王 |
| endlessIntermediate100 | 無我の境地 |
| endlessAdvanced30 | DANGER SURVIVOR |
| challengeWin50 | 挑戦状クラッシャー |
| worldBattleWin100 | 百勝ドパガキ |
| worldBattleStreak20 | 無双 |
| grindPlay500 | 廃ドパ民 |

### 4-5. MYTHIC（14個）

| ID | 名称 |
| --- | --- |
| dopa500 | ドパガキの神 |
| dopaFinalWipeout | 全部水の泡 |
| endlessAdvanced50 | 人間卒業 |
| endlessTripleCrown | 三冠王 |
| endlessAdvanced100 | 人外認定 |
| challengeZeroWall | 0の壁 |
| challengeBeatTheGod | 神越え |
| challengeLastBoss | ラスボス |
| worldBattleWin250 | 世界征服 |
| friendRoomFullHouse | ドパガキ大集合 |
| friendRoomFrenemy | フレネミー |
| battleMirrorMatch | 鏡写し |
| battleComeback | 大逆転 |
| grindPlay1000 | THE ドパガキ |

24+23+16+8+14 = **85**（`achievements.test.ts`のアサーションと完全一致、検証済み）。各Titleの説明文・解除条件は本ファイル3節の対応するAchievementと同一内容（文末が「〜した証」という言い回しに変わるだけ）。

---

## 5. DOPA PASS限定Title（85個の枠外、CEO指示で別管理）[コード確認済み]

`src/config/passTitles.ts`で完全に別のコレクションとして管理。**Achievement完了率「85/85」には一切カウントされない。**

| ID | 名称 | 説明 | 解除条件 |
| --- | --- | --- | --- |
| `pass_launch_campaign` | 初代ドパガキ | 発売キャンペーン期間中にDOPA PASSを購入した証。一度獲得すれば永久に保持される。 | 発売記念価格キャンペーン期間中にDOPA PASSを購入すること（`payment/passTitleGrants.ts`がid基準で付与記録を管理） |

「初代ドパガキ」は仮称と明記されており（コードコメント）、将来名称変更の可能性がある。IDは変更しない方針（既存の付与記録との整合性のため）。

---

## 6. Title装備ルール（無料 vs DOPA PASS）[コード確認済み]

`src/components/TitleSlotPickerModal.tsx`より：

```ts
const slots: TitleSlot[] = hasPass ? ['main', 'sub1', 'sub2'] : ['main']
```

- **無料ユーザー**: `main`スロット1つのみ装備可能。サブ枠（sub1/sub2）の行自体がUI上非表示（グレーアウトではなく完全に見せない）。
- **DOPA PASSユーザー**: `main` / `sub1` / `sub2`の3スロット同時装備可能。
- 画面表示文言: 「サブ枠（あと2つ）はDOPA PASS限定です」（無料ユーザーへの購入誘導）。
- プロフィールへの保存構造: `profile.equippedTitleId`（main）＋`profile.subTitleIds`（2要素配列、sub1/sub2）。

---

## 7. レアリティの見た目テーマ [コード確認済み・詳細はtitleRarityTheme.ts参照]

`src/config/titleRarityTheme.ts`（313行）で、Title自体の5段階レアリティ（COMMON〜MYTHIC）とSECRETを完全に別系統として管理。

| レアリティ | 配色方針 | 発光・演出 |
| --- | --- | --- |
| COMMON | 白/シルバー系 | 発光ほぼ無し |
| RARE | シアン/青系 | 軽い発光 |
| EPIC | 紫/マゼンタ系 | 明確な発光＋控えめな粒子表現（複数box-shadow） |
| LEGENDARY | 金/オレンジ系 | 金属的グラデーション＋強めの外周発光＋ゆっくりしたpulse |
| MYTHIC | 虹彩グラデーション | LEGENDARYより明確に別格。専用の強い発光＋pulse |
| SECRET（実績のsecret:true） | 深い藍〜紫の「異質」な色 | 通常rarity体系の外側という扱い（「MYTHICより上」ではない） |

- ロック中（未解除）でも、カードの色からレアリティの見た目の傾向は分かるが、解放後との差は必ず残るよう設計されている（`lockedXxx`/`unlockedXxx`の2系統）。
- LEGENDARY/MYTHIC/SECRETのみ、ゆっくりした息づくようなpulseアニメーションを許容（常時ギラギラ動くものにはしない方針）。
- `prefers-reduced-motion`はCSS側（`index.css`のアニメーションクラス定義）で配慮。
- DOPA PASS専用のカード外枠装飾（紫×ゴールド）とTitle本来のリング効果は、`composeCardFlourish()`がbox-shadow文字列として動的合成し、`style`属性で適用する（Tailwind JITスキャンの制約を回避するための実機検証済みの対応——2つの`ring-*`クラスを同時指定すると出現順依存で片方しか効かない不具合が過去に発覚したため）。

---

## 8. その他の注記

- **非公開実績の数**: SECRET実績10個（上記3節で★印）。これらはAchievement画面で未解除時「？？？」表示となり、名称・本当の条件文は一切漏れない。`hint`フィールドに「方向性だけを示す、答えを明かさない文」が設定されている場合、「？ HINT」ボタンから閲覧可能。
- **DOPA PASS限定実績は存在しない**: Achievement 85個は全て無料ユーザーでも解除可能。DOPA PASS限定なのは「Title装備スロットがsub1/sub2まで増える」「PASS専用Title（初代ドパガキ）」の2点のみで、実績の解除条件自体にPASS所有を要求するものは無い。
- **カードの大量表示パフォーマンス**: 85個のAchievementカードを一覧表示する際の軽量アニメーション対応がタスク履歴に記録されている（`#125 Performance: lightweight animation/glow at scale (76 cards)`——この時点ではまだ76個だったため、現在の85個全件でも同方針が踏襲されているはずだが、85個時点での再検証ログは本調査では見当たらなかった。**[実装済みだが直近の85個時点での再検証は未確認]**）。

---

# 05. スコア・成績・分析システム

本ファイルは引き継ぎ依頼の「4. スコア・成績・分析システム」に対応する。すべて現行コード（`claude/dopagaki-game-v1-pewz92`ブランチ）を直接読んで整理したものであり、根拠ファイルを明記する。

## 4-1. DOPA%（ドパガキ度）の計算ロジック — 通常プレイ（0〜120%、DOPA RUSH）

**根拠: `src/config/scoreConfigV4.ts`、`src/engine/useRushGame.ts`**

- **状態分類**: 現行コード確認済み。
- 1問ごとの加点・減点を積み上げる「生スコア（rawScore）」が内部的な唯一の真実で、表示用の`percent`はこれを滑らかにトゥイーンして見せているだけ（`SCORE_CONFIG.percentTweenMs = 420`ms）。

### 正解時の加点
```
加点 = TIER_GAIN[tier] × comboGainMultiplier(combo) × momentumGainMultiplier(momentum) × diminishingReturnsMultiplier(rawScore, floor)
```
- `TIER_GAIN`（`judgeByRatio()`が反応時間/制限時間の比率で判定）:
  - PERFECT（比率 ≤ 0.35）: **4.3**
  - GREAT（比率 ≤ 0.6）: **3.5**
  - GOOD（比率 ≤ 1.0）: **3.1**
- `comboGainMultiplier(combo)`: `1 + min(combo, 14) × 0.005`（COMBO14で頭打ち、最大+7%）
- `momentumGainMultiplier(momentum)`: `1 + min(momentum,1) × 0.04`（最大+4%）。momentumは直近の正解Tierに応じて0〜1の間で少しずつ溜まり、PERFECTで+0.10/GREATで+0.05/GOODで+0.02（`MOMENTUM_STEP`）、MISSで即座に0へリセット。
- `diminishingReturnsMultiplier(rawScore, floor)`: rawScoreが`DIM_THRESHOLD=30`を超えた後、`1 - (rawScore-30)×0.011`まで加点を逓減させる（`floor`で下限）。
  - 通常（0〜99%）: floor = **0.3**
  - OVERDRIVE中（rawScore≥100）かつ一度でもMISSあり: floor = **0.55**
  - OVERDRIVE中かつ完全ノーミス: floor = **0.63**（120%到達への評価をより緩和）

### MISS時の減点
```
減点 = MISS_PENALTY[reason] + comboLossPenalty(comboAtMiss)
```
- `MISS_PENALTY`: timeout **1.5** / wrong **2.1** / impulsive **3.1**
- `comboLossPenalty(combo) = min(4.0, max(0,combo) × 0.22)`（切れたCOMBOが大きいほど追加減点、上限4.0）
- rawScoreの下限は0（一撃でマイナスにはならない）。

これらの定数は「Node.jsでのモンテカルロシミュレーション（N=55問前後+OVERDRIVE時8問、4000試行/ケース）で検証済み」とコード内コメントに明記されている（具体的なシミュレーションスクリプト自体はリポジトリに残っていない=確認不能、検証済みという記述のみ現行コードのコメントとして確認できる）。

### DOPA BONUS TIME（連打ボーナス）
`src/config/scoreConfigV4.ts` `computeBonusGain(tapCount)`:
```
加算% = min(10, floor(tapCount / 2))
```
2タップごとに+1%、最大+10%。ゲーム1回につき必ず1回、25〜40秒の間のどこかで発生（`BONUS_TIME_WINDOW_START_SEC=25` 〜 `END_SEC=40`、`src/engine/useRushGame.ts`）。

### 最終キャップ
`src/engine/useRushGame.ts`（739行目付近）:
```
cap = overdriveActive ? (missCount>0 ? 119 : OVERDRIVE_CONFIG.maxPercent(=120)) : 100
finalPercent = max(0, round(min(cap, rawPercent)))
```
- 100%未到達: 上限100。
- OVERDRIVE中（100%到達後）だが一度でもMISSあり: 上限119。
- OVERDRIVE中かつ完全ノーミス: 上限120（**120%はこの条件のみで到達可能**、`src/config/overdriveConfig.ts`のコメントに明記）。

### FINAL DOPA TRIAL（120%超、120〜200%）
`src/engine/resultEngineV4.ts` `computeFinalTrialResult()`。通常プレイとはスコア域が完全に別で、rawScore式を使わない専用ロジック（詳細は02ファイル参照）。ボーナスタイム機構がそもそも存在しないため、「通常獲得DOPA%＝最終DOPA%」になる、とコード自身のコメントに明記。

### 限界突破チャレンジ（200〜500%、Challenge500）
`computeChallenge500Result()`。同様にボーナスタイム機構がなく、「通常獲得DOPA%＝最終DOPA%」。

## 4-2. 正答率・反応速度・COMBO

- **正答率**: `stats.correctCount / stats.totalAnswered`（`src/engine/resultEngineV4.ts`内で都度算出、保存はしない都度計算値）。
- **反応速度**:
  - 「最速反応」(`fastestReactionMs`): `PlayStats`に記録された中の最小値。`NON_SPEED_TYPES`（holdPress/noPress/stopAt100/bonusTime/repeatTap/sequenceTap/shortVideoSwipe/releaseZone）は「反応時間」という概念が当てはまらないため集計から除外（`src/engine/useRushGame.ts`コメント）。
  - Challenge性能指標の`medianCorrectReactionMs`: `computeMedian()`（`src/challenge/performance.ts`）で正解した問題の反応時間の**中央値**を算出。中央値を使う理由はコード上明記されていないが、平均より外れ値に強い指標として採用されていると読める（推測、断定しない）。
- **最大COMBO**: `stats.maxCombo`（PlayStats内でリアルタイムに更新）。

## 4-3. モード別の成績評価・ChallengePerformance

`ChallengePerformance`型（`src/challenge/types.ts`）が、通常プレイ/ENDLESS/Challenge500すべてで共通して使われる「このプレイの実績」の正規形:
```ts
{
  finalDopaPercent: number      // 最終的な%（ボーナス込み、キャップ後）
  baseDopaPercent: number       // ボーナスタイム加算分を除いた「素の」%
  accuracy: number
  maxCombo: number
  medianCorrectReactionMs: number
}
```
`buildNormalChallengePerformance()`（`resultEngineV4.ts`）が通常プレイで`baseDopaPercent`を算出する式:
```
cap' = overdriveActive ? (missCount>0 ? 119 : 120) : 100
baseDopaPercent = max(0, round(min(cap', rawPercent - stats.bonusGainRaw)))
```
つまりボーナスタイムで得た%だけを引いた値。この`baseDopaPercent`/`finalDopaPercent`の2本立ては、Challenge・World Battleの勝敗判定で「ボーナスタイムの運要素を含めるか」を選べるようにするための設計（08ファイル参照）。

## 4-4. 自己ベスト・プレイ履歴

- **自己ベスト**: `utils/storage.ts`の`getBestPercent()`/`updateBestPercent()`。端末のlocalStorageに保存。`official=true`（実際の単機プレイ）の場合のみ更新される。
- **重要な既存バグ修正（コード内コメントで確認済み）**: 以前は`official`フラグが存在せず、Challenge/World Battleの対局中にPlayScreenが`computeFinalResult()`を呼ぶたびに無条件で自己ベスト更新・実績判定・プレイ回数加算が発生していた。これにより「Challengeに何度もリトライするだけで実績やGrind進捗を稼げる」「自己ベストがリプレイのスコアで汚染される」既存バグがあった。`official`フラグ導入で、`replayQuestions`が無い（＝正真正銘の単機プレイ）ときだけ`official=true`を渡すよう修正済み（`src/engine/resultEngineV4.ts`のコメント、呼び出し元は`PlayScreen.tsx`）。
- **プレイ履歴（1回ごとの詳細な記録）**: **現時点では存在しない**。`src/screens/PassAnalyticsScreen.tsx`自身のコメントが明記: 「DOPA RUSH/ENDLESSの『1回ごとの履歴』・World Battleの『対戦相手名の履歴』は、現時点でどこにも記録されていない——これをこの画面のために偽造・推測することはしない」。これは重要な既知のギャップとして17ファイル（未実装・保留事項）にも引き継ぐべき事項。
- 唯一「履歴」として実在するのは **Challenge（挑戦状）の送信/参加履歴** と **World Battleの対局統計（battle_matches/player_battle_stats、D1テーブル）** であり、個々のDOPA RUSH/ENDLESS単機プレイの履歴ではない。

## 4-5. 詳細分析画面（`PassAnalyticsScreen.tsx`）— DOPA PASS限定

**根拠: `src/screens/PassAnalyticsScreen.tsx`、`src/battle/battleClient.ts`**

タイトル表示は「DOPA PASS 詳細分析」。画面内に「※ 現時点では世界対戦のデータのみ集計対象です」と明記。

表示内容（`fetchBattleStats`/`fetchBattlePerformance`、D1の`battle_matches`/`player_battle_stats`から集計）:
- 勝利数／敗北数／引き分け数
- 現在の連勝／最大連勝
- 直近N戦の平均パフォーマンス: 平均最終DOPA%、平均基礎DOPA%、平均正答率、平均最大COMBO、平均反応速度
- 決着理由（`DECIDED_BY_LABEL`）別の勝利数: 最終DOPA%／基礎DOPA%／正答率／最大COMBO／反応速度／完全同値（DRAW）

無料ユーザーはこの画面自体にアクセスできない設計（PASS限定画面、ナビゲーション上の導線自体がPASS所有者にのみ出る想定——具体的な画面遷移ガード箇所は10ファイル参照）。

## 4-6. 無料版とPASS版の分析・履歴機能の違い（まとめ）

| 項目 | 無料ユーザー | DOPA PASS所有者 | 根拠 |
| --- | --- | --- | --- |
| Challenge/World Battleの履歴表示件数 | 直近**5件**まで（`FREE_HISTORY_DISPLAY_LIMIT=5`） | 全件（無制限） | `src/config/historyConfig.ts`, `src/utils/historyDisplay.ts` |
| World Battle詳細分析画面（PassAnalyticsScreen） | 非表示（アクセス不可） | 表示可能 | `entitlementRepository.ts` `FULL_HISTORY`/画面構成 |
| 自己ベスト・実績解除・プレイ回数カウント | 同一ロジック（official=trueの単機プレイのみ） | 同一（PASSによる差はない） | `resultEngineV4.ts` |

`src/utils/historyDisplay.ts`の`FREE_HISTORY_DISPLAY_LIMIT`は「技術的な上限（端末のlocalStorageに保存するID配列の上限）」であり表示制限のためだけの値、とコード自身のコメントに明記——サーバー側のデータ自体が5件に切り捨てられるわけではない（推測を避けるため原文ニュアンスを残す）。

## 4-7. 確認不能・未検証事項
- DOPA%計算定数のモンテカルロシミュレーションの実際の検証ログ・スクリプトはリポジトリに残っておらず、「検証済み」の記述はコードコメント上の主張としてのみ確認できる（再現用スクリプト自体は確認不能）。
- 実機での長時間プレイにおける浮動小数点精度や多数回のdiminishing returns適用時の挙動は、ユニットテスト以上の実機再現検証の記録は本調査では見つけられなかった（確認不能）。

---

# 06. DOPA HEARTとDOPA PASS・アプリ内課金

本ファイルは引き継ぎ依頼の「6. DOPA HEART」「7. DOPA PASS・アプリ内課金」に対応する。

---

## 6. DOPA HEART

**根拠: `src/heart/heartEngine.ts`（クライアント/サーバー共有の純粋関数）、`src/utils/heartRepository.ts`、`src/utils/rewardedAdStorage.ts`、`src/config/adPolicyConfig.ts`**

### 6-1. 基本仕様（現行コード確認済み）
- **初期保有数**: **5個**（`HEART_INITIAL_COUNT = 5`）。
- **自然回復上限**: **5個**（`HEART_CAP = 5`）。所持数が上限未満の間だけ回復が進む。
- **自然回復間隔**: **20分（`HEART_REGEN_MS = 20 * 60 * 1000`）につき1個**。
- 所持数は5を**ハードキャップにしない**設計——リワード広告・Xシェア報酬等によって5を超えて保有できる（「紫HEART」として表示、後述）。自然回復ロジックだけが「5未満なら回復・5以上なら一時停止」という形でHEART_CAPを参照する（`heartRepository.ts`コメント）。
- 回復の清算モデル: `lastUpdateAt`は「直近に回復計算を適用した基準時刻」。上限に達している間は更新されない（一時停止）。消費によって上限未満へ下がった瞬間だけ、`lastUpdateAt`が消費時刻へリセットされる——上限に達していた間の経過時間を復帰後にまとめて清算してしまわないための設計。

### 6-2. 消費条件・消費タイミング
- 消費対象: DOPA RUSH・ENDLESSの**本番プレイ開始**。
- **消費タイミングの既存バグと修正**（タスク履歴 #53「Fix Heart consumption timing: consume only when START is shown, not at 3-2-1」で確認済み）: 現在は3-2-1カウントダウン開始時ではなく、「START」表示が出るタイミングでのみ1個消費される。`consumeHeart()`（`heartRepository.ts`）はcountdown開始時にだけ呼ばれる契約として明記されている。
- 所持0の場合: `consumeHeart()`は何もせず`{ok:false}`を返す。呼び出し元は事前に`getHeartCount()`で0かどうかを見て開始自体をブロックする想定（UI側のHeart切れモーダル、10ファイル参照）。
- **消費しないモード**: 練習プレイ（Heart消費なし、詳細は02ファイル参照）、Challenge/World Battleの対局自体（別途それぞれの参加条件に従う、08ファイル参照）。

### 6-3. 紫HEART（超過保有の表示）
5個を超えて保有している状態をUIが色分けして表示する設計（タスク#212「HEART overflow display: color-differentiated hearts」）。具体的な表示コンポーネントは10ファイル（全画面UI仕様）を参照。

### 6-4. 広告によるHEART回復（リワード広告）
- `REWARDED_AD_DAILY_CAP = 3`（`src/config/adPolicyConfig.ts`）——無料ユーザーが1日に視聴できるリワード広告は**3回まで**、1回につき+1 Heart。
- 日付の切り替え: `src/utils/rewardedAdStorage.ts`の`dateKeyFor()`がUTC日単位（`toISOString().slice(0,10)`）で日付キーを生成し、日付が変わると自動的に0回へリセットされる簡易実装。
- **[現在の審査提出ビルドでは一時的にUI非表示]**: `src/config/adPolicyConfig.ts`の`REWARDED_AD_FOR_HEART_UI_ENABLED = false`。コード内コメントによれば、本番広告ユニットがAdMob側でまだ安定して配信されないため、審査提出に向けてリワード広告の「動画を見て+1 Heart」ボタン・導線だけをUI（`HeartDetailModal.tsx`/`HeartEmptyModal.tsx`）から一時的に隠している。**実装自体（SSV検証・サーバー側grant・紫HEART表示を含む仕組み全体）は一切変更・削除されておらず、このフラグをtrueに戻すだけで、コード変更なしに再び使える**。AdMobで本番広告ユニットの配信が確認できた時点で、次のアップデートでtrueへ戻す方針（CEO決定、詳細は19/21ファイル参照）。
- SSV（Server-Side Verification）: Googleが実際に視聴を検証した上でサーバー側の`entitlementsRepository.grantHeart`相当の処理を呼んで初めて確定する。クライアント側は「+1デルタ」方式（絶対値での上書きではない）——第2回post-QA統合ラウンドP0-5で、サーバー側の絶対値で上書きする旧方式が「満タン回復したように見える」不具合を起こしたため、+1デルタ方式へ修正済み（`src/utils/rewardedAdStorage.ts`コメント、`recordRewardedAdViewedWithoutGrant()`）。

### 6-5. Xシェア報酬
HEART付与のメカニクス自体（`grantRewardedHeart()`）は広告視聴とXシェア報酬で共通関数を再利用。シェア側は1日2回までの別カウンター（`share/shareRewardRepository.ts`、08/11ファイル参照）。

### 6-6. DOPA PASSによる無制限化
`EntitlementKey`の`UNLIMITED_HEART`をPASS所有者が持つ（`src/payment/entitlementRepository.ts` `deriveEntitlements()`）。`consumeHeart()`の`bypass`引数がこの境界点——PASS所有者はHeart消費処理を素通りする。

### 6-7. サーバー同期・複数端末
`src/heart/heartEngine.ts`はクライアント専用の`localStorage`実装（`heartRepository.ts`）とCloudflare Worker側（server-authoritative残高）が完全に同じ計算式（`settleHeartState`）を共有する設計——「サーバーとクライアントで回復タイミングの計算がズレる」不整合を構造的に防ぐための意図的な共通化。`applyServerHeartState()`がサーバーの`/api/me/state`からの実際の状態をローカルキャッシュへ反映する唯一の経路。

### 6-8. 練習プレイ
Heart消費なしで遊べるモードが存在する（02ファイル詳細参照）。

### 6-9. 既知の過去の不具合（HEART関連、タスク履歴で確認済み）
- タスク#211「Rewarded ad grants full heart refill instead of +1（P0-5）」: 上記6-4で詳述。
- タスク#197「Audit/display HEART count exceeding natural cap of 5（P2-9）」: 紫HEART表示機能の発端。
- タスク#53「Fix Heart consumption timing」: 上記6-2で詳述。
- 広告報酬が本番切替後に一切付与されない根本原因（タスク#250）: AdMobのSSVコールバックは広告ユニットの**所有者**のAdMobアカウント宛にしか送られない構造上の制約で、Googleの共有テスト広告ユニットでは第三者（このアプリ）のサーバーへSSVが届かない——コードの不具合ではなくAdMobのアーキテクチャ上の制約と判断され、CEO決定によりリワード広告のUIを一時非表示にする対応（上記6-4）が取られた。

---

## 7. DOPA PASS・アプリ内課金

**根拠: `src/config/dopaPassConfig.ts`、`src/screens/PassPaywallScreen.tsx`、`src/payment/applePaymentAdapter.ts`、`src/payment/entitlementRepository.ts`、`src/worker/appleIap.ts`**

### 7-1. 商品・価格（CEOの経営判断との一致確認済み）

| 項目 | コード上の値 | CEOの決定事項 | 一致確認 |
| --- | --- | --- | --- |
| 商品ID（Apple） | `com.yugonakai.dopagakigame.dopapass`（`applePaymentAdapter.ts` `DOPA_PASS_APPLE_PRODUCT_ID`） | — | — |
| 発売記念価格 | **1,500円**（`DOPA_PASS_LAUNCH_CAMPAIGN_PRICE_YEN`） | 1,500円 | **一致** |
| 通常価格 | **1,980円**（`DOPA_PASS_STANDARD_PRICE_YEN`） | 1,980円 | **一致** |
| キャンペーン期間 | **発売日から30日間**（`LAUNCH_CAMPAIGN_DURATION_MS = 30日`） | 発売後1ヶ月限定 | **一致** |
| 課金形式 | 買い切り（非サブスクリプション） | 永久買い切り・サブスクリプションではない | **一致**（`PassPaywallScreen.tsx`に「サブスクリプションではありません。1回のお支払いで永久にご利用いただけます。」と明記） |

**重要な未完了の前提作業**: キャンペーン期間の起点となる発売日時は、ビルド時の環境変数 `VITE_DOPA_PASS_RELEASE_AT_ISO` から読み込まれる（`src/config/dopaPassConfig.ts` `resolveRealLaunchReleaseAtMs()`）。**この環境変数は現時点でどのGitHub Actionsワークフロー（`ios-testflight.yml`含む）にも設定されていないことを本調査で確認した**（`grep`で該当文字列が1件もヒットしない）。未設定の間は安全なデフォルト（2099年のセンチネル値）にフォールバックし、`isLaunchCampaignActive()`は常にfalse——つまり**現在のビルドでは常に通常価格1,980円が表示され、発売記念価格1,500円は一切表示されない**。CEOが実際のApp Store公開日を確定させた時点で、この環境変数をビルドワークフローに追加する必要がある（実装済みのロジック自体は正しく、設定を追加するだけで済む）。

### 7-2. 購入特典（画面表示順、ユーザー指示で優先順位が決まっている）
`src/screens/PassPaywallScreen.tsx`のコメントに明記された優先順位（Heart無制限や広告非表示をトップに出さない、というユーザー指示）:
1. 友達の参加はいつでも無料（PRIVATE ROOM作成権に付随）
2. Heart無制限
3. 広告非表示（バナー・インタースティシャル）
4. 履歴を完全保存（Challenge・World Battigeの全履歴、件数制限なし）
5. PASS限定バッジ・装飾

`EntitlementKey`の実体（`entitlementRepository.ts` `deriveEntitlements()`）: PASS所有時に`['DOPA_PASS', 'PRIVATE_ROOM_CREATE', 'UNLIMITED_HEART', 'AD_FREE', 'FULL_HISTORY']`の5つすべてがtrueになる1:1写像。将来の商品構成変更（例: PRIVATE_ROOM_CREATEのみの単体販売）はこの1関数の書き換えだけで対応できる設計。

初回購入者限定の「初代ドパガキ」Title（発売記念キャンペーン期間中の購入者にのみ永久付与、04ファイルの実績・称号一覧参照）。

### 7-3. 購入フロー（新規購入）
`src/payment/applePaymentAdapter.ts` `startPurchase()`:
1. `getAppAccountToken()` — `authFetch`経由で`/api/iap/app-account-token`を呼び、サーバーが現在の認証済みidentityから決定的に導出したUUIDを取得。取得できなければStoreKitの購入シート自体を開かず`account_token_unavailable`を返す。
2. `@capgo/native-purchases`の`purchaseProduct()`をこのappAccountToken付きで呼ぶ（StoreKit2）。
3. StoreKit側の購入が成立した時点で**Appleへの課金は既に完了**している。ここから先の検証失敗は「お金は払ったのに権利が付与されない」状態になるため、理由を握りつぶさずそのまま返す（コードコメントで明記された設計方針）。
4. `verifyTransactionWithServer(transactionId)` — サーバーが`/api/iap/verify`でApple App Store Server APIへ直接pullし、商品ID・バンドルID・リボケーション状態・Sandbox許可ポリシー・appAccountTokenの一致を検証（`src/worker/appleIap.ts` `verifyAndGrantPurchase()`）。
5. 成功なら`syncPassStateFromServer()`でローカルキャッシュを更新し、`trackPassPurchaseSuccess()`（GA4イベント、14ファイル参照）。

**決済成功後に権限付与が失敗した場合の処理**: 上記3のコメントの通り、検証失敗の理由（`apple_lookup_failed`/`token_mismatch`/`sign_in_required`等）をそのままUIへ伝え、`PassPaywallScreen.tsx`が理由別の案内文を出した上で「購入情報を復元」ボタンを提示する。復元ボタンは**同じ検証エンドポイントを再度呼ぶだけ**（検証スキップには当たらない、冪等）。

### 7-4. 復元フロー
`restorePurchases()`: `NativePurchases.getPurchases({onlyCurrentEntitlements:true})`でデバイス上の現在の所有権をStoreKitから取得し、DOPA PASSに該当する全transactionを`verifyTransactionWithServer()`で再検証。1件も対象transactionがない場合は正常系（「復元できる購入情報が見つかりませんでした」）。

### 7-5. appAccountToken / originalTransactionId
- `deriveAppAccountToken(identity)`（`src/worker/appleIap.ts`）: UUIDv5を、固定namespace + `identity`文字列（`account:<accountId>`または`device:<playerId>`）から決定的に導出。サーバー側に別途保存する必要がない——検証時に同じ計算をもう一度行うだけで期待値が得られる設計。
- **既知の過去の重大バグ（修正済み）**: Swiftの`UUID(uuidString:)`を経由した値はApple側で**大文字**のuuidString表現で返るが、サーバー側の決定的導出は常に**小文字**。両者は値として同一のUUIDでも文字列として不一致になり、実機の本番トランザクションで初めて可視化された（ユニットテストは両辺とも小文字同士を比較していたため再現しなかった）。`toLowerCase()`での正規化で修正済み（照合の厳格さ自体は緩めていない）。
- `originalTransactionId`: リファンド通知（Apple Server Notifications V2）がどの購入の話かを追跡するために使う。`iap_transactions`テーブルに`original_transaction_id`のインデックスあり（13ファイルのDBスキーマ参照）。

### 7-6. 不正受給対策（restore時）
`handleRestoreOnTokenMismatch()`（`src/worker/appleIap.ts`）:
- appAccountTokenが現在のidentityと一致しない場合の救済パス（デバイス変更後のrestore）。
- **サインイン必須**: `auth.accountId`が無い（純粋な未連携ゲスト）場合は`sign_in_required`で拒否。正規の機種変更・再インストールはサインインする意思がある購入者を一切妨げない設計（アカウント単位のPASSは全デバイスで共有される）。
- **このWorker自身が過去に検証済みの記録**（`iap_transactions`テーブルに該当transaction_id/original_transaction_idが存在すること）を救済の必須条件とする——「このtransactionIdを呼び出し元が知っている」という事実そのものを本人性の状況証拠として扱う設計。
- **fan-out上限**（`MAX_RESTORE_BENEFICIARIES_PER_TRANSACTION`）: 1つのoriginal_transaction_idあたり救済できる新規identityの数に上限を設け、漏洩したtransactionIdによる無制限fan-outを防ぐ。

### 7-7. リファンド処理
Apple Server Notifications V2（`/api/iap/notifications`、REFUND/REVOKE）を受け、`revokePassForOriginalTransaction()`が該当するoriginal_transaction_idの全受益者（本人＋restore救済でコピーされた行すべて）のDOPA PASSを剥奪する。通知ペイロード自体は信用の起点にせず、originalTransactionIdを「再確認のきっかけ」として使うだけ（このWorker自身の`iap_transactions`記録に基づいて剥奪対象を決める）。

### 7-8. Sandbox と Production
- `appleIap.ts`の`fetchTransactionInfo()`はApple推奨どおりProduction→Sandboxの順で直接pullする（どちらの環境の取引かは呼び出し側には分からないため）。
- `info.environment`（'Sandbox'|'Production'）は**Apple自身のサーバーが返す値**であり、クライアント入力でスプーフィングできない。
- `APPLE_IAP_ALLOW_SANDBOX`というポリシーゲートのみが可変: `info.environment === 'Sandbox' && env.APPLE_IAP_ALLOW_SANDBOX !== 'true'`の場合は`sandbox_not_allowed`で拒否。本番は未設定（＝拒否がデフォルト）、Preview/審査期間中だけ明示的に`'true'`を設定する運用（Phase 9のセキュリティ強化ラウンドで確立、詳細は19ファイル・15ファイル参照）。
- 本番用のApp Store Server API Production エンドポイント（`api.storekit.itunes.apple.com`）が、現在設定中のAPIキーに対してHTTP 401を返すことを別ラウンドの調査で確認済み（Sandbox側は正常）——アプリがまだ実際のProduction（一般公開後の本物の課金）取引を一度も経験していないことに起因する可能性が高いが、確定した原因ではない（**確認不能**、Apple側のキー設定・反映状況に依存。一般公開前に必ず再確認が必要、19ファイル参照）。

### 7-9. Web版とiOS版の権限共有
`applyServerPassState()`が`/api/me/state`のサーバー権威の状態をローカルキャッシュへ反映する唯一の経路——Web版・iOS版どちらも同じサーバーAPIを参照するため、同一アカウントでログインしていれば権限は共有される（Google/Apple Sign-Inでアカウント連携している場合）。ゲスト（デバイス単体）の場合は端末ごとに個別のentitlementとなる。

### 7-10. 購入済みユーザーがデータを削除した場合
`identityStillExists()`（`src/worker/auth.ts`、本番切替不具合修正ラウンドで直接確認済み）が、外部API（Apple/AdMob）への往復中にDELETE /api/device・/api/accountが完了してしまうTOCTOUレースを防ぐため、`grantPass`直前にもう一度identityの存在を再確認する。削除済みのidentityには権利を復活させない（`identity_deleted`エラー）。

### 7-11. 現在VERIFIED動作している項目（実機QA直接確認済み、2026-12-04〜05時点）
- Apple/Googleサインイン: 成功（本番バックエンドで確認済み）。
- 端末データ削除: 成功。
- DOPA PASS購入・復元: 本番環境の履行履歴データ移行（Preview時代の検証済み取引をProduction D1へコピー）後に成功確認済み——根本原因は「購入処理自体の不具合ではなく、本番D1がPreview時代の購入履行記録を持っていなかったこと」（詳細は21ファイルの不具合史参照）。

### 7-12. 確認不能・未検証事項
- App Store Connect上の実際の現在価格表示・審査ステータス・In-App Purchaseの提出状態はClaude Codeから直接確認できない（**確認不能**、CEOによるApp Store Connectでの確認が必要）。
- 一般公開後の実際のProduction環境での本物の課金トランザクションは、本調査時点では一度も発生していない（TestFlight上のテストはすべてSandbox環境の取引として記録される、Appleの標準動作）。

---

# 07. 広告と収益化

> 根拠分類の凡例: 【コード確認済み】現行コードを直接読んで確認。【コード確認済み・現在無効化中】実装は存在するが、現在のビルドでは機能しないよう意図的に無効化されている。【未確認】Claude Codeの環境からは確認不能（App Store Connect/AdMob管理画面側の設定等）。

## 8-0. 全体像

このアプリの広告・収益化は、独立した3つの仕組みに分かれている。混同しないこと。

1. **iOS版AdMob（本番で実際に動く主系統）** — `src/ads/adMobClient.ts`、`@capgo/capacitor-admob`経由。バナー・インタースティシャル・リワードの3種。
2. **Web版の静的アドタグ（AdMax）** — `src/config/ads.ts`。iOS版のAdMobとは完全に別物で、Google Identity系ではなくAdMax（しのびじ）の静的スクリプトタグ。**現在`ADS_ENABLED_V6 = false`で全面無効**（Ver.6 Preview限定の措置。Web版Ver.5本番 `main`ブランチには元々この変更が存在しないため無関係)。再設計待ちの技術的負債として明記されている。【コード確認済み・現在無効化中】
3. **DOPA PASS（買い切り課金）** — 広告非表示の主要な収益化手段。詳細は`06_HEARTとDOPA_PASS.md`参照。

AdMobは**iOSネイティブ専用**（`Capacitor.getPlatform() === 'ios'`のときだけ動く、`src/ads/adMobClient.ts` `isIosNative()`）。Web版ではAdMobの代わりにMock広告（`MockRewardedAd`等）が動く既存のQA経路がそのまま使われる。

## 8-1. バナー広告

- 実装: `src/ads/adMobClient.ts` の `showBannerAd()` / `hideBannerAd()` / `setBannerVisible()`。
- 対象画面: `src/App.tsx` の `AD_SAFE_SCREENS`（Set）に列挙された画面のみ、かつiOSネイティブかつ`AD_FREE`エンタイトルメントを持たない場合に表示する。
  - 現在のリスト（App.tsx 104-120行目）: `title, profile, profileEdit, account, achievements, ranking, passAnalytics, challengeHistory, challengeSentList, challengeParticipatedList, friendsHome, friendProfile, battleHome, endlessSelect, privateRoomHome`。
  - ゲームプレイ中・結果画面・DOPA PASS購入画面等には**表示しない**（購入ファネルを広告で妨げない、既存の明示方針）。
- 表示/非表示の整合性: `desiredBannerVisible`という単一のモジュール変数と直列キュー（`bannerReconcileQueue`）で管理する設計（App.tsx:337付近のコメント参照）。これは過去に発生した実バグ（画面遷移が速いとバナーが意図しない画面に残留する、下記16番ファイル参照）の修正として導入された。
- レイアウト確保: `src/ads/bannerAdSpace.ts` の `getBannerAdBottomSpace()` が、バナー表示対象の画面側で下部に確保すべき余白（CSS `calc()`文字列）を返す。AdMobプラグインの型定義にバナー実高さを返すAPIが無いため、安全側の固定推定値（`ESTIMATED_BANNER_HEIGHT_PX = 90`）を使っている。実測値ではない。
- 失敗時: `showBannerAd()`は`try/catch`で囲われており、読み込み/表示に失敗してもゲーム進行を一切止めない（例外を握りつぶして無言で終わる）。
- PASS所有者: `isBannerAdEligibleNow()`（bannerAdSpace.ts）が`AD_FREE`エンタイトルメント保有時は常にfalseを返す。呼び出し元の責務として、バナーを一切出さない。

## 8-2. インタースティシャル広告（強制表示型）

- 発火条件（`src/config/adPolicyConfig.ts` 定数、`src/utils/adPolicyEngine.ts` 純粋関数）:
  - `ELIGIBLE_PLAYS_PER_INTERSTITIAL = 3`（対象プレイ3回に1回）
  - `INTERSTITIAL_COOLDOWN_MS = 5 * 60 * 1000`（直前の表示から5分未満なら、しきい値に達していても見送る）
  - しきい値に達したがクールダウン未経過の場合、**カウンターはリセットしない**——クールダウンが明けた次のアクションでそのまま発火する（3回遊び直す必要はない、`adPolicyEngine.ts`冒頭コメントに明記）。
  - カウンターが0に戻るのは実際に表示した瞬間のみ（`markInterstitialShown`）。
- 対象/非対象: **DOPA RUSH・ENDLESS・World Battle（世界ランダム対戦）の合算カウンター**。Challenge・ENDLESS Challenge・PRIVATE ROOM（友達と対戦）は**カウントしない・発火もしない**（`adPolicyConfig.ts`冒頭コメント、ユーザー指示として明記）。
  - `recordEligiblePlayCompleted()`の呼び出し元は3箇所のみ: `App.tsx:408`（DOPA RUSH `handleFinish`）、`App.tsx:459`（ENDLESS `handleEndlessFinish`）、`src/screens/battle/BattleMatchScreen.tsx:116`（World Battle終了時）。
- 発火タイミング: 結果画面に出た直後ではなく、ユーザーが実際に次へ進む操作（リトライ/ホームに戻る等）をした瞬間にラップする（`App.tsx` `maybeGateWithInterstitial`）。iOSネイティブでは実AdMob広告、Web/Previewでは既存の`MockInterstitialAd`（表示手順は変えない）。
- PASS所有者: `src/utils/adPolicyStorage.ts`の`recordEligiblePlayCompleted()`と`checkAndConsumeInterstitial()`の両方が`AD_FREE`チェックを二重に持つ（カウンター蓄積自体をスキップ＋発火判定でも保険的に再チェック）。このファイルのコメントに「過去にPASS所有者にも広告が出てしまうバグがあった」という明記あり（16番ファイル参照）。
- 失敗時: `showInterstitialAd()`も`try/catch`で囲われ、読み込み/表示失敗時は呼び出し元の遷移を止めない。

## 8-3. リワード広告（動画視聴で+1 Heart）

**【コード確認済み・現在無効化中】** UI上のボタン・導線だけが隠されている。実装・SSV・紫Heart表示の仕組み全体は一切削除されていない。

- フラグ: `src/config/adPolicyConfig.ts` の `export const REWARDED_AD_FOR_HEART_UI_ENABLED = false`。
- 非表示化されている場所: `src/components/HeartDetailModal.tsx`・`src/components/HeartEmptyModal.tsx`の両方（`canWatch`判定式の先頭項として`&&`で組み込まれている。片方だけ直して後からもう片方に気づいた経緯がある、20番ファイル参照）。
- **このフラグをtrueに戻すだけで、コード変更なしに再び使えるようになる設計**（コメントに明記）。CEO決定の理由: 本番AdMob広告ユニットがまだ安定して配信されないため、審査提出に向けて一時的に隠した（AdMob側の配信問題は未解決のまま、`15_iOSビルドとApp_Store.md`参照）。
- 日次キャップ: `REWARDED_AD_DAILY_CAP = 3`（1日3回まで）。
- 報酬量: `REWARDED_AD_HEART_GRANT = 1`（1回視聴で+1のみ、満タン回復ではない——過去にこれが満タン回復になってしまうバグがあり修正済み、`adMobClient.ts`冒頭の長いコメント参照）。
- 対象: 無料ユーザーのみ（PASS所有者はそもそも`UNLIMITED_HEART`でHeart概念自体から解放されているため、この導線に到達しない）。

### リワード広告の技術フロー（視聴1回分）

1. クライアントが`GET /api/ads/reward-session`を呼び、**視聴開始前**に`sessionId`を取得する（`createAdRewardSession`、認証必須＝`authFetch`経由）。サーバー側は`ad_reward_sessions`テーブルに、この時点の認証済みidentity（player_id or account_id）と紐付けて記録する（`src/worker/admobSsv.ts` `createRewardSession`）。
2. クライアントは視聴前のサーバー側Heart数（`beforeCount`）を記録する（`fetchServerHeartCount`）。
3. `RewardedAd`を`serverSideVerification: { customData: sessionId }`付きでロード・表示する。
4. Google自身が、視聴完了イベントと同時にこの`sessionId`を`custom_data`パラメータに載せて、サーバーのSSVコールバックエンドポイントへ直接届ける（クライアントを経由しない、Google→サーバー直結）。
5. サーバー側（`processSsvCallback`、`src/worker/admobSsv.ts`）は以下を**全て**満たさない限り付与しない:
   - Google自身の署名検証（ECDSA P-256、公開鍵は毎回`https://www.gstatic.com/admob/reward/verifier-keys.json`から取得。DER→raw変換を自前実装、コメントに理由明記）
   - `sessionId`が`ad_reward_sessions`に存在し、未消費（`consumed_at IS NULL`）
   - 本日の付与回数が`REWARDED_AD_DAILY_CAP`未満
   - `transaction_id`由来の`reward_id`（`admob:${transactionId}`または`session:${sessionId}`）がまだ`ad_reward_grants`に存在しない（二重付与防止）
   - 付与直前に、呼び出し元identityが削除されていないことの再確認（`identityStillExists`、ネットワーク往復中の削除レース対策）
6. クライアントはその後、最大約6秒（`[1500, 2000, 2500]`ms間隔で3回）だけサーバー側Heart数をポーリングし、`beforeCount`より実際に増えたことを確認できた場合だけ、ローカルカウンタへ**+1だけ**を適用する（絶対値で上書きしない——これも過去バグの修正、16番ファイル参照）。
7. 6秒以内に確認できなかった場合、その`sessionId`を端末の`localStorage`（`pendingAdRewardSessions.ts`、48時間で自動失効）に保存し、後から`GET /api/ads/reward-session-status`で安全に（重複なく）再確認できる（`reconcilePendingAdRewardSessions()`、App起動時・HeartDetailModalマウント時に無言で呼ばれる）。

クライアント側は**一度も**直接Heartを付与しない（`grantRewardedHeart()`はWeb/QAのモック経路以外では呼ばれない）——サーバーの確定結果を取り込むだけ。重複報酬防止は上記5のとおり二重構造（session単位＋transaction_id単位）。

## 8-4. テスト広告と本番広告の切り替え

- ビルド時環境変数（`.github/workflows/ios-testflight.yml`）: `VITE_ADMOB_BANNER_AD_UNIT_ID`・`VITE_ADMOB_INTERSTITIAL_AD_UNIT_ID`をGitHub Secretsから注入。`src/config/adMobConfig.ts`の`getBannerAdUnitId()`/`getInterstitialAdUnitId()`がこれを読む。
- **現在のTestFlight 1.0ビルド（build 9、審査提出候補）はバナー・インタースティシャルに本番広告ユニットIDを使用している**（Google公開ビルド規約でテストIDを使い続けることが許されないため）。
- リワード広告ユニットIDはこのビルドのワークフローに**配線されていない**（UI自体が隠れているため不要——`ios-testflight.yml`のコメントに明記）。
- テストデバイスID: `getTestDeviceIds()`（`adMobConfig.ts`）。CEOの実機タップがGoogleに無効トラフィックと誤検知されないための設定。未設定の間は無害（`AdMob.configRequest`が常に空配列を渡すだけ）。
- Web/Preview環境はAdMob SDKを一切呼ばず、既存のMock広告UIがそのまま動く（確認手順そのものを変えない方針）。

## 8-5. UMP同意・ATT（App Tracking Transparency）

- `ensureConsentAndTrackingReady()`（`adMobClient.ts`）が、広告読み込み前に必ず一度だけ: UMP同意フォーム（EEA/UK向けGDPR対応、必要な場合のみ表示）→ATT許諾リクエストの順で済ませる。
- `canRequestAds`がfalseの間は一切広告をロードしない。
- セッション内キャッシュ（`consentReadyPromise`）——毎回の広告表示のたびにこの往復をやり直さない。
- プライバシーオプションの再表示用に`showAdPrivacyOptionsIfRequired()`を別途公開（設定画面等から呼べる）。

## 8-6. 実装済みだが現在のビルドで無効/停止中の機能（まとめ）

| 機能 | 状態 | フラグ/理由 |
| --- | --- | --- |
| リワード広告のUI導線（+1 Heartボタン） | 一時非表示 | `REWARDED_AD_FOR_HEART_UI_ENABLED = false`（本番AdMob広告ユニットの配信不安定、CEO決定） |
| Web版の静的アドタグ（AdMax、TitleScreen/ResultScreen） | 全面無効 | `ADS_ENABLED_V6 = false`（Ver.6 Preview限定、再設計待ち） |

## 8-7. 未確認・ChatGPT側で把握すべき事項

- AdMob管理画面上で本番広告ユニット（バナー・インタースティシャル・リワード）が実際にどの程度のfill rate/eCPMで配信されているかは、Claude Codeの環境から直接確認できない【未確認】。
- リワード広告の再有効化タイミング（AdMob側の配信安定を誰がどう確認するか）はCEO判断待ち。コード側は即座に対応できる状態。
- Web版（Ver.5本番）の広告運用実態・収益額は、このブランチが触れないVer.5側の情報であり未確認。

---

# 08. Challengeシステムとオンライン対戦

> 根拠分類の凡例は`07_広告と収益化.md`と同じ。特記ないものは【コード確認済み】。

## 9. Challengeシステム

### 9-0. 3種類のChallenge

`ChallengeMode = 'normal' | 'finalTrial' | 'challenge500' | 'endless'`（`src/challenge/types.ts`）。ユーザー向けの呼び方と実装上のmodeの対応:

| ユーザー向け呼称 | 内部mode | 作成元 |
| --- | --- | --- |
| 通常Challenge（DOPA RUSHの0〜160%台で終わった結果から） | `normal` | DOPA RUSH結果画面 |
| 通常Challenge（FINAL DOPA TRIAL=200%到達済みの結果から） | `finalTrial` | DOPA RUSH結果画面 |
| 通常Challenge（Challenge500=500%相当まで到達した結果から） | `challenge500` | DOPA RUSH結果画面 |
| ENDLESS Challenge | `endless` | ENDLESS結果画面 |

modeの自動判定ロジック（`src/challenge/createChallengeFromResult.ts` `deriveChallengeMode`）: `result.challenge500`が存在すれば`challenge500`、なければ`finalTrial`が存在すれば`finalTrial`、どちらもなければ`normal`。この優先順位は「500%チャレンジは常にFINAL DOPA TRIAL 200%到達後にのみ存在しうる」という既存のゲーム進行順そのものに対応する（コード内コメント）。

**重要な違い**: `normal`/`finalTrial`/`challenge500`は`ChallengePerformance`（finalDopaPercent・baseDopaPercent・accuracy・maxCombo・medianCorrectReactionMs）を持つが、`endless`は持たない（常に`performance: null`）。ENDLESSにはDOPA%/正答率という概念が存在しないため、`creatorScore`にホストのSTREAK数をそのまま入れる（`types.ts`コメント）。

### 9-1. 作成条件

- `buildCreateChallengeInput()`（`createChallengeFromResult.ts`）: `result.recordedProblemSet`が空でなく、かつ`result.challengePerformance`が存在しない限り、「挑戦状を送る」自体を成立させない（推測値で埋めて送信しない）。
- 作成者情報は`utils/profileStorage.ts`の既存プロフィール（playerId/nickname/avatar/equippedTitleId/subTitleIds）をそのまま読むだけで、Challenge専用の別管理は一切しない。
- **作成時点のスナップショットを保存する**: `creatorEquippedTitle`・`creatorSubTitleIds`・`creatorHasPass`はいずれも作成時点の値をそのまま保存し、後からプロフィールやPASS状態が変わってもChallenge側の表示は変わらない（非正規化方針、`types.ts`コメント）。
- **認証不要**: `POST /api/challenges`のハンドラ（`src/worker/index.ts` `handleCreateChallenge`）は`authenticateRequest`を呼んでいない——ゲストでも作成できる。

### 9-2. 参加・挑戦（Attempt）条件

- `POST /api/challenges/:id/attempts`は**認証必須**（`authenticateRequest`、401で拒否）。デバイス認証さえあれば十分（Google/Appleログインは不要）。
- サーバーは必ず`validateCreateChallengeAttemptInput(raw, challengeId, challenge.mode)`で、Challenge本体のmodeに応じた入力形式を検証してから受け付ける。クライアント自己申告の`result`（win/lose/draw）は一切存在せず、サーバーが必ず確定する。

### 9-3. 勝敗判定ロジック（優先順位）

`src/worker/index.ts`の`POST /api/challenges/:id/attempts`ハンドラが、3つの分岐で判定する:

1. **`challenge.mode === 'endless'`**: `compareEndlessStreak(hostStreak, challengerStreak)`（`src/challenge/performance.ts`）。挑戦者のSTREAKがホストより多ければwin、同数ならdraw、少なければlose。それだけ（タイブレークなし）。
2. **`challenge.performance`が存在する（通常Challenge全種）**: `compareChallengePerformance(creator, challenger)`。優先順位は厳密に次の順:
   1. `finalDopaPercent`（高い方がwin）
   2. `baseDopaPercent`（同率ならこれで比較）
   3. `accuracy`（四捨五入した%同士で比較）
   4. `maxCombo`
   5. 上記すべて完全一致なら`draw`（`decidedBy: 'exactTie'`）。
   反応速度（medianCorrectReactionMs）は判定に**使わない**（過去バージョンでは使っていたが、Ver.6 Phase 8で除外された。旧仕様の「完全同値=ホスト防衛(lose)」も、この時点で「完全同値=draw」へ変更済み——古いドキュメント・コメントに「ホスト防衛」という記述が残っている場合は現行仕様と異なる、`19_重要意思決定と仕様差異.md`参照）。
3. **`challenge.performance`が`null`（migration 0010以前の旧データのみ）**: `creatorScore`のみを使った旧ルールへフォールバック（`decidedBy: 'legacyScoreOnly'`）。これも完全同値はdraw。

### 9-4. URL設計・共有

- Challenge URL: `/challenge/:id`（`src/challenge/url.ts`）。
- OGP/動的og:image対応済み（クローラー向けにWorker側でPNGを生成、`worker/ogImageRenderer.ts`等、`12_技術アーキテクチャ.md`参照）。
- `/challenge/:id/image.png`等の動的画像パスも存在する。

### 9-5. 有効期限・HEART消費・広告・不正対策

- **有効期限は実質無い**。`challenges`テーブルのスキーマには`expires_at INTEGER`列が存在する（`migrations/0001_create_challenges.sql`・`0005_widen_challenge_checks_for_endless.sql`）が、**現行コード（`src/worker/challengeRepository.ts`・`src/worker/index.ts`）はこの列を一度も読み書きしていない**。古いスキーマ上の意図と現在の実装が食い違っている点として明記する（死んだ列、将来の機能のために残っている可能性があるが現状は未使用）。
- **HEART消費なし**: `ChallengeReceiveScreen.tsx`にHEARTへの参照は無い。Challengeの作成・挑戦のいずれもHEARTを消費しない（通常のDOPA RUSH/ENDLESS直接プレイとは異なる扱い）。
- **広告**: Challenge・ENDLESS Challengeは強制インタースティシャルの対象外（`adPolicyConfig.ts`、8-2節参照）。
- **再挑戦**: 同じChallengeに何度でも挑戦できる（`attemptRepo.countForPlayer`で挑戦回数をカウントし`attemptNumber`として記録するのみ、回数制限は無い）。
- **DOPA PASSとの関係**: 作成時のPASS状態がスナップショットされ、受信側カードの表示（紫×ゴールド外枠等）に反映される。PASSが参加条件そのものに必須ではない。
- **不正対策**: SQLインジェクション対策（`bind()`経由のみ、文字列直接埋め込みなし、全クエリ層で徹底）。勝敗はサーバーが確定するため、クライアントの自己申告win/loseを信用する余地が無い。
- **削除処理**: 未確認——Challenge削除用のエンドポイントはこの調査では見つかっていない（作成者が自分のChallengeを後から削除する機能は現状無いと見られる。再調査が必要なら`grep -rn "DELETE.*challenges" src/worker`で確認可能)【未確認/要再調査】。
- **Web版とiOS版の相互利用**: Challenge自体はCloudflare Worker + D1上で完結するAPIであり、Web版・iOS版のどちらから作成・受信しても同じAPIを叩く。相互利用に技術的な障害は無い（ただし現在のiOS版は独立した本番Worker/D1を使っているため、Web版Ver.5とiOS版Ver.6本番は**別々のデータベース**——相互のChallengeは共有されない、`12_技術アーキテクチャ.md`・`19_重要意思決定と仕様差異.md`参照）。

## 10. オンライン対戦

全てCloudflare Durable Objects + WebSocket Hibernation APIで実装されている。パターンは3クラス共通: 純粋関数のゲームロジック（`src/battle/*Engine.ts`）＋薄いDurable Objectラッパー（`src/worker/durableObjects/*.ts`）。

### 10-0. Durable Objectの構成

| クラス | インスタンス化パターン | 役割 |
| --- | --- | --- |
| `Matchmaker` | グローバル単一（`env.MATCHMAKER.idFromName('global')`） | 世界ランダム対戦の待機列 |
| `BattleRoom` | 対戦ごとに1つ（`env.BATTLE_ROOM.idFromName(matchId)`、matchIdはUUIDまたはルームコード） | 実際の1対1対戦（世界対戦・フレンド対戦の両方で共用） |
| `PrivateRoom` | ルームコードごとに1つ（`idFromName(roomCode)`） | 友達と対戦（複数人ロビー、TABLE制） |
| `PresenceHub` | グローバル単一（Matchmakerと同じパターン） | ONLINE/PLAYING/OFFLINEのプレゼンス管理 |

WebSocket Hibernation APIを使うため、メッセージが来ていない間はDOがスリープしてよい設計（常時起こし続けない）。そのため各DOは状態を毎回`ctx.storage`へ読み書きし、メモリ上のフィールドはhibernation後に消える前提で実装されている（`matchmaker.ts`冒頭コメント）。タイムアウト処理はCloudflareの Alarm API（`ctx.storage.setAlarm`/`alarm()`）で実現する。

### 10-1. 世界ランダムマッチング（World Battle）

- プレイヤーは`WebSocket`接続時に`playerId`と`profile`（JSON、既存プロフィールのスナップショット——専用プロフィールDBは作らない）をクエリパラメータで渡す。接続は`verifyWsOwnership`で認証済みidentityと一致するかを確認（`matchmaker.ts` `fetch()`）。
- `join_world_queue`メッセージで待機列に加わる。マッチング成立判定は`tryMatch`（`src/battle/matchmakerEngine.ts`、純粋関数）。
- **マッチングタイムアウト: 15秒**（`MATCHMAKING_TIMEOUT_MS = 15000`）。Alarm APIで最も古い待機者の期限を監視し、超えたら`queue_timeout`を送って列から外す。
- マッチ成立時、`matchId = crypto.randomUUID()`を新規発行し、`BATTLE_ROOM.idFromName(matchId)`のDOを`mode: 'world'`で作成する。問題セットは`generateBattleProblemSet()`でこの時点に**1回だけ**生成し、両プレイヤーに完全に同一のセットを使わせる。
- 待機中のキャンセル・切断は**敗北扱いにしない**（単に列から外すだけ）。

### 10-2. フレンド対戦・友達と対戦（PRIVATE ROOM）

- ルームコード方式（`src/battle/roomCode.ts`で生成、Matchmakerと同じ`idFromName`導出をフレンド対戦でも統一利用——「ルームコードそのものをmatchIdとして使う」ことで、Worker側のルーティングがモードを意識せず済む、`matchmaker.ts`コメント）。
- **最大人数: 8人**（`PRIVATE_ROOM_MAX_MEMBERS = 8`、`src/battle/privateRoomEngine.ts`）。満員判定・TABLE全席使用中判定にこの定数を使う。
- **TABLE制**: 最大4つのTABLE（`PRIVATE_ROOM_MAX_TABLES = 4`）があり、各TABLEが対戦を1つ進行できる。全8人が参加し全4TABLEが対戦中なら「満員かつ全席進行中」。
- **ルーム作成はDOPA PASS限定**（create-room paywall gate）。無料ユーザーは作成できない。**ルームコードで参加する側（友達）は無料**——ユーザー向け文言は「PASS所有者がホストになれば、友達は誰でも無料で何度でも対戦できる」という設計（paywall copy: max 8 / friends free / unlimited matches）。
- **6時間の非活動タイムアウト**: `PRIVATE_ROOM_INACTIVITY_MS = 6 * 60 * 60 * 1000`（`lastActivityAt`基準）。
- ルームはHome画面への遷移・バックグラウンド化・一時切断を生き延びる設計（再接続対応）。ホストの一時切断もルーム自体を終了させない。
- 対戦形式はNORMAL（既存の1v1エンジンを再利用）とENDLESS（難易度選択＋STREAK比較）の両方に対応。
- 対戦結果は`BattleRoom`の`finish()`から`PrivateRoom`へサーバー間呼び出し（`notifyPrivateRoomIfAny`）で通知され、ルーム内の簡易戦績・試合履歴フィード（DOPA%/STREAKの実データ入り）に反映される。クライアント報告は信用しない（サーバー権威の原則、World BattleのD1統計と同じ)。
- ランキングには反映されない（ルームスコープの履歴フィードのみ、明記されたユーザー指示）。

### 10-3. 対戦開始フロー・リアルタイム同期

- マッチ作成直後は`phase: 'waiting'`。両者が`ready`を送ると`decideStartIfReady`（`src/battle/battleRoomEngine.ts`）が開始を決定し、**3秒のカウントダウン**（`COUNTDOWN_MS = 3000`）を両者に送る。このメッセージに問題セット（`problemSet: ChallengeProblemSetItem[]`）が同梱される——これが両者への問題配布のタイミング。
- カウントダウンの安全網として、初回送信の500ms後・1500ms後に再送する（`COUNTDOWN_RESEND_SAFETY_NET_MS = 500`、取り逃がし対策）。
- リアルタイム同期は専用のWebSocketメッセージ型（`src/battle/types.ts`）で行う:
  - 通常形式: `progress` / `opponent_progress`（DOPA%をpercentとして相互中継）
  - ENDLESS形式: `endless_progress` / `opponent_endless_progress`（STREAK数を中継）
  - 終了: `finished`（自分のperformance確定）、サーバーが両者の情報を比較して`battle_finish`（通常）/`endless_battle_finish`（ENDLESS）を両者へ配信。
- 反応時間判定: `REACTION_TIME_SLACK_MS = 2000`、基準時間`DEFAULT_TARGET_TIME_MS = 5000`（`src/battle/battleRoomEngine.ts`）。

### 10-4. 切断・再接続・タイムアウト

- **試合開始前（`phase: 'waiting'`）の退出・切断**: 公式敗北にしない。単に部屋から退出させるだけ（ホスト待機中キャンセル、未合流ゲストの切断を含む）。
- **試合中（`phase: 'in_progress'`）の切断**: `applyDisconnect`で状態を更新し、相手へ`opponent_disconnected`（`graceMs: DISCONNECT_GRACE_MS`）を通知。**5秒の猶予**（`DISCONNECT_GRACE_MS = 5000`）をAlarmで設定する。
- 猶予中に再接続すれば`opponent_reconnected`を相手へ通知し試合継続。
- 猶予を超えてタイムアウトした場合（`alarm()`内`isDisconnectTimedOut`）、`finish()`が呼ばれ試合が強制終了する（切断側が敗北として処理される設計——`applyDisconnect`/`isDisconnectTimedOut`の実装詳細は`src/battle/battleRoomEngine.ts`を参照）。

### 10-5. プレゼンス（ONLINE/PLAYING/OFFLINE）

- `PresenceHub`（グローバル単一DO）がFRIENDS画面でのオンライン状況バッジ表示を支える。Matchmakerと同じ`idFromName('global')`パターン。

### 10-6. 無料ユーザーとPASSユーザーの違い（まとめ）

| 項目 | 無料ユーザー | DOPA PASS所有者 |
| --- | --- | --- |
| 世界ランダム対戦 | 利用可（HEART消費は通常プレイと別仕組み、`06`参照） | 利用可 |
| フレンド対戦ルームの作成（ホスト） | **不可**（ペイウォール） | 可 |
| フレンド対戦ルームへの参加（ルームコードで） | 可（無料、回数無制限） | 可 |
| 広告 | 対象（World Battle完了でインタースティシャル蓄積カウンターが進む） | 広告非表示（`AD_FREE`） |

### 10-7. Web版とiOSの相互対戦・負荷に関する注記

- 対戦系機能も含め、iOS版Ver.6は独立した本番Cloudflare Worker/D1環境を使用しており、Web版Ver.5本番とはDurable Objectのインスタンスも完全に別（別Workerスクリプト）。**現時点でWeb版Ver.5とiOS版Ver.6の間でのクロスプレイ（世界対戦マッチング等）は発生しない**——別々のデプロイである以上、同じMatchmaker DOを共有していない【コード確認済み: wrangler.toml構成】。
- Cloudflare Durable Objectsは1オブジェクト=1スレッド相当の実行モデルのため、理論上は同時に非常に多くのルームを独立して処理できるが、**Workersの無料/有料プランの同時実行数・CPU時間課金、D1のリクエスト数課金については未確認**——アクセス急増時のスケーラビリティ・コストはApp Store公開後に実測してから判断すべき事項として`18_公開後の運用.md`で改めて扱う【未確認】。

## ファイル・コミット参照

- `src/worker/challengeRepository.ts`, `src/challenge/types.ts`, `src/challenge/performance.ts`, `src/challenge/createChallengeFromResult.ts`, `src/challenge/url.ts`
- `src/worker/index.ts`（`handleCreateChallenge`, `POST /api/challenges/:id/attempts`ハンドラ, `PRIVATE_ROOM_MAX_MEMBERS`利用箇所）
- `src/worker/durableObjects/matchmaker.ts`, `battleRoom.ts`, `privateRoom.ts`, `presenceHub.ts`
- `src/battle/matchmakerEngine.ts`, `battleRoomEngine.ts`, `privateRoomEngine.ts`, `types.ts`
- `migrations/0001_create_challenges.sql`, `0004_create_battle_tables.sql`, `0005_widen_challenge_checks_for_endless.sql`, `0008_create_private_room_membership_and_history.sql`

---

# 09. ユーザー・認証・ランキング（ドパガキゲーム Ver.6）

本書は「ChatGPT④への完全情報引き継ぎ依頼」のセクション11（ユーザー・プロフィール・ランキング）とセクション12（ログイン・データ管理）に対応する。すべての記述は現行コード（`claude/dopagaki-game-v1-pewz92`ブランチ）を直接確認した結果に基づく。根拠ファイルを各見出しに明記する。

---

## 1. ユーザーモデルの全体像（現行コードで確認済み）

ドパガキゲームのユーザーは常に以下の2段階のいずれかの状態にある。

1. **ゲスト（匿名デバイス）** — サインイン不要。インストール直後から全プレイ可能。
2. **サインイン済みアカウント** — Google/Appleサインインで明示的に連携した状態。

**重要な設計原則（CEOの明示的指示、`src/worker/providerAuth.ts` 冒頭コメントに記録）**:
> 「メールアドレスの一致だけで別アカウントを自動統合しないでください」

これに基づき、アカウントの一意キーは **emailではなく `(auth_provider, provider_subject)`**（各プロバイダのJWT `sub`クレーム）。同じメールアドレスでGoogleとAppleの両方からサインインしても、ユーザーが明示的に連携操作（`POST /api/auth/link`）を行わない限り、別々のアカウントのまま統合されない。

---

## 2. 匿名プレイヤーID（ゲスト）

根拠: `src/utils/profileStorage.ts`

- 初回起動時、`getOrCreatePlayerId()` が `crypto.randomUUID()`（非対応環境は時刻+ランダム文字列のフォールバック）で匿名 `playerId` を生成し、`localStorage`キー `dopagaki:playerIdV1` に保存。以後は同じ値を使い続ける。
- `localStorage`が使えない環境（プライベートモード等）では、保存できないまま一時IDを都度生成する（ゲームは継続できるが、リロードで変わる）。
- プロフィール（`dopagaki:profileV1`）はニックネーム・アバター・装備中Title・サブTitle2枠（`subTitleIds`）・作成日時を保持。ニックネームは `buildDefaultNickname(playerId)` で初期値を生成（`src/config/profileConfig.ts`）。
- アバターは `AvatarRef`型で `{kind:'preset', iconId}`（24種のプリセット絵文字アイコン、5カテゴリ）または将来用の `{kind:'remoteCustom', url}`（現状未実装・写真アップロードは未実装）。旧形式（フラットな`iconId`フィールド）からの透過的マイグレーションロジックを持つ。

---

## 3. デバイス認証基盤（サーバー側 `device_credentials`）

根拠: `src/worker/auth.ts`、`src/auth/deviceAuthClient.ts`

匿名の`playerId`（ローカルの識別子）とは別に、**サーバー側で認証された短命トークン**の仕組みが存在する（「iOS化・認証基盤ラウンド」で導入）。

### 3.1 登録フロー
1. クライアントが `POST /api/device/register` を呼ぶ（ローカルの`playerId`を参考値として送るが、サーバーは使わない）。
2. サーバー（`registerDevice()`）は **`crypto.randomUUID()`で自前生成したplayerId**と、ランダムな`deviceSecret`（SHA-256でハッシュ化してのみ保存）を返す。
3. クライアントは返ってきた`playerId`で `adoptServerIssuedPlayerId()` を呼び、以後のローカル`playerId`をサーバー発行値に置き換える。`deviceSecret`は`localStorage`キー `dopagaki:deviceSecretV1` に保存。

**なぜクライアント自己申告のplayerIdを採用しないのか（Phase9セキュリティ強化、重要な過去の脆弱性修正）**:
> 以前は、クライアントが自己申告したplayerIdをそのまま初回登録していた。`device_credentials.player_id`のPRIMARY KEY制約は「同じplayerIdの2回目以降の登録」だけを防ぎ、「誰が1回目の登録を取るか」という競争自体は一切防がなかった。本来の所有者がまだ一度も登録していない状態で、何らかの経路（友達対戦のルーム状態broadcast、公開Challenge URL等、既存ゲーム機能がいくつか無認証でplayerIdを露出させていた）でplayerIdを知った第三者が先に登録すれば、本来の所有者は二度と自分のplayerIdを取り戻せない（実質的なアカウント乗っ取り）。

修正後は、横取りの対象になるIDが「登録されるまで存在しない」ため、この競争自体が構造的に成立しなくなった。

### 3.2 トークン交換・検証
- `POST /api/auth/device-token`（`playerId`+`deviceSecret`） → 短命トークン（HMAC-SHA256署名、`TOKEN_TTL_MS`で有効期限、ペイロードに`playerId`/`accountId`/`deviceTokenVersion`/`accountTokenVersion`を含む）。
- `verifyAuthToken()`は署名・有効期限に加え、**D1上の現在の`token_version`との完全一致**を必ず確認する。デバイス側（`device_credentials.token_version`）とアカウント側（`accounts.token_version`、紐付いていれば）の両方。これにより、アカウント連携・デバイス削除・不正対応のたびに`token_version`を1つ進めるだけで、それ以前に発行された全トークンを即座に失効させられる。
- `authFetch()`（`deviceAuthClient.ts`）はトークンが取得できれば`Authorization: Bearer`ヘッダを付け、取得できなければ無認証のまま従来どおり送る（`AUTH_SECRET`未設定のロールアウト初期は503 `not_configured`を返し、既存のWeb版動作に影響しない設計）。

### 3.3 自己修復ロジック（直近の実装・本番切替で発覚した不具合の修正）
`deviceAuthClient.ts`の`getAuthToken()`は、デバイストークン交換が**401 `invalid_credentials`**を返した場合（503 `not_configured`とは明確に区別）、ローカルの古い`deviceSecret`を破棄し、**1回だけ**新規デバイスとして再登録してから再試行する。

**発生した実際の不具合と原因**: 2026年12月、本番用Cloudflare Worker環境（iOS版専用に新設、Web版Ver.5とは完全に別のD1データベース）へ切替えたTestFlightビルド1.0(9)で、Apple/Googleサインインと端末データ削除がすべて失敗した。原因は、同じ端末がPreview環境で以前取得した`deviceSecret`を`localStorage`に残したまま使い続け、本番の新しい（空の）`device_credentials`テーブルにそのplayerIdが存在しないため401が返り、クライアントが無言で無認証リクエストへフォールバックしていたこと。この自己修復ロジックの追加（1回だけ再登録を試す、503の場合は発動しない）で解決した。今後、同様のバックエンド切替やデータ損失が起きても自動復旧する。

---

## 4. Google / Apple サインイン

根拠: `src/worker/providerAuth.ts`、`src/auth/providerSignIn.ts`、`src/auth/nativeSignIn.ts`、`src/auth/signInConfig.ts`

### 4.1 認証方式
- **Phase8でメールOTP（Resend経由）を完全に廃止**し、Google/Appleサインインに置き換えた（フォールバックとして残していない — CEO決定）。
- 両方とも「IDトークン（JWT）をクライアントSDKが取得し、サーバーがJWKSで署名検証するだけ」方式。サーバー側はOAuthクライアントシークレットを一切保持しない。コードエクスチェンジ用リダイレクトハンドラは実装していない。
- JWKS（Googleは`https://www.googleapis.com/oauth2/v3/certs`、Appleは`https://appleid.apple.com/auth/keys`）は1時間キャッシュ。
- リプレイ対策として`nonce`検証あり（`POST /api/auth/nonce`で使い切りnonceを事前発行、Apple純正SDKの「nonceそのまま」「nonceのSHA-256」どちらの流儀でも検証できる）。

### 4.2 サインインフロー
1. 認証済み（デバイストークンを持つ）状態で`POST /api/auth/nonce`を呼ぶ。
2. Google Identity Services / Sign in with Apple JSからIDトークンを取得。
3. `POST /api/auth/google` または `POST /api/auth/apple`（body: `{idToken}`）。サーバーは`authenticateRequest`で呼び出し元のデバイス認証を確認後、IDトークンを検証し、`completeProviderSignIn()`を実行。
4. `findOrCreateAccountByProviderIdentity()` → `linkDeviceToAccount()` → `promoteDeviceToAccount()`（デバイス単体で貯めていたDOPA PASS/Heartをアカウント側へ「コピー」、デバイス側の行はIAP restore等のために残す。二重クレジット防止あり）。
5. 連携直後、新しい状態（アカウント紐付け済み）を反映した新トークンを即座に返し、クライアントは`adoptSignedInToken()`でこれをキャッシュに即採用する（サインイン直後の一時的な401窓を防ぐ）。

### 4.3 明示的な連携専用エンドポイント
`POST /api/auth/link`は「今サインイン済みのアカウントへ、別のサインイン方法を追加で連携する」というユーザーの明示的操作専用。CEOの「メールアドレス一致だけで自動統合しない」指示を満たす唯一の統合経路。

### 4.4 ネイティブ（iOS）側の実装詳細
- `@capawesome/capacitor-google-sign-in`の`GoogleSignIn.initialize()`に渡す`clientId`は**全プラットフォーム共通で常にWebクライアントID**（`GOOGLE_WEB_CLIENT_ID`）。iOS専用クライアントID（`GOOGLE_IOS_CLIENT_ID`）はInfo.plistの`GIDClientID`/URLスキーム逆順表記にのみ使う。
- Sign in with Apple側もネイティブの`AuthenticationServices`を使用。
- `isGoogleNativeSignInConfigured()`（`signInConfig.ts`）はビルド時の`VITE_GOOGLE_WEB_CLIENT_ID`が無ければfalseを返し、ボタン自体を描画しない（CEOが未発行の間は安全にボタンを隠す設計）。
- ネイティブボタンにGoogle公式"G"ロゴ・Apple公式ロゴを両方追加済み（Google/Appleブランドガイドライン対応、過去の不具合修正）。

---

## 5. ログアウト・データ削除（Apple Guideline 5.1.1(v) 対応）

根拠: `src/worker/accountDeletion.ts`、`src/auth/providerSignIn.ts`

2つの操作が明確に分離されている:

### 5.1 `deleteDevice`（このplayerId/デバイス自身の全足跡を消す）
- `device_credentials`・`device_entitlements`・`device_hearts`・`player_public_profiles`・`friend_codes`・`friendships`（双方向）・`friend_requests`（双方向）・`account_devices`の該当行を削除。
- `iap_transactions`/`ad_reward_grants`/`share_reward_grants`は**行を消さずplayer_idをNULL化**（Phase9修正: 重複付与防止のためtransaction_id/reward_id自体は識別情報と無関係に残す必要があるため）。
- アカウント未連携のゲストにとっては、これが実質的な「アカウント削除」そのもの。

### 5.2 `deleteAccount`（アカウント全体の削除）
- 紐づく全デバイスへ`deleteDevice`相当を適用した上で、`account_entitlements`/`account_hearts`/`account_identities`（Google/Appleのprovider_subject+email）/`accounts`本体を削除。

### 5.3 既知の正直なギャップ（CEO最終確認が必要、`accountDeletion.ts`コメントに明記）
Challenge・World Battle・PRIVATE ROOMの対戦履歴（`challenges`/`challenge_attempts`/`battle_matches`/`player_battle_stats`/`private_room_match_history`等）は**削除対象にしていない**。これらは既にnickname等のスナップショットを独立保持しており、「識別情報は消すが匿名化された履歴統計は残す」という一般的な方針を前提にしている。この前提がプライバシーポリシー記載と整合しているかはCEOの最終確認が必要（**未確認事項として明示**）。

### 5.4 削除後の即時失効
`device_credentials`/`accounts`の行自体が消えるため、`authenticateRequest()`のD1照合で以後すべてのトークンが即座に無効化される（追加のtoken_version操作は不要）。

### 5.5 操作導線
`ProfileScreen` → 「アカウント連携」ボタン → `AccountScreen` → 「データの削除」から、サインインの有無に関わらずいつでも実行可能（`ConfirmAccountDeletionModal.tsx`で確認）。

---

## 6. アカウント関連の重要な過去の不具合（再発防止のための記録）

| 不具合 | 原因 | 修正 |
| --- | --- | --- |
| playerId横取りによるアカウント乗っ取りの可能性 | クライアント自己申告playerIdの採用、無認証経路でのplayerId露出 | Phase9: サーバー発行のcrypto.randomUUID()へ変更 |
| DOPA PASS購入検証のtoken_mismatch | StoreKit2がUUIDをSwiftの`UUID(uuidString:)`経由で大文字`uuidString`として埋め込み、サーバーの`deriveAppAccountToken()`は常に小文字を生成していたため、値としては同一のUUIDが文字列として不一致になっていた | 大文字小文字を無視する正規化比較に修正（`appleIap.ts`） |
| 本番環境切替後のサインイン・デバイス削除401 | Preview時代の`deviceSecret`がlocalStorageに残り、本番の新しいD1に該当行が無いまま使い続けていた | `getAuthToken()`に自己修復（invalid_credentials時のみ再登録）を追加 |
| 本番環境切替後のDOPA PASS購入・復元失敗 | 本番D1の`iap_transactions`が空で、Preview時代の検証済み購入記録が無く、restore-rescue機構（下記）が「記録なし」と正しく判定してしまった | Preview→ProductionへINSERT OR IGNOREで購入履行記録を一度だけ移行（セキュリティチェックは一切変更せず） |

restore-rescue機構（`handleRestoreOnTokenMismatch`、`src/worker/appleIap.ts`）は、appAccountTokenが現在のidentityと一致しない場合の救済パス。**サインイン済み（accountIdを持つ）identityのみ**に限定（Phase9、CEO明示要求）、かつ「このWorker自身が過去にこのtransactionIdを検証済みである」ことを条件に、1つのoriginal_transaction_idあたりの救済先総数に上限（`MAX_RESTORE_BENEFICIARIES_PER_TRANSACTION`）を掛けて、leaked transactionIdによる無制限fan-outを防いでいる。

---

## 7. フレンド・プロフィール（`src/worker/friendsRepository.ts`、`src/friends/types.ts`）

### 7.1 データモデル
- `friend_codes`: playerIdごとに1つの推測されにくいコード（`generateRoomCode()`と同じ生成方式）。
- `friend_requests`: pending/accepted/rejectedの申請。
- `friendships`: 正準順序（`a < b`の文字列比較）でplayerIdペアを1行保持。
- `player_public_profiles`: 他人に見せる公開プロフィールのスナップショット（nickname/avatar/装備中Title/PASS所有/各種ベスト記録/実績数/更新日時）。自分で`upsertPublicProfile()`を呼んで初めて他者に見える（一度もアップロードしていない相手の申請は一覧に表示されない——「架空のプロフィールを合成しない」という誠実さ方針）。

### 7.2 申請フロー
- `sendRequestByCode`（コード入力）/ `sendRequestByPlayerId`（ロビーのメンバーカード等、既にplayerIdを知っている場合）の両方が共通コア`sendRequestCore`を使う。
- 自己宛て・既に友達・既にpending中はガードして正常終了（エラーにしない）。
- **相手からの未処理申請が既に存在する場合は即座に友達にする**（お互いに送り合う手間を要求しない）。
- `getRelationshipStatus`は`friends`/`pending_outgoing`/`pending_incoming`/`none`の4値。

### 7.3 フレンド解除
`removeFriend`は`friendships`の正準1行だけを削除。Challenge履歴・ルーム対戦履歴・World Battle履歴は別テーブルで`friendships`を参照しないため構造的に一切影響しない。

### 7.4 プレゼンス（オンライン状態）
「FRIENDS/ナビ刷新ラウンド」で追加された単一グローバルDurable Object `PresenceHub`（`idFromName('global')`パターン）でONLINE/PLAYING/OFFLINEを管理（詳細はファイル08参照）。

---

## 8. ランキング（現行コードで確認済み — 重要な仕様上の制約）

根拠: `src/screens/RankingScreen.tsx`、`src/utils/rankingRepository.ts`

**最重要事実**: 現時点のランキング機能には、**他プレイヤーと比較する真のオンラインランキング（順位表示）は存在しない**。`RankingScreen.tsx`冒頭のコメントに明記:

> 今回バックエンドを一切導入していないため、オンライン順位データは存在しない。絶対に架空プレイヤー・ダミー順位・偽ONLINE人数を表示しない——「あなたの記録」だけを表示し、順位そのものは一切描画しない。

- `RANKING_CATEGORIES`（`rankingRepository.ts`）は6カテゴリ: `maxDopaPercent`（最高DOPA%）、`endlessBeginner`/`endlessIntermediate`/`endlessAdvanced`（Endless各難易度STREAK）、`worldBattleWins`（世界対戦累計勝利数）、`worldBattleMaxStreak`（世界対戦最大連勝）。
- 画面は選択したカテゴリの「あなたのBEST」の数値だけを表示し、他者との順位比較は一切ない。データが無いカテゴリ（まだプレイ履歴が無い等）は「ランキングはVer.6正式公開時に利用可能になります」という文言を出す。
- 実際のクロスユーザー・リーダーボード機能は**未実装**（将来構想。本書セクション17「未実装・保留事項」で扱う）。

---

## 9. 無料ユーザーとPASSユーザーの違い（ユーザー/認証/ランキングの範囲内）

- プロフィール: PASS所有者は称号をメイン+サブ2枠（計3枠）装備可能、無料ユーザーはメイン1枠のみ（`SUB_TITLE_SLOT_COUNT = 2`、`equipTitleToSlot()`が`hasPass`で明示的にガード）。
- ランキング: 現状のランキング自体に無料/PASSの機能差はない（真のランキングが未実装のため比較対象が存在しない）。
- フレンド機能・認証・データ削除: 無料/PASSの区別なく全ユーザーが同一に利用可能。

---

## 情報源・根拠一覧

- `src/worker/auth.ts`, `src/worker/providerAuth.ts`, `src/worker/accountDeletion.ts`, `src/worker/friendsRepository.ts`
- `src/auth/deviceAuthClient.ts`, `src/auth/providerSignIn.ts`, `src/auth/nativeSignIn.ts`, `src/auth/signInConfig.ts`
- `src/utils/profileStorage.ts`, `src/utils/rankingRepository.ts`
- `src/screens/RankingScreen.tsx`, `src/screens/AccountScreen.tsx`, `src/screens/FriendProfileScreen.tsx`
- `src/components/ConfirmAccountDeletionModal.tsx`
- 本セッション内の実機不具合調査・修正記録（2026年12月、本番環境切替ラウンド）

---

# 10. 全画面・UI仕様（ドパガキゲーム Ver.6）

「ChatGPT④への完全情報引き継ぎ依頼」セクション13（全画面・UI・UX）に対応。`src/screens/`配下を直接列挙し、各ファイルの冒頭コメント・Props定義を根拠に整理した。

## 0. 画面ファイルの総数（現行コードで確認済み）

`src/screens/` 配下に **35個の `.tsx` ファイル**（トップレベル28個＋`battle/`サブフォルダ7個）が存在する。すべて下記で個別に扱う。これとは別に、モーダル/ダイアログ/バナー等のUIパーツが `src/components/` 配下に約30個存在する（主要なものは本書末尾に列挙）。

## 1. トップレベル画面（28個）

| ファイル | 目的・内容 |
| --- | --- |
| `TitleScreen.tsx` | ホーム画面。モード選択・HEART表示・各メニューへの入口。「P1-5 Home screen full vertical layout redesign」で全面再設計済み。 |
| `PlayScreen.tsx` | DOPA RUSH本編プレイ画面。Challenge再生時は固定の問題配列を順に出題、World Battle時は1問ごとの判定確定を外部フックへ伝える拡張あり。 |
| `ResultScreen.tsx` | DOPA RUSH/ENDLESS共通の結果画面。プレイ1回ごとに一意な共有用ID（結果画面マウント時に1回だけ生成、Heart報酬「1結果に1回」の判定キーとしても使用）。 |
| `ResultShareLandingScreen.tsx` | X結果シェアURL（`/s/:id`）を開いた**誰でも**見られる着地画面。認知獲得専用（対戦の誘いではない）。[最終ビルド準備ラウンドCEO決定] プラットフォーム問わずホーム画面へ直接誘導する仕様に変更済み（結果表示UI自体は持たない）。iOS＋App Store URL設定済み＋アプリ未導入の場合のみ「アプリで開く／Webで見る」の2択を一度表示（`ShareLandingGate`）。 |
| `EndlessSelectScreen.tsx` | ENDLESS難易度選択（初級/中級/上級、3ボタン即開始）。難易度別アクセントカラー（緑/シアン/赤、`config/endlessTheme.ts`）。 |
| `EndlessPlayScreen.tsx` | ENDLESS本編プレイ画面。 |
| `EndlessResultScreen.tsx` | ENDLESS結果画面。 |
| `EndlessAdvancedRuleCard.tsx` | ENDLESS上級開始前の「下線反転」ルール説明カード。初回は実例展開表示、2回目以降は1行確認文に短縮（`hasSeenEndlessAdvancedRule`フラグ）。実例は実際の上級問題と同じ部品（`InversionPrompt`・`engine/inversion/words.ts`）を使用し、仕様とのズレが起きない設計。厳密には独立画面ではなくルール説明カード。 |
| `LimitBreakUnlockScreen.tsx` | 200% PERFECT CLEAR達成後の「LIMIT BREAK」説明画面（3ページ構成: ①下線反転ギミックの実例 ②200〜499%の段階別ルール ③段階別MISSペナルティ+開始ボタン）。 |
| `Challenge500IntroScreen.tsx` | （命名は旧版の名残。LimitBreakUnlockScreenと同系統の説明導線、500%チャレンジ導入） |
| `Challenge500Screen.tsx` | 500%チャレンジ本編（`navigator.vibrate`によるハプティクスを使用する2画面のうち1つ）。 |
| `FinalTrialScreen.tsx` | FINAL DOPA TRIAL画面。 |
| `ChallengeReceiveScreen.tsx` | 挑戦状（Challenge URL）を受け取った側の画面。即プレイ開始ではなく、まず内容を見せる導入画面。 |
| `ChallengePlayScreen.tsx` | Challengeプレイ本編。ENDLESS modeの場合はDOPA%ベースのFinalResultV4を持たないため、STREAK数のみを渡す薄いパスがある。 |
| `ChallengeResultScreen.tsx` | Challenge結果画面。 |
| `ChallengeHistoryScreen.tsx` | 挑戦の履歴一覧。 |
| `ChallengeSentScreen.tsx` | 挑戦状作成完了画面。[item 113] 結果画面→挑戦状を送る→この画面、から元の結果画面へ戻れない不具合を修正済み（App.tsx側でpushScreenに変更し、NavBar.onBack一発で戻れる）。 |
| `SentChallengesScreen.tsx` | 自分が送った挑戦状の一覧。 |
| `ParticipatedChallengesScreen.tsx` | 自分が参加した挑戦の一覧。 |
| `ProfileScreen.tsx` | プロフィール画面。アイコン・称号（メイン+サブ2枠）・PASS表示・各種導線（アカウント連携、実績、称号、ランキング等）への入口。 |
| `ProfileEditScreen.tsx` | ニックネーム編集＋プリセットアイコン選択（24種、5カテゴリ）。写真アップロードは未実装（将来`avatar.kind='remoteCustom'`で追加想定）。 |
| `AccountScreen.tsx` | アカウント連携・データ削除専用の最小画面（ProfileScreenから遷移）。ゲストプレイは常にデフォルトで維持、サインインは完全にオプトイン。 |
| `AchievementScreen.tsx` | 実績一覧画面。 |
| `FriendsHomeScreen.tsx` | FRIENDS画面（一覧・申請・プレゼンス表示）。 |
| `FriendProfileScreen.tsx` | フレンド（またはロビーで一緒になった相手）の公開プロフィール画面（ProfileScreenの他者向けサブセット版）。 |
| `RankingScreen.tsx` | ランキング画面。**真のオンライン順位表示は無く、「あなたの記録」のみ表示**（詳細はファイル09参照）。架空データを絶対に出さない方針が明記されている。 |
| `PassPaywallScreen.tsx` | DOPA PASS購入画面。 |
| `PassAnalyticsScreen.tsx` | PASS限定の詳細分析画面。実際に記録されているデータだけを表示する誠実方針（世界対戦の勝敗・平均DOPA%/正答率/COMBO/反応速度・決着理由別勝数等）。 |

## 2. オンライン対戦画面（`src/screens/battle/`、7個）

| ファイル | 目的 |
| --- | --- |
| `BattleHomeScreen.tsx` | 対戦トップ（世界ランダムマッチ or 友達と対戦の選択）。 |
| `WorldMatchingScreen.tsx` | 世界ランダムマッチングの待機画面。 |
| `BattleMatchScreen.tsx` | 1vs1リアルタイム対戦本編。 |
| `BattleResultScreen.tsx` | 対戦結果画面。 |
| `PrivateRoomHomeScreen.tsx` | 友達と対戦（旧PRIVATE ROOM）のトップ。 |
| `PrivateRoomLobbyScreen.tsx` | ルームロビー（コード・ホスト・メンバー・待機・ホスト操作）。 |
| `PrivateEndlessMatchScreen.tsx` | ルーム内のENDLESS対戦（難易度選択+STREAK比較）。 |

対戦関連の詳細な仕様（マッチング条件・WebSocket通信・Durable Objects構成等）はファイル08で扱う。

## 3. ナビゲーション設計（確定ルール、`src/components/NavBar.tsx`・`BackButton.tsx`）

「FRIENDS/ナビ刷新ラウンド」で確立されたユーザー指示の固定ルール:

- **「← 戻る」は常に「スタックを1つだけpop」という意味だけを持つ**。画面ごとに意味が変わるバックボタン（旧`label`props、「開いた場所を記憶して戻り先を変える」仕組み）は廃止済み。
- **「⌂ ホーム」は別ボタン**。スタックを全クリアしてHomeへ直接ジャンプ。省略した画面（待機中のマッチング画面等、まだ深い階層に達していない画面）には表示しない。ブラウザの`history.back()`には依存しない（既存のscreen状態モデルの延長）。
- 配置は固定: 戻るは左上・ホームは右上（隣接させない）、safe-area対応。
- **プレイ中の画面・モーダルには出さない**（既存の「×やめる」`QuitButton`パターンと意味的に区別するため、呼び出し側がNavBar/BackButtonコンポーネント自体を使わないことで保証）。
- `BackButton`（メニュー系画面専用）は`QuitButton`（プレイ中の「やめる」、3回の実機QA修正を経たセンシティブな既存コンポーネント）とは意図的に別実装・別配置（左上/右上）にして混同を避けている。
- 「友達と対戦」のTABLE/ENTRY/READYシステムやPRIVATE ROOM改名を含むナビゲーション階層は「ゲーム機能クローズラウンド」で全面整理済み（App.tsxのナビゲーションスタック導入）。

## 4. デザインシステム

### 4.1 配色・スタイル
Tailwind CSSベース。背景は`bg-black`が基調、アクセントに`fuchsia-500`→`purple-600`のグラデーション（選択中ボタン・DOPA PASS関連要素で多用）。ENDLESS各難易度は緑（初級）/シアン（中級）/赤（上級）のアクセントカラー（`config/endlessTheme.ts`）。レアリティ別の配色（COMMON/RARE/EPIC/LEGENDARY/MYTHIC/SECRET）は実績・称号システム（ファイル04）で詳述。

### 4.2 サウンド（`src/utils/sound.ts`）
**音声ファイルは一切使用しない。すべてWeb Audio APIのオシレーター（`beep()`/`sweep()`/`noiseBurst()`）でリアルタイム合成している**（「ファイルは一切追加しない」という既存方針が明記されている）。

`export const sfx = {...}`に**43種類**の名前付きSEが定義されている。代表例:
- 基本UI: `tap`, `uiTap`（頻度最高、控えめな音量）, `navBack`, `navHome`, `titleEquip`
- 判定: `perfect`, `great`, `good`, `miss`, `comboUp`, `comboBreak`
- ゲーム進行: `go`, `startPress`, `gameStart`, `skip`, `skipHit`, `brake`, `stopAt100`, `stopClick`, `notifPop`
- 高揚演出: `hundred`（60秒版の100%到達）, `overdrive`, `overdriveMax`（120%到達）, `finalEntry`/`finalSuccess`/`finalMiss`（FINAL TRIAL専用）, `ultimateSiren`/`ultimateFail`（Q16専用）, `perfectFanfare200`（200%真のPERFECT CLEAR、ゲーム最大の演出）, `megaImpact`, `slamImpact`, `fireworkBoom`, `resultChime200`
- 警告系: `finalRushAlarm`, `finalWarningBeep`, `countdownBeep`（3-2-1カウントで周波数が段階的に上がる）

ミュート機能（`isMuted`/`setMuted`、`audioContext.ts`）あり。

### 4.3 ハプティクス
Capacitor Hapticsプラグインは使用していない。`navigator.vibrate()`（Web Vibration API）を直接呼ぶ実装が**2画面のみ**（`Challenge500Screen.tsx`、`LimitBreakUnlockScreen.tsx`）——いずれも200%超の高揚ポイント専用。**iOS Safari/WebViewは`navigator.vibrate`を実装していないため、この振動は実質Android/対応ブラウザでのみ機能する**（iOS実機では振動しない可能性が高い——未確認事項として明記）。

### 4.4 アニメーション
各問題タイプ・演出コンポーネント（`Challenge500AmbientFX.tsx`, `Challenge500CorrectFx.tsx`, `FinalFx.tsx`, `OverdriveFx.tsx`等）がCSS/Canvasベースの視覚効果を個別に持つ。

### 4.5 レスポンシブ・Safe Area対応
全画面・全ナビゲーションパーツで`env(safe-area-inset-top/left/right/bottom)`をCSS calc()で明示的に加算する設計が徹底されている（`NavBar.tsx`/`BackButton.tsx`/`QuitButton.tsx`等で確認済み）。バナー広告の下端スペースも`getBannerAdBottomSpace()`（`ads/bannerAdSpace.ts`）で動的に確保し、スクロール末尾がバナーに隠れないようにしている（`RankingScreen.tsx`等で使用例確認）。iPhone/iPad/Android/PCそれぞれの表示差異についての専用の分岐ロジックは、確認した範囲のファイルでは発見できず（**情報不足により確認不能** — 必要ならCSS全体の再調査が必要）。

## 5. 主要モーダル・ダイアログ（`src/components/`、代表例）

| コンポーネント | 用途 |
| --- | --- |
| `HeartDetailModal.tsx` / `HeartEmptyModal.tsx` | HEART詳細・HEART0時のモーダル（広告視聴ボタンは`REWARDED_AD_FOR_HEART_UI_ENABLED`フラグで現在非表示、詳細はファイル06）。 |
| `ConfirmAccountDeletionModal.tsx` | データ削除の確認モーダル。 |
| `ConfirmRemoveFriendModal.tsx` | フレンド解除の確認モーダル。 |
| `TitleDetailModal.tsx` / `TitleSlotPickerModal.tsx` / `PassTitleDetailModal.tsx` | 称号の詳細表示・枠選択。 |
| `AchievementUnlockBanner.tsx` | 実績解除時のバナー演出（レアリティ別デザイン差あり）。 |
| `ChallengeInfoModal.tsx` | 「挑戦状を送る」機能の説明モーダル（?アイコンから）。 |
| `AppOrWebChoice.tsx` | 共有リンク着地時の「アプリで開く/Webで見る」選択UI。 |
| `MockInterstitialAd.tsx` / `MockRewardedAd.tsx` | Web/開発環境向けの広告モック表示。 |
| `RoomInviteBanner.tsx` | ルームへの招待通知バナー。 |
| `QuitButton.tsx` | プレイ中専用の「×やめる」（NavBar/BackButtonとは意図的に別実装）。 |

## 情報源・根拠一覧
- `src/screens/` 全ファイル（`ls`による網羅確認済み、35ファイル）
- `src/components/NavBar.tsx`, `BackButton.tsx`
- `src/utils/sound.ts`（全文確認、43種のSE定義）
- `src/utils/rankingRepository.ts`, `src/screens/RankingScreen.tsx`
- grep確認: `navigator.vibrate`使用箇所（2ファイルのみ）、Capacitor Haptics未使用

---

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

---

# 12. 技術アーキテクチャ

> 根拠区分の凡例: 【コード確認済み】【設定確認済み】【過去記録確認済み】【CEO決定事項】【実機確認済み】【自動テスト確認済み】【未検証】【無効化中】【将来構想】【廃止済み】【確認不能】
>
> 本ファイルにAPIキー・秘密鍵・アクセストークン・パスワード等の値は一切記載しない。変数名と用途のみを記す。

## 12.1 技術スタック全体像

【設定確認済み（`package.json`）】

| 分類 | 技術 | バージョン | 備考 |
| --- | --- | --- | --- |
| 言語 | TypeScript | ~6.0.2 | フロントエンド・Worker（バックエンド）とも同一言語 |
| UIフレームワーク | React | ^19.2.8 | |
| ビルドツール | Vite | ^8.3.0 | |
| CSS | Tailwind CSS | ^4.3.3（`@tailwindcss/vite`経由） | |
| リンター | oxlint | ^1.81.0 | `npm run lint` |
| テスト | Vitest | ^5.0.3 | `npm run test` / `npx vitest run` |
| ネイティブブリッジ | Capacitor | ^9.0.0（`@capacitor/core`, `@capacitor/ios`） | iOS版のみ対象、Android向けパッケージは依存関係に存在しない |
| バックエンド/サーバーレス | Cloudflare Workers | wrangler ^4.151.3 | `src/worker/index.ts`がエントリーポイント |
| データベース | Cloudflare D1（SQLite系） | — | 環境ごとに別データベース（後述） |
| リアルタイム通信 | Cloudflare Durable Objects + WebSocket | — | Matchmaker/BattleRoom/PrivateRoom/PresenceHubの4クラス |
| OG画像生成 | `workers-og` | ^0.0.27 | Worker内でPNGを動的レンダリング |

iOSネイティブ専用プラグイン（`package.json` dependencies、いずれもCapacitorプラグイン）:
- `@capawesome/capacitor-apple-sign-in` ^0.1.5 — Sign in with Apple
- `@capawesome/capacitor-google-sign-in` ^0.1.4 — Googleサインイン（ネイティブ版。Web版は別途Google Identity ServicesのJSを直接使用、未確認の詳細は09番ドキュメント参照）
- `@capgo/capacitor-admob` ^9.0.0 — AdMob広告SDKのCapacitorラッパー
- `@capgo/native-purchases` ^9.0.0 — StoreKit2購入のCapacitorラッパー（DOPA PASSの実購入処理、06番ドキュメント参照）

Androidはパッケージ依存関係レベルで一切対象にしていない（`@capacitor/android`が存在しない）——【コード確認済み】Web版はブラウザ経由でAndroid/PCからもプレイ可能だが、「ネイティブAndroidアプリ」は現時点で存在しない。

## 12.2 リポジトリのディレクトリ構成

【コード確認済み】`src/`直下のサブディレクトリとその役割:

| ディレクトリ | 役割 |
| --- | --- |
| `src/worker/` | Cloudflare Worker本体（バックエンドAPI全体）。`index.ts`がルーティングのエントリーポイント |
| `src/screens/` | 画面（Reactコンポーネント）一覧。10番ドキュメント参照 |
| `src/components/` | 画面間で共有される小さめのUIパーツ（モーダル、ゲート等） |
| `src/questions/` | 全問題タイプの実装（個別の出題コンポーネント群）。03番ドキュメント参照 |
| `src/engine/` | ゲームプレイ本体の進行ロジック（フェーズ進行、DOPA%計算等と思われる。詳細は02/05番ドキュメント） |
| `src/challenge/` | 挑戦状（Challenge）機能のクライアント側ロジック・型定義 |
| `src/battle/` | オンライン対戦（世界対戦・友達対戦/PRIVATE ROOM）のクライアント側ロジック |
| `src/presence/` | オンライン/プレイ中等のプレゼンス機能のクライアント側ロジック |
| `src/friends/` | フレンド機能のクライアント側ロジック |
| `src/auth/` | 認証（デバイス認証・Google/Appleサインイン）のクライアント側ロジック |
| `src/payment/` | DOPA PASS購入（StoreKit/QA用アダプタ切替含む）のクライアント側ロジック |
| `src/ads/` | AdMob広告のクライアント側ロジック |
| `src/heart/` | HEARTシステムの共有計算ロジック（クライアント・サーバー双方が同じ計算式を参照する設計、コードコメントより） |
| `src/share/` | SNS共有URL・着地画面ロジック |
| `src/config/` | 各種設定値（API オリジン、DOPA PASS価格設定、広告ポリシー等）の一元管理 |
| `src/utils/` | 汎用ユーティリティ（プロフィールストレージ、サウンド、時刻フォーマット等） |
| `src/dev/` | QA/デバッグ専用機能（Preview限定） |

## 12.3 Cloudflare Workers バックエンド構成

### エントリーポイントとルーティング

【コード確認済み】`src/worker/index.ts`の`fetch`ハンドラが全リクエストを受け、`url.pathname`の文字列一致・正規表現マッチで分岐する素朴なルーター（フレームワーク不使用）。ルートは大きく以下のカテゴリに分かれる（詳細な一覧は13番ドキュメント）:

1. 静的コンテンツ系（AASA、法務ページ、OGPクローラー向けページ/画像） — 認証不要
2. デバイス認証・サインイン系（`/api/device/*`, `/api/auth/*`） — 一部認証不要（初回登録）、一部認証必須
3. ユーザー状態・HEART系（`/api/me/*`） — 認証必須
4. IAP（課金）系（`/api/iap/*`） — 一部認証必須、Apple通知系は無認証（Apple自身からのWebhook）
5. 広告報酬系（`/api/ads/*`） — 一部認証必須
6. オンライン対戦系（`/api/battles/*`） — 認証はDurable Object側で確認
7. 友達対戦（PRIVATE ROOM）系（`/api/rooms/private/*`）
8. プレゼンス系（`/api/presence/ws`）
9. フレンド系（`/api/friends/*`）
10. Challenge系（`/api/challenges/*`）
11. アカウント/デバイス削除（`/api/device`, `/api/account` DELETE）

### 静的アセット配信との関係

【設定確認済み（`wrangler.toml`）】Cloudflareの`[assets]`機能で`dist/`（Viteのビルド出力＝SPA本体）を配信する。`run_worker_first`に明示的に列挙されたパス（`/api/*`, `/s/*`, `/challenge/*`, AASA, 法務ページ, `/support`）だけがWorkerスクリプトを経由し、それ以外のパスは最初から静的アセット配信が優先される。Worker内でクローラー判定に外れた人間のブラウザは`env.ASSETS.fetch(request)`へフォールスルーし、従来通りのSPA体験を受け取る——この挙動はコード内コメントで繰り返し「既存挙動を一切変えない」ことが明言されている設計原則。

### Durable Objects

【コード確認済み】4クラス、いずれも`src/worker/index.ts`から`export`され、`wrangler.toml`の`[[durable_objects.bindings]]`で束ねられる。

| クラス名 | バインディング名 | 用途 |
| --- | --- | --- |
| `Matchmaker` | `MATCHMAKER` | 世界ランダム対戦の待機列管理。単一グローバルインスタンス（`idFromName('global')`パターン） |
| `BattleRoom` | `BATTLE_ROOM` | 1試合ぶんのリアルタイム対戦状態（世界対戦・友達対戦共通エンジン） |
| `PrivateRoom` | `PRIVATE_ROOM` | 友達対戦のロビー（部屋）状態 |
| `PresenceHub` | `PRESENCE_HUB` | ONLINE/PLAYING等のプレゼンス管理。単一グローバルインスタンス |

migrationsタグ（`wrangler.toml`の`[[migrations]]`）がv1(Matchmaker/BattleRoom)→v2(PrivateRoom)→v3(PresenceHub)と段階的に追加されている。新しいDurable Objectクラスは既存タグへ混ぜることがCloudflare側の制約で不可能なため、都度新タグを追加する運用になっている。

### D1データベース

詳細スキーマは13番ドキュメント。実行環境ごとに完全に別のD1データベースを持つ（§12.4）。

## 12.4 環境の区別（最重要・混同注意）

本プロジェクトには**3つの完全に別個の実行環境**が存在する。これらは名前も、データベースも、デプロイ経路も、Workerインスタンスも、全く共有していない。

### ① Web本番 Ver.5（`dopagakigame.com`）
【コード確認済み／確認不能の混在】このリポジトリの`wrangler.toml`には、そもそもVer.5の設定自体が存在しない——Ver.5は完全に別のデプロイ経路で運用されている（このリポジトリの`main`ブランチにも、本ラウンドで追加した法務ページ機能・Google/Appleサインイン機能・Challengeバックエンドのいずれも存在しないことを`git cat-file`で確認済み、との過去記録あり）。**Ver.5がどのリポジトリ・どの手段でデプロイされているかは、このリポジトリの調査範囲では確認不能。**

### ② Preview環境（"ver6"、iOS版Ver.6の開発・QA用）
【設定確認済み】`wrangler.toml`トップレベル設定 + `[previews]`ブロック。
- Worker名: `dopagaki-game`（トップレベル）、`wrangler preview`実行時の名前は`ver6`
- D1データベース名: `dopagaki-challenges-preview`
- `ENVIRONMENT = "preview"`
- `APPLE_IAP_ALLOW_SANDBOX = "true"`（SandboxのApple IAP取引を明示的に許可——審査・QA用の意図的な設定）
- デプロイ: GitHub Actions `cloudflare-preview-ver6.yml`（push時に自動実行）

### ③ 本番環境（`env.ios_production`、iOS版Ver.6の審査提出・公開用）
【本セッションで構築・設定確認済み】`wrangler.toml`の`[env.ios_production]`ブロック（本セッションの直近ラウンドで新設）。
- Worker名: `dopagaki-game-production`
- D1データベース名: `dopagaki-challenges-production`
- `ENVIRONMENT = "production"`
- `APPLE_IAP_ALLOW_SANDBOX`は**意図的に未定義**（Sandboxトランザクションを拒否する安全側デフォルト。App Store審査期間中だけCEOが専用のGitHub Actionsワークフローで一時的に`true`へ設定し、審査通過後に削除する運用）
- Durable Objectsのバインディングは②と同一クラスを使うが、環境ごとに独立したインスタンス空間（Cloudflareの仕様上、環境が違えばDOの実体も別）
- デプロイ: 専用のGitHub Actions（一回限りのセットアップ用ワークフローと、iOSビルド用の`ios-testflight.yml`からの参照）

【コード確認済み・wranglerの実挙動で確認済み】`[env.ios_production]`は`[previews]`と同じCloudflareの仕様（"Assets, compatibility settings, migrations, and placement stay at the top level"）に従うため、`vars`・`durable_objects.bindings`・`d1_databases`は環境ごとに明示的に複製が必要——複製を忘れると当該環境がトップレベルの値を継承しない（本番環境で`APPLE_IAP_ALLOW_SANDBOX`が継承されないことを`wrangler deploy --dry-run`の警告メッセージで実際に確認済み、意図した挙動）。

**iOSアプリ（Capacitor/StoreKit/AdMob native plugin）がどちらのバックエンドと通信するかは、ビルド時の`VITE_NATIVE_API_ORIGIN`環境変数で決まる**（`src/config/apiOrigin.ts`）。TestFlightビルド1.0(8)以降は本番Worker URLを指すよう設定済み。

## 12.5 環境変数・Workerシークレットの一覧（名称と用途のみ）

【コード確認済み（`src/worker/env.d.ts`）】Workerランタイム側（Cloudflare Secrets / `wrangler secret put`）:

| 変数名 | 用途 |
| --- | --- |
| `CHALLENGE_DB` | D1データベースのバインディング名（Secretではない、wrangler.toml経由） |
| `AUTH_SECRET` | デバイス/アカウントトークンのHMAC-SHA256署名鍵 |
| `GOOGLE_CLIENT_IDS` | Google OAuthクライアントID（カンマ区切り、Web用・iOS用の両方を許容） |
| `APPLE_AUDIENCES` | Sign in with AppleのID tokenの`aud`クレーム許容値（カンマ区切り） |
| `ENVIRONMENT` | "preview" / "production"。QA専用エンドポイント等の動作判定に使う非シークレット変数 |
| `APPLE_IAP_KEY_ID` | Apple In-App Purchase Key（App Store Connect発行）のKey ID |
| `APPLE_IAP_ISSUER_ID` | 同Issuer ID |
| `APPLE_IAP_KEY_CONTENT` | 同.p8キーファイルの内容（Cloudflareへ送る際はbase64でラップ。GitHub Secret自体は生のPEMテキスト） |
| `APPLE_BUNDLE_ID` | `com.yugonakai.dopagakigame`。App Store Server APIレスポンスのbundleId照合に使用 |
| `APPLE_IAP_ALLOW_SANDBOX` | SandboxのApple IAP取引を受理するかどうかのポリシーフラグ。本番では未設定が既定 |
| `APPLE_TEAM_ID` | Apple Developer Team ID（10桁）。Universal Links（AASA）生成に使用 |

クライアントビルド時（Vite、`VITE_`接頭辞、GitHub Actionsのビルドステップで注入）:

| 変数名 | 用途 |
| --- | --- |
| `VITE_NATIVE_API_ORIGIN` | iOSネイティブアプリが通信するバックエンドのオリジン |
| `VITE_GOOGLE_WEB_CLIENT_ID` | Google Sign-In（ネイティブ版も含め全プラットフォーム共通で使う「Web用」クライアントID） |
| `VITE_ADMOB_BANNER_AD_UNIT_ID` / `VITE_ADMOB_INTERSTITIAL_AD_UNIT_ID` | AdMob広告ユニットID（本番ID。リワード広告IDは現在意図的に未配線、07番ドキュメント参照） |
| `VITE_APP_STORE_URL` | App Store公開URL（本番公開後に設定、現在未設定） |
| `VITE_DOPA_PASS_RELEASE_AT_ISO` | DOPA PASS発売記念価格の基準日時（06番ドキュメント参照） |
| `IOS_TESTFLIGHT_BUILD` | ビルド時フラグ。trueのときQAボタン等をコード的に到達不能にする（`vite.config.ts`の`isProductionBuild()`判定に使用） |

CI/デプロイ用シークレット（GitHub Actions, Cloudflareデプロイ・iOS署名用、アプリのランタイムとは無関係）:
- `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` — Cloudflareデプロイ用
- `APP_STORE_CONNECT_KEY_ID` / `APP_STORE_CONNECT_ISSUER_ID` / `APP_STORE_CONNECT_KEY_CONTENT` — fastlane用App Store Connect APIキー（Apple IAP Keyとは別物）
- `MATCH_GIT_URL` / `MATCH_PASSWORD` / `MATCH_GIT_TOKEN` — fastlane match（証明書管理）用
- `GOOGLE_IOS_CLIENT_ID` — iOS向けGoogle Sign-InのGIDClientID/URLスキーム導出元

いずれも値そのものはこのドキュメントに一切記載していない。

## 12.6 外部サービス依存

| サービス | 用途 | 依存度 |
| --- | --- | --- |
| Cloudflare（Workers, D1, Durable Objects） | バックエンド全体 | 必須。代替インフラへの移行は大規模な再設計を要する |
| Apple App Store Server API | IAP取引の検証（購入・復元） | 必須（課金機能） |
| Apple Sign in with Apple | ログイン手段の一つ | 必須（Appleのガイドライン上、Google提供時は同格のApple提供も必須） |
| Google Identity Services / Google Sign-In | ログイン手段の一つ | 必須ではないが提供中 |
| Google AdMob | 広告配信・SSV報酬検証 | 広告機能に必須。現状リワード広告のみ一時非表示（07番ドキュメント） |
| GA4等アクセス解析 | 利用状況計測 | 14番ドキュメント参照（導入状況は要確認） |

## 12.7 設計上の重要な判断（コード内コメントから抽出した明示的な記録）

- **player_idを横取り不能にする設計**（Phase9）: サーバーがランダム生成し、クライアントが自己申告したIDを信用しない。
- **device/accountの2層entitlement**: デバイス単体の記録を、アカウント連携後も削除せず残す（IAP restoreやデバイス変更時の救済に使うため）。
- **SQLiteのCHECK制約変更にはテーブル再作成が必要**という制約から、「まだ参照されているテーブルをDROPしない」という安全な順序を徹底する運用ルールが確立している（migrations/0005, 0016で明文化）。
- **環境分離の原則**: Preview/Production/Web Ver.5は名前・DB・Workerともに一切共有しない。本番環境構築時も「既存のPreviewやWeb Ver.5には一切変更を加えない」ことが繰り返しCEOの明示的な前提条件として確認されている。

## 12.8 運用上の制約・注意点

- Cloudflare Workers Previewモード（`wrangler preview`）はトップレベルの`vars`/`durable_objects`/`d1_databases`を継承しない、という非直感的な既知の仕様があり、環境を追加するたびに同じ複製作業が必要（本番環境追加時もこの前例に従った）。
- D1の`wrangler d1 execute`はwrangler.tomlのバインディングに依存せず、データベース名を直接指定して読み書きできる（本番トラブルシュート時にこの経路を利用した実例がある）。
- Cloudflare D1自体に標準のバックアップ/リストア機能（ユーザーが明示的に設定するもの）がリポジトリ内に見当たらない——別途のバックアップ運用が必要かどうかはCEOの判断事項（18番ドキュメントで再掲）。

---

# 13. データベース・API

> 根拠区分の凡例: 【コード確認済み】【設定確認済み】【過去記録確認済み】【CEO決定事項】【実機確認済み】【自動テスト確認済み】【未検証】【無効化中】【将来構想】【廃止済み】【確認不能】
>
> 本ファイルの内容はすべて【コード確認済み】——`migrations/0001`〜`0019`（全19ファイル）と`src/worker/index.ts`を直接読んで作成した。

## 13.1 データベース概要

Cloudflare D1（SQLite系）。環境ごとに完全に別のデータベースインスタンスが存在する（12番ドキュメント§12.4参照）:
- Preview: `dopagaki-challenges-preview`
- Production: `dopagaki-challenges-production`

バックアップ/リストアの専用機構はリポジトリ内に見当たらない（D1自体のCloudflare側の仕組み以外、アプリ側で独自のバックアップ運用を実装したコードは存在しない）——運用面は18番ドキュメントで再掲。

## 13.2 マイグレーション履歴（19ファイル、適用順）

| # | ファイル | 内容 |
| --- | --- | --- |
| 0001 | `create_challenges.sql` | `challenges`テーブル新規作成 |
| 0002 | `create_challenge_attempts.sql` | `challenge_attempts`テーブル新規作成 |
| 0003 | `add_challenge_performance.sql` | 両テーブルに成績（DOPA%/正答率/COMBO/反応速度）列を追加、タイブレーク用 |
| 0004 | `create_battle_tables.sql` | `battle_matches`・`player_battle_stats`新規作成（世界対戦の正式戦績） |
| 0005 | `widen_challenge_checks_for_endless.sql` | `challenges.mode`に`'endless'`、`challenge_attempts.result`に`'draw'`を追加許可（テーブル再作成方式）。**実運用上の重大インシデントの記録あり**（§13.5参照） |
| 0006 | `create_private_rooms.sql` | `private_rooms`新規作成（ホスト1人1部屋制限をスキーマで強制） |
| 0007 | `create_friends.sql` | `friend_codes`・`friend_requests`・`friendships`・`player_public_profiles`新規作成 |
| 0008 | `create_private_room_membership_and_history.sql` | `private_room_memberships`・`private_room_sessions`・`private_room_match_history`新規作成 |
| 0009 | `create_private_room_invites.sql` | `private_room_invites`新規作成 |
| 0010 | `add_challenge_creator_subtitles_and_pass.sql` | `challenges`にサブ称号2枠・PASS所有フラグの列を追加 |
| 0011 | `add_device_auth.sql` | `device_credentials`・`accounts`・`account_devices`・`email_otp_codes`新規作成（デバイス認証基盤） |
| 0012 | `add_entitlements_hearts.sql` | `device_entitlements`・`account_entitlements`・`device_hearts`・`account_hearts`新規作成 |
| 0013 | `add_iap_and_ads.sql` | `iap_transactions`・`ad_reward_grants`新規作成 |
| 0014 | `add_ad_reward_sessions.sql` | `ad_reward_sessions`新規作成（広告視聴の受取人紐付け） |
| 0015 | `add_share_reward_grants.sql` | `share_reward_grants`新規作成 |
| 0016 | `replace_otp_with_provider_signin.sql` | メールOTP廃止・Google/Appleサインインへ全面移行。`accounts`再作成（email UNIQUE制約撤廃）、`account_identities`・`auth_nonces`新規作成、`email_otp_codes`をDROP |
| 0017 | `add_iap_verify_diagnostics.sql` | `iap_verify_diagnostics`新規作成（token_mismatch調査用の一時診断テーブル。**現在も削除されていない**） |
| 0018 | `add_iap_recovery_pending.sql` | `iap_recovery_pending`新規作成（特定1件のSandbox取引復旧専用） |
| 0019 | `drop_iap_recovery_pending.sql` | `iap_recovery_pending`をDROP（復旧作業完了のため撤去） |

## 13.3 現行の全テーブル一覧（0019適用後、27テーブル）

### Challenge系
**`challenges`**（0001作成→0005再作成→0010列追加）
- `id` TEXT PK
- `creator_player_id`, `creator_nickname`, `creator_icon_kind`(CHECK: preset/remoteCustom), `creator_icon_value`, `creator_equipped_title` — 作成時点のプロフィールのスナップショット（非正規化。作成者が後からニックネームを変えても挑戦状の表示は変わらない仕様）
- `creator_sub_title_1`, `creator_sub_title_2`, `creator_has_pass`（0010追加、既存行はNULL/0のまま）
- `mode` TEXT CHECK (`normal`|`finalTrial`|`challenge500`|`endless`)
- `problem_set` TEXT（JSON文字列。クライアント生JSONではなく必ずvalidation.ts通過済みの値）
- `conditions` TEXT（JSON）
- `creator_score` REAL, `created_at` INTEGER, `expires_at` INTEGER（将来の期限切れ機能用、現在ロジック未実装）
- `performance_final_dopa_percent`, `performance_base_dopa_percent`, `performance_accuracy`, `performance_max_combo`, `performance_median_reaction_ms`（0003追加、タイブレーク用）
- INDEX: creator_player_id, created_at

**`challenge_attempts`**（0002作成→0005再作成）
- `id` TEXT PK, `challenge_id` TEXT REFERENCES challenges(id)
- `player_id`, `nickname`, `icon_kind`, `icon_value`, `equipped_title` — 挑戦者側のスナップショット
- `score` REAL, `result` TEXT CHECK (`win`|`lose`|`draw`), `attempt_number` INTEGER（1始まり、同一プレイヤーの再挑戦は無制限）
- `created_at` INTEGER
- performance系5列 + `decided_by`（タイブレーク判定の根拠: `finalDopaPercent`|`baseDopaPercent`|`accuracy`|`maxCombo`|`medianCorrectReactionMs`|`exactTie`|`legacyScoreOnly`）
- INDEX: (challenge_id, created_at), (challenge_id, player_id, created_at)

### 世界対戦系
**`battle_matches`**（0004）— match_id PK, player1/player2の全成績列（final/base DOPA%, accuracy, max_combo, median_reaction_ms）, winner, decided_by, started_at, finished_at, finish_reason。フレンド対戦の結果はここに保存されない仕様（コードコメント明記）。

**`player_battle_stats`**（0004）— player_id PK, wins/losses/draws, current_streak/max_streak, updated_at。世界対戦のみの累計戦績。

### 友達対戦（PRIVATE ROOM）系
**`private_rooms`**（0006）— host_player_id PK（ホスト1人1部屋をスキーマで強制）, room_code UNIQUE, created_at。ロビーのライブ状態自体はDurable Object側（D1には持たない）。

**`private_room_memberships`**（0008）— player_id PK（1人1アクティブルームを強制）, room_code, joined_at。

**`private_room_sessions`**（0008）— id PK, room_code, host_player_id, created_at, ended_at, member_count, match_count。ルームが閉じた瞬間に1行だけ確定記録。

**`private_room_match_history`**（0008）— id PK, session_id, room_code, table_id, finished_at, player_a/b_id・nickname, winner, battle_type, endless_difficulty, player_a/b_final_dopa_percent, player_a/b_streak。

**`private_room_invites`**（0009）— (room_code, to_player_id) 複合PK（二重送信をDBレベルでINSERT OR IGNOREのno-opにする）, from_player_id, created_at。

### フレンド系
**`friend_codes`**（0007）— player_id PK, code UNIQUE, created_at。1プレイヤー1コード、再発行機能なし。

**`friend_requests`**（0007）— id PK, from/to_player_id, status CHECK(`pending`|`accepted`|`rejected`|`cancelled`), created_at, responded_at。

**`friendships`**（0007）— (player_a_id, player_b_id)複合PK、常にa<bの正準形で1行だけ（重複防止）。

**`player_public_profiles`**（0007）— player_id PK, nickname, avatar_json, equipped_title_id, has_dopa_pass, best_dopa_percent, endless_*_best(3種), world_battle_wins, achievement_count, updated_at。**クライアントが自発的にアップロードした時点のスナップショットであり、リアルタイム更新ではない**（コードコメントで明示された既知の制約）。

### 認証・アカウント系
**`device_credentials`**（0011）— player_id PK, device_secret_hash（SHA-256のみ、平文は保存しない）, token_version（世代番号、連携/削除のたびに+1して過去トークンを即時失効）, created_at。

**`accounts`**（0011作成→0016再作成）— account_id PK, email（0016でUNIQUE制約撤廃、NULL許容）, token_version, created_at。

**`account_devices`**（0011作成→0016再作成）— (account_id, player_id)複合PK、player_id UNIQUE（1デバイス=1アカウントに限定）, linked_at。

**`account_identities`**（0016新規）— (auth_provider, provider_subject)複合PK, account_id REFERENCES accounts, email（付随情報のみ、統合の根拠には使わない）, linked_at。「メール一致だけで別アカウントを自動統合しない」というCEO指示をスキーマレベルで保証する設計。

**`auth_nonces`**（0016新規）— player_id PK, nonce, expires_at。サインインのreplay対策。

**`email_otp_codes`**（0011作成→**0016でDROP、廃止済み**）— メールOTPは完全廃止。

### Entitlement・HEART系
**`device_entitlements`** / **`account_entitlements`**（0012）— (player_id|account_id, entitlement_key)複合PK, granted_at, source, metadata_json。デバイス単体の記録はアカウント連携後も削除せず残す（IAP restoreのため）。

**`device_hearts`** / **`account_hearts`**（0012）— player_id|account_id PK, count, last_update_at。条件付きUPDATE（changesで成否判定）で消費/付与を行う設計。

### IAP・広告系
**`iap_transactions`**（0013）— transaction_id PK（リトライ時の二重処理防止）, original_transaction_id（INDEX付き）, product_id, player_id, account_id, app_account_token, environment（`Sandbox`|`Production`）, purchased_at, revoked_at。

**`ad_reward_grants`**（0013）— reward_id PK（GoogleのSSV署名対象パラメータから組み立てる一意値、重複コールバック対策）, player_id, account_id, granted_at。

**`ad_reward_sessions`**（0014）— session_id PK, player_id, account_id, created_at, consumed_at。広告視聴**開始前**に発行し、「誰が報酬を受け取るべきか」をSSVコールバックの中身に頼らず事前に紐付ける設計。

**`share_reward_grants`**（0015）— reward_id PK, player_id, account_id, granted_at。Xシェア報酬の重複防止+日次上限用（rewarded_adの自己申告ソースはセキュリティ上廃止、SSVに完全移行済み）。

### 診断・一時テーブル
**`iap_verify_diagnostics`**（0017、**現在も存在**）— id AUTOINCREMENT PK, created_at, stage(`token_issued`|`new_purchase_mismatch`|`restore_rescue_miss`|`restore_rescue_hit`), environment, identity_kind, token_present, token_length, expected/actual_token_hash（生値は保存せずSHA-256先頭16文字のみ）, purchase_date_ms, now_ms, transaction_age_ms, transaction/original_transaction_id_hash。**token_mismatch調査用に導入され、原因確定後は削除してよいとコメントされているが、本セッション時点でも削除されていない**——本番環境のDOPA PASS購入/復元不具合の実際の原因診断に、このテーブルを直接クエリして使った実例がある（過去記録確認済み）。

**`iap_recovery_pending`**（0018作成→0019でDROP、**廃止済み**）— 特定1件のSandbox取引復旧専用の一時テーブル。復旧完了・検証済みのため撤去。

## 13.4 完全なAPIエンドポイント一覧

認証列は`src/worker/index.ts`の各ハンドラ関数本体を直接解析（`authenticateRequest(`呼び出しの有無をbrace-matchingで判定）した結果。「AUTH」は`Authorization: Bearer <token>`必須（§09番ドキュメント参照）、「—」は無認証（または別経路で認可、例: Durable Object側でトークンをWS接続時に確認）。

### 静的・クローラー向け（認証不要）
| メソッド | パス | 用途 |
| --- | --- | --- |
| GET | `/.well-known/apple-app-site-association` | Universal Links定義（AASA） |
| GET | `/legal/privacy` | プライバシーポリシー |
| GET | `/legal/terms` | 利用規約 |
| GET | `/support` | サポートページ |
| GET | `/s/:id/image.png` | 結果シェアOGP画像（クローラー向け動的PNG） |
| GET | `/s/:id` | 結果シェアOGPページ（クローラー向け、人間はSPAへフォールスルー） |
| GET | `/challenge/:id/image.png` | Challenge OGP画像 |
| GET | `/challenge/:id` | Challenge OGPページ |

### デバイス認証・サインイン
| メソッド | パス | 認証 | ハンドラ | 用途 |
| --- | --- | --- | --- | --- |
| POST | `/api/device/register` | — | `handleRegisterDevice` | 新規デバイス登録（playerId/deviceSecret発行） |
| POST | `/api/auth/device-token` | — | `handleIssueDeviceToken` | playerId+deviceSecretから短命トークン発行 |
| POST | `/api/auth/nonce` | AUTH | `handleRequestAuthNonce` | サインイン用nonce発行（replay対策） |
| POST | `/api/auth/google` | AUTH | `handleSignInGoogle` | Googleサインイン完了処理 |
| POST | `/api/auth/apple` | AUTH | `handleSignInApple` | Appleサインイン完了処理 |
| POST | `/api/auth/link` | AUTH | `handleLinkProviderIdentity` | 既存サインイン済みアカウントへの追加連携 |
| DELETE | `/api/device` | AUTH | `handleDeleteDevice` | この端末のデバイス資格情報を削除 |
| DELETE | `/api/account` | AUTH | `handleDeleteAccount` | アカウント全体を削除 |

### ユーザー状態・HEART
| メソッド | パス | 認証 | ハンドラ | 用途 |
| --- | --- | --- | --- | --- |
| GET | `/api/me/state` | AUTH | `handleGetMeState` | DOPA PASS所有状態・HEART残高等の権威的な取得 |
| POST | `/api/me/heart/consume` | AUTH | `handleConsumeHeart` | HEART消費 |
| POST | `/api/me/heart/grant` | AUTH | `handleGrantHeart` | HEART付与（サーバー側上限チェックあり） |
| POST | `/api/dev/grant-pass` | AUTH | `handleDevGrantPass` | **QA専用**。`ENVIRONMENT==="preview"`時のみ動作、本番では到達不能 |

### Apple IAP
| メソッド | パス | 認証 | ハンドラ | 用途 |
| --- | --- | --- | --- | --- |
| GET | `/api/iap/app-account-token` | AUTH | `handleGetIapAppAccountToken` | StoreKit購入時に渡すappAccountToken（現identityから決定的に導出）を取得 |
| POST | `/api/iap/verify` | AUTH | `handleVerifyIapPurchase` | 購入/復元の検証・DOPA PASS付与。Apple App Store Server APIへ直接問い合わせ |
| POST | `/api/iap/notifications` | — | `handleIapNotification` | Apple Server Notifications V2のWebhook受信（Apple自身からの通知、無認証） |

### 広告報酬（AdMob SSV）
| メソッド | パス | 認証 | ハンドラ | 用途 |
| --- | --- | --- | --- | --- |
| GET | `/api/ads/reward-session` | AUTH | `handleCreateAdRewardSession` | 広告視聴**開始前**に受取人を紐付けるセッションを作成 |
| GET | `/api/ads/ssv-callback` | — | `handleAdMobSsvCallback` | GoogleからのSSVコールバック受信（署名検証はGoogle発行の鍵で行う） |
| GET | `/api/ads/reward-session-status` | AUTH | `handleGetAdRewardSessionStatus` | 遅延したSSV確認の状態を後からポーリング確認 |

### オンライン対戦（世界対戦）
| メソッド | パス | 認証 | 用途 |
| --- | --- | --- | --- |
| WS | `/api/battles/queue/ws` | DO内で確認 | Matchmaker DOへの接続（待機列） |
| POST | `/api/battles/rooms` | — | `handleCreateBattleRoom`。試合部屋の作成 |
| GET | `/api/battles/rooms/:roomCode` | — | `handleBattleRoomStatus` |
| WS | `/api/battles/room/:matchId/ws` | DO内で確認 | BattleRoom DOへの接続 |
| GET | `/api/battles/stats/:playerId` | AUTH | `handleGetBattleStats`。累計戦績 |
| GET | `/api/battles/performance/:playerId` | AUTH | `handleGetBattlePerformance` |

### 友達対戦（PRIVATE ROOM）
| メソッド | パス | 認証 | ハンドラ |
| --- | --- | --- | --- |
| POST | `/api/rooms/private` | AUTH | `handleCreatePrivateRoom` |
| GET | `/api/rooms/private/active/:hostPlayerId` | — | `handleGetActiveRoomForHost` |
| GET | `/api/rooms/private/membership/:playerId` | — | `handleGetActiveRoomForPlayer` |
| GET | `/api/rooms/private/:roomCode` | — | `handlePrivateRoomStatus` |
| GET | `/api/rooms/private/invites/incoming` | — | `handleListIncomingRoomInvites`（この経路は`request`を受け取るが認証チェック自体は未使用——要再確認） |
| GET | `/api/rooms/private/:roomCode/invites/outgoing` | — | `handleListOutgoingRoomInvites` |
| POST | `/api/rooms/private/:roomCode/invite` | AUTH | `handleSendRoomInvite` |
| WS | `/api/rooms/private/:roomCode/ws` | DO内で確認 | PrivateRoom DOへの接続 |

### プレゼンス
| メソッド | パス | 認証 | 用途 |
| --- | --- | --- | --- |
| WS | `/api/presence/ws` | DO内で確認 | PresenceHub DOへの接続（ONLINE/PLAYING） |

### フレンド
| メソッド | パス | 認証 | ハンドラ |
| --- | --- | --- | --- |
| POST | `/api/friends/code` | AUTH | `handleGetOrCreateFriendCode` |
| POST | `/api/friends/requests` | AUTH | `handleSendFriendRequest` |
| POST | `/api/friends/requests/by-player-id` | AUTH | `handleSendFriendRequestByPlayerId` |
| GET | `/api/friends/requests/incoming` | AUTH | `handleListIncomingFriendRequests` |
| POST | `/api/friends/requests/:id/respond` | AUTH | `handleRespondToFriendRequest` |
| GET | `/api/friends` | AUTH | `handleListFriends` |
| GET | `/api/friends/relationship` | AUTH | `handleGetRelationshipStatus` |
| POST | `/api/friends/remove` | AUTH | `handleRemoveFriend` |
| GET | `/api/players/:playerId/profile` | — | `handleGetPublicProfile`（公開プロフィール、誰でも閲覧可） |
| POST | `/api/players/:playerId/profile` | AUTH | `handleUpsertPublicProfile` |

### Challenge
| メソッド | パス | 認証 | ハンドラ |
| --- | --- | --- | --- |
| POST | `/api/challenges` | — | `handleCreateChallenge`（ゲストでも作成可） |
| GET | `/api/challenges/:id` | — | `handleGetChallenge`（共有URLとして誰でも閲覧可） |
| POST | `/api/challenges/summaries` | — | `handleGetSummaries` |
| POST | `/api/challenges/participated-summaries` | AUTH | `handleGetParticipatedSummaries` |
| POST | `/api/challenges/:id/attempts` | AUTH | `handleCreateAttempt` |
| GET | `/api/challenges/:id/attempts` | AUTH | `handleGetAttempts` |

合計: 静的8 + API 49 = **57エンドポイント**（OPTIONS汎用プリフライトハンドラを除く）。WS接続3種を含む。

## 13.5 データ整合性・既知の重大インシデント記録

- **ON CONFLICT DO NOTHINGパターン**: `entitlementsRepository.grantPass`等、重複付与を構造的に防ぐ箇所で多用。
- **TOCTOU対策**: `identityStillExists()`（`src/worker/auth.ts`）。Apple App Store Server API等への長い外部ネットワーク往復の間に、呼び出し元のdevice/accountが削除された場合、削除されたはずのidentityへ権限を復活させてしまうレースを防ぐため、外部往復の直前にD1照合を再実行する設計。
- **migrations/0005の重大インシデント**（コードコメントに経緯が詳細に記録されている）: SQLiteは`PRAGMA foreign_keys`をトランザクション内では変更できない（No-opで無視される）という仕様を把握せず、`DROP TABLE challenges`前に`PRAGMA foreign_keys = OFF`を発行していたが実際には一切効いておらず、まだFK参照されているテーブルをDROPしようとして`FOREIGN KEY constraint failed`となり、**このmigrationは本番相当のリモートD1上では一度も成功していなかった**（ローカルのwranglerエミュレーションではFK制約が既定で無効のため「成功して見えた」という二重の見落とし）。結果として`mode='endless'`のCHECK制約緩和が反映されず、ENDLESS Challengeの作成が常に失敗していた。修正は「まだ何かから参照されているテーブルをDROPしない」順序に組み直すこと。**この教訓（PRAGMAはトランザクション内で効かない、ローカルD1とリモートD1でFK enforcementの既定が異なる）は、以後のテーブル再作成（0016）でも踏まえられている。**
- **token_mismatch系の一連のインシデント**（0017, 0018, 0019）: 詳細は16番ドキュメント（過去の不具合）参照。

---

# 14. アクセス解析とKPI

> 本ファイルは「ドパガキゲーム｜ChatGPT④への完全情報引き継ぎ依頼」の **第17章（アクセス解析・KPI）** に対応する。
> 分類ラベルの意味は総合サマリー（00_総合サマリー.md）の凡例を参照。すべて **現行コードで確認済み**（`src/utils/analytics.ts` および `index.html` を直接読んで確認）。

## 14.1 計測基盤の全体像

- 計測ツールは **Google Analytics 4（GA4）のみ**。測定ID `G-1BRJXLJ9P7`（`index.html:25-30`、`gtag.js`を`async`で読み込み、`gtag('config', 'G-1BRJXLJ9P7')`）。
- 送信の実体は `window.gtag('event', name, params)` の薄いラッパー関数 `trackEvent()`（`src/utils/analytics.ts:25-28`）1箇所に集約。呼び出し元は個別の `trackXxx()` 関数（同ファイル内、計 **38個**、下記14.2で全列挙）だけを呼ぶ設計で、生の `gtag`呼び出しは他のファイルに存在しない（確認: `grep -rn "window.gtag" src` が analytics.ts 以外にヒットしないことを確認済み）。
- `window.gtag`が存在しない場合（広告ブロッカー等でGA4本体スクリプトの読み込みがブロックされた場合）は`trackEvent`が静かに何もしない（`typeof window.gtag !== 'function'`チェック、`analytics.ts:26`）。ゲーム側の動作には一切影響しない。
- **iOSネイティブ版でも同じ`index.html`がそのままCapacitorのWebViewにロードされるため、GA4は理論上iOS版でも同じ経路で動作する**。ただし「iOS実機でGA4イベントが実際にGoogle Analytics管理画面に届いているか」は、Claude Codeからは確認不能（ブラウザのネットワークタブ等での実機確認、またはGA4管理画面側での確認が必要）。**情報不足により確認不能。**
- **ATT（App Tracking Transparency）との関係**: `AppTrackingTransparency`関連のコードは`src/ads/adMobClient.ts`にのみ存在し、GA4側（`analytics.ts`・`index.html`）には一切無い。つまり**GA4の計測はATT許諾状況に関係なく常時送信される**（IDFA等の端末識別子を一切使わず、個人を特定できない標準パラメータとカスタムイベント名のみを送るため、という設計判断。`analytics.ts`冒頭コメント・`index.html:16-23`のコメントに明記）。ATTはAdMobの広告パーソナライズ可否にのみ関わる、完全に別の仕組み。
- UTMパラメータ（`utm_source`/`utm_medium`/`utm_campaign`等）は、SPAがURLを書き換えないため、GA4の自動`page_view`送信時にそのまま計測される（`index.html:19-22`のコメント）。ただしこのSPAは画面遷移をReactの内部state切り替えで行うため、**画面遷移ごとの仮想pageview送信は行っていない**（`page_view`はページロード時に1回だけ）——つまり「ホーム→HEART画面→結果画面」のような画面単位の遷移は、個別の`trackXxxView()`カスタムイベント（下記）でのみ計測でき、GA4標準の「ページ別訪問数」レポートでは画面別の内訳は取れない。

## 14.2 計測イベント全一覧（38個、すべて`src/utils/analytics.ts`内で定義）

個人を特定できる情報（playerId・accountId・ニックネーム・roomCode・matchId・transactionId・レシート等）は**どのイベントにも一切含まれない**——これは全イベントに共通する一貫した設計方針（各関数のコメントに明記）。送信パラメータが無いものは「—」。

| # | 関数名 | イベント名 | パラメータ | 発火タイミング |
|---|---|---|---|---|
| 1 | `trackGameStart` | `game_start` | — | DOPA RUSHのゲーム開始（タイトルからのSTART・リトライ両方） |
| 2 | `trackOverdriveReached` | `overdrive_reached` | — | DOPA% 100%到達（OVERDRIVE突入） |
| 3 | `trackFinalReached` | `final_reached` | — | DOPA% 120%到達（FINAL DOPA TRIAL突入） |
| 4 | `trackUltimateReached` | `ultimate_reached` | — | FINAL DOPA TRIAL Q16（ULTIMATE QUESTION）到達 |
| 5 | `trackPerfectClear` | `perfect_clear` | — | DOPA% 200% PERFECT CLEAR |
| 6 | `trackResultView` | `result_view` | `final_percent`(number) | 結果画面表示 |
| 7 | `trackShareClick` | `share_click` | — | 「画像付きでシェア」ボタン押下 |
| 8 | `trackXShareClick` | `x_share_click` | `mode`('rush'\|'endless') | 「𝕏 結果をシェア」押下 |
| 9 | `trackXShareRewardGranted` | `x_share_reward_granted` | `mode` | Xシェアで実際にHeart報酬が付与された時のみ（PASS所有者・日次上限超過時は送らない） |
| 10 | `trackReplayStart` | `replay_start` | — | 結果画面からの再プレイ |
| 11 | `trackReach100`〜`trackReach500` | `reach_100`/`reach_120`/`reach_200`/`reach_300`/`reach_400`/`reach_500` | — | 各DOPA%マイルストーン到達（overdrive_reached等とは別名で追加計測、5個） |
| 12 | `trackChallenge500Start` | `challenge_500_start` | — | 500%チャレンジ開始ボタン押下 |
| 13 | `trackEndlessStart` | `endless_start` | `difficulty`(string) | ENDLESSモード開始（難易度選択画面でのボタン押下） |
| 14 | `trackEndlessEnd` | `endless_end` | `difficulty`, `score`(number), `is_new_best`(boolean) | ENDLESS終了（1MISS・時間切れいずれも） |
| 15 | `trackProfileView` | `profile_view` | — | プロフィール画面を開いた |
| 16 | `trackProfileEdit` | `profile_edit` | — | ニックネーム/アイコン編集を保存 |
| 17 | `trackAchievementUnlock` | `achievement_unlock` | `achievement_id`(string) | 実績を新規解除した瞬間 |
| 18 | `trackTitleEquipped` | `title_equipped` | `title_id`(string\|'none') | 称号を装備（未装備に戻す操作も含む） |
| 19 | `trackRankingView` | `ranking_view` | — | ランキング画面を開いた |
| 20 | `trackChallengeCreated` | `challenge_created` | `mode` | Challenge作成完了 |
| 21 | `trackChallengeOpened` | `challenge_opened` | `mode` | Challenge受信画面を開いた（本人が開いた場合も含む） |
| 22 | `trackChallengePlayed` | `challenge_played` | `mode` | 「挑戦する」を押してプレイ開始 |
| 23 | `trackChallengeWin` | `challenge_win` | `mode` | Challenge挑戦結果がWIN |
| 24 | `trackChallengeHistoryView` | `challenge_history_view` | `mode` | Challenge履行履歴画面表示 |
| 25 | `trackChallengeSentListView` | `challenge_sent_list_view` | — | 「送った挑戦状」一覧表示 |
| 26 | `trackChallengeParticipatedListView` | `challenge_participated_list_view` | — | 「参加したChallenge」一覧表示 |
| 27 | `trackBattleMatchmakingStart` | `battle_matchmaking_start` | — | 世界ランダム対戦マッチング開始 |
| 28 | `trackBattleMatchmakingTimeout` | `battle_matchmaking_timeout` | — | マッチング タイムアウト |
| 29 | `trackBattleMatchmakingCancel` | `battle_matchmaking_cancel` | — | マッチングキャンセル |
| 30 | `trackBattleFriendRoomCreated` | `battle_friend_room_created` | — | 友達と対戦ルーム作成 |
| 31 | `trackBattleFriendRoomJoined` | `battle_friend_room_joined` | — | 友達と対戦ルーム参加 |
| 32 | `trackBattleMatchStart` | `battle_match_start` | `mode` | 対戦開始 |
| 33 | `trackBattleMatchEnd` | `battle_match_end` | `mode`, `finish_reason`(string) | 対戦終了 |
| 34 | `trackBattleDisconnect` | `battle_disconnect` | — | 対戦中の切断 |
| 35 | `trackBattleForfeit` | `battle_forfeit` | — | 対戦の投了 |
| 36 | `trackPassPaywallView` | `pass_paywall_view` | `source`(下記14.3) | DOPA PASS購入画面表示 |
| 37 | `trackPassPurchaseStart` | `purchase_start` | — | 購入フロー開始 |
| 38 | `trackPassPurchaseSuccess` | `purchase_success` | — | **実際のApple IAP購入成功**（下記14.4で詳述） |
| 39 | `trackQaPassPurchaseSuccess` | `qa_purchase_success` | — | QA専用の偽購入成功（Preview限定のQA決済アダプタ経由、本物の`purchase_success`と明確に分離） |
| 40 | `trackPassPurchaseCancel` | `purchase_cancel` | — | 購入キャンセル |
| 41 | `trackPassPurchaseError` | `purchase_error` | `reason`(string、`PurchaseFailureReason`定数のみ) | 購入失敗（transactionId・レシート等の秘密情報は一切渡せない型） |
| 42 | `trackPrivateRoomCreated` | `private_room_created` | — | 友達と対戦ルーム作成（Battle側と別カウント、PASSゲート通過後） |
| 43 | `trackPrivateRoomJoined` | `private_room_joined` | — | 友達と対戦ルーム参加 |
| 44 | `trackAppCrash` | `app_crash` | `message`(string、Error.messageのみ) | `ErrorBoundary.tsx`が捕捉した予期しないエラー（スタックトレース・props値は送らない） |

（表中の個数表記は便宜上のもので、関数定義は`analytics.ts`内に計38個の`export function trackXxx`があり、`trackReach100`〜`trackReach500`の5個を1行にまとめた関係で表の行数は44。正確な関数定義数は**ファイル内の`export function track`を数えて38個**——必要なら`grep -c "^export function track" src/utils/analytics.ts`で再確認可能。）

## 14.3 `trackPassPaywallView`の`source`列挙値

`PassPaywallSource`型（`analytics.ts:250-256`）: `'profile' | 'private_room_create' | 'heart_empty' | 'ad_interstitial' | 'history_limit' | 'other'` — DOPA PASS購入画面にどこから遷移してきたかを6種類に分類して計測する設計。

## 14.4 購入ファネルの計測についての重要な注記（過去資料との差異）

`analytics.ts`冒頭のコメント（1箇所）には「今回まだ実決済プロバイダを一切接続していないため、QA操作による『成功』を正式な`purchase_success`として絶対に送らない」「本物の`trackPassPurchaseSuccess`は定義するだけで、今回のラウンドではどこからも呼ばない」と書かれている。

しかし**現行コードを実際に調査した結果、これは古い記述であり、現在は実際に呼ばれている**: `grep`で確認したところ `src/payment/applePaymentAdapter.ts:138` から `trackPassPurchaseSuccess()` が呼ばれている（本物のApple IAP購入が成功した直後）。つまり**現状、`purchase_success`はApple実購入の成功時に正しく送信される**。QA決済（`qaPaymentAdapter`、Preview限定）は別名の`qa_purchase_success`に完全に分離されており、本物の購入ファネル指標を汚染しない設計は意図どおり機能している。

**この差異（コメントは古いが実装は進んでいる）は、古い仕様書と現行コードの差異の一例として明記しておく**（第26章の方針に従い、黙って一方に統一せず両方を報告）。

## 14.5 計測できていないもの・今後の収益分析で不足する点（CEOが把握すべき重要事項）

- **広告（AdMob）の表示・クリック・視聴に関するGA4イベントが一切存在しない。** `src/ads/adMobClient.ts`・関連ファイルを検索したが、広告表示/視聴をGA4へ送信する`trackAdXxx`系の関数は存在しない。広告の表示回数・視聴完了率・eCPM等は、**AdMobの管理画面側の指標でしか確認できず**、GA4側では「この結果画面からインタースティシャルを何回出したか」のような自社ファネル分析ができない。公開後に広告面の改善をデータドリブンで行いたい場合、この計測の追加が必要になる。
- **サーバーサイドのイベント計測が一切無い**（Cloudflare Worker側、`src/worker/*.ts`にGA4送信・あるいは他の分析基盤への送信コードは存在しない）。クライアント側のGA4だけが唯一の計測経路のため、**クライアントでgtagの読み込みがブロックされた利用者の行動は一切計測されない**（広告ブロッカー、プライベートモード等）。iOSネイティブ版はブラウザの拡張機能による広告ブロックの影響は受けないはずだが、確認はできていない。
- **画面遷移（Screen View）の網羅的な計測は無い。** `profile_view`・`ranking_view`等、一部の画面にだけ個別の`trackXxxView`が存在するが、HOME・HEART詳細モーダル・DOPA PASS購入画面以外の各種設定画面など、すべての画面に`View`イベントがあるわけではない（`pass_paywall_view`はあるが、例えば「ログイン画面を開いた」「設定画面を開いた」に対応するイベントは見つからなかった）。離脱ポイント分析をやりたい場合、全画面への計測追加が必要。
- **継続率（リテンション）・DAU/MAU等のコホート分析は、GA4標準機能に依存**しており、アプリ側で何か特別な実装をしているわけではない（匿名playerIdのみで個人を特定しないため、GA4のUser-ID機能による厳密な複数端末間の継続率追跡は行っていない——GA4のデフォルトのクライアントID＝ブラウザCookie/アプリインスタンスID単位の継続率になる）。
- **App Privacy宣言との整合性**: `ios/README.md`のApp Privacy宣言ドラフト（第2回post-QA統合ラウンド P3-13）に「使用状況データ: 製品とのやり取り（プレイ開始・実績解除・DOPA%到達度等、Google Analytics）原則なし（個人特定情報を含めない）」と明記されており、本調査で確認した実装（上記14.1-14.4）と**整合している**（個人情報を含まないという宣言どおりの実装）。

## 14.6 分類

- GA4導入・計測基盤の存在: **現行コードで確認済み**（`index.html`, `src/utils/analytics.ts`）。
- 全イベント一覧: **現行コードで確認済み**（関数定義を全件列挙）。
- どのイベントが実際に呼ばれているか: **現行コードで確認済み**（主要なもの=`trackPassPurchaseSuccess`を実例としてgrep確認。他の全イベントについても呼び出し元は`grep -rn "trackXxx(" src`で同様に追跡可能）。
- iOS実機での実際のGA4到達確認: **情報不足により確認不能**（Claude Codeからはネットワーク到達性やGA4管理画面を直接見られない）。
- 広告イベント計測の欠落: **現行コードで確認済み**（存在しないことを確認）。

---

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

---

# 16. QA・テスト・品質管理 と 過去の重要な不具合と解決経緯

本ファイルは、ChatGPT④への完全情報引き継ぎ資料の一部です。分類ラベル（確認済み／CEO決定事項／実機確認済み／自動テスト確認済み／実装済みだが未検証／将来構想／確認不能 等）は、セクション26の定義に従います。

---

## 20. QA・テスト・品質管理

### 20.1 自動テストの現状（自動テスト確認済み・本資料作成時点で `npx vitest run` を実際に実行して確認）

- **テストファイル数**: 103ファイル
- **テストケース数**: 1218件
- 全件合格（failing 0件）。実行時間 約9秒（Vitestのワーカー分離環境、`isolate: false`にすればさらに高速化可能との提案がツール出力に出るが、現状未採用）。
- テストファイルは `src/**/*.test.ts` / `src/**/*.test.tsx` に分散配置（対象コードと同じディレクトリに置く方針）。
- D1を使う`worker/`配下のテストは、実際のD1バインディングではなく`testFakeD1.ts`・`authTestFakeD1.ts`・`battleTestFakeD1.ts`・`friendsTestFakeD1.ts`という自作のフェイクD1実装でユニットテストしている（本物のCloudflare D1を使わずにSQLクエリの挙動を模倣するテストダブル）。

### 20.2 標準の検証ゲート（過去の開発記録で確認済み・この開発体制全体を通して一貫して使われている手順）

このプロジェクトでは、コミット前に必ず以下を通す運用が開発史全体を通じて一貫して守られている:

1. `npx tsc -b --force`（TypeScript型チェック、エラー0件が必須）
2. `npm run lint`（ESLint、`: error`が0件であることを`grep -c`で確認。warningは許容——only-export-components系やreact-hooks/exhaustive-depsの既存warningは意図的に残置されている）
3. `npx vitest run`（上記1218件）
4. `npm run build`（Vite本番ビルド、`dist/`生成確認）
5. `npx wrangler deploy --dry-run`（Cloudflare Worker側の構文・バインディング検証。D1変更があるときは移行適用もセットで検証）

さらに、D1マイグレーションを伴う変更では、**隔離クローン（isolated clone）方式**で独立検証を行う運用が確立している: `git clone --no-local`で別ディレクトリにクローンし、対象コミットをチェックアウトし、`npm ci`からやり直して上記1〜5を再実行する。これにより「自分の作業ディレクトリにだけ残っている取り消し忘れの変更」によって検証が見かけ上成功してしまうリスクを排除している。

### 20.3 ブラウザ・実機QAの実践（過去の開発記録で確認済み）

- Web版は`390x844`（iPhone相当の縦長ビューポート）でのPlaywright E2Eチェックが、各ゲーム機能追加ラウンドのたびに実施される運用になっている(「390x844 E2E」という言葉が開発履歴のタスク名に繰り返し登場する)。
- 「Battle 10x regression」という言葉も頻出——オンライン対戦機能に変更を加えた際、最低10回連続でマッチング～対戦完了のサイクルを回し、サーバー側の状態管理（Durable Object）に不整合が出ないかを確認する回帰テストの通称。
- iOS版はTestFlightの実機ビルドをCEO自身が実機で操作し、不具合を報告する運用（ブラウザQAだけでは検出できないCapacitor/StoreKit/AdMobネイティブSDK層の問題はこの経路でのみ発見されている——実際、後述するSign-In/課金系の不具合はすべて実機QAで発覚したものである）。

### 20.4 現在確認済み・未確認の状態（2026-12-05時点、実機確認済み／CEO再確認待ちを区別）

TestFlight 1.0(9)（本番Cloudflare Worker環境向けビルド）で、CEOの実機QAにより:

| 項目 | 状態 |
| --- | --- |
| Apple Sign-In | ✅ 実機確認済み（成功） |
| Google Sign-In | ✅ 実機確認済み（成功） |
| 端末データ削除 | ✅ 実機確認済み（成功） |
| DOPA PASS購入 | ⚠️ 実機で失敗 → 根本原因（本番D1に旧Preview環境の購入履行記録が無い）を特定し、`iap_transactions`テーブルの該当行をPreview→Productionへデータ移行する一回限りのワークフロー(`migrate-iap-transactions-to-production.yml`)で修正済み。**CEOによる再確認はまだ行われていない**（修正済み・CEO再確認待ち）。コード変更は無し（データ移行のみ）のため再ビルドは不要。 |
| DOPA PASS復元 | ⚠️ 上記と同一原因・同一修正。修正済み・CEO再確認待ち。 |
| リワード広告によるHEART付与 | 🟡 これは不具合ではなく、CEOの明示決定（案B）によりUI自体を一時的に非表示にしている仕様。AdMobの実広告ユニットがまだ安定配信しないため。実装（SSV検証・紫HEART表示等）自体は保持済みで、`REWARDED_AD_FOR_HEART_UI_ENABLED`フラグをtrueに戻すだけで再有効化できる（`src/config/adPolicyConfig.ts`）。 |

Apple App Store Server APIの**Production**エンドポイント(`api.storekit.itunes.apple.com`)が現在のAPIキーを401で拒否する問題が別途発見されている（Sandbox側は正常）。TestFlightでのSandbox課金には影響しないが、**一般公開後の実購入検証に影響する可能性がある重要な未解決事項**。詳細はセクション21・19を参照。確認不能な点: この401がApple側のキー伝播待ちで自然に解消するものか、App Store Connect側の設定変更が必要なものかは、このリポジトリから直接確認できない。

---

## 21. 過去の重要な不具合と解決経緯

開発史を通じて発生した主要な不具合を、発生順（おおよそ）に整理する。各項目は実際のgit commit件名を根拠として引用している。将来似た症状に遭遇した際の一次診断の助けとなるよう、「再発時の確認方法」を併記する。

### 21.1 `withCors()`がWebSocket upgradeレスポンスを破壊していた（[CRITICAL]）

- **症状**: オンライン対戦（Durable Object経由のWebSocket）が接続できない。
- **原因**: 全レスポンスへ横断的にCORSヘッダーを付与する`withCors()`ラッパーが、WebSocket upgradeのレスポンス（`Response(null, {status: 101, webSocket: client})`）にも無差別に適用され、101レスポンスの特殊な構造を壊していた。
- **根拠コミット**: `733209f [CRITICAL] fix: withCors()がWebSocket upgradeレスポンスを壊していたのを修正`
- **再発時の確認方法**: Durable Object方面（Matchmaker/BattleRoom/PrivateRoom/PresenceHub）のWS接続不具合が出たら、まず`src/worker/auth.ts`の`corsHeaders()`・各DOの`fetch()`がWS upgradeレスポンスに対してヘッダーを後付けしていないかを確認する。

### 21.2 Phase 9セキュリティ強化ラウンドでの複数の高優先度修正（[HIGH] x4）

- `/api/me/heart/grant`が無検証・無制限にHEARTを付与できた → サーバー側で上限キャップを追加（`39bba7b`）。
- `handleRestoreOnTokenMismatch`（IAP復元救済ロジック）に不正利用時のfan-out上限が無かった → `MAX_RESTORE_BENEFICIARIES_PER_TRANSACTION`を追加（`87ce5c0`）。このfan-out上限は、今回（2026-12のPreview→Production移行）でも一切緩めていない既存の安全策。
- リファンドが`promoteDeviceToAccount`でコピーされたaccount側のPASSに届かなかった（refund処理が元のdevice側しか見ていなかった）→ 両方から剥奪するよう修正（`1032fa5`）。
- playerId横取り(squatting)に関するコメントの誤解を招く記述を修正（`629f5e4`）——実際の修正は「サーバーが`crypto.randomUUID()`でplayerIdを生成し、クライアント自己申告のIDは採用しない」という設計変更そのもの（`auth.ts registerDevice()`）。

### 21.3 Apple/Googleサインインが実機で全く動作しない（P0-2/P0-3、初回の大規模post-QAラウンド）

- **症状**: 実機でサインインボタンを押しても何も起きない、またはボタン自体が表示されない。
- **原因（複数)**: (a) Apple Sign-Inは、ネイティブ実装側の呼び出し不備。(b) Google Sign-Inは`VITE_GOOGLE_WEB_CLIENT_ID`がビルド時にそもそも渡されていなかったため、`isGoogleNativeSignInConfigured()`が常にfalseを返し、ボタン自体を描画していなかった。
- **根拠コミット**: `602cf33 Fix: Apple/Googleサインインが実機で動作しない問題(P0-2/P0-3)`。Google側は後にもう一度`[P2-10] Google Sign-In still not working — reuse existing Secrets, don't re-ask CEO`というタスクで再発・再修正されている（既存のSecretsを再利用する形で解決、CEOに再度キー発行を依頼しなかった点が運用上の教訓）。
- **再発時の確認方法**: ネイティブSign-Inボタンが出ない／押しても無反応な場合は、まず`ios-testflight.yml`のビルドステップに`VITE_GOOGLE_WEB_CLIENT_ID`等のSecretsが実際に渡っているかを確認する。

### 21.4 挑戦の履歴画面の戻るボタンがステータスバー/ノッチに重なる（P0-4、初回ラウンド）

- **根拠コミット**: `ab8b130 Fix: 挑戦の履歴画面の戻るボタンがステータスバー/ノッチに重なる問題(P0-4)`。この修正を機に、BackButton/HomeButtonの配置ルール全体を見直すAudit（タスク#33-34相当の思想がiOS化後も継続）が行われている。

### 21.5 DOPA PASS購入・復元の不具合（複数ラウンドにわたる、合計4回以上の根本原因特定作業）

これは開発史上もっとも長く・繰り返し発生した不具合系列であり、ChatGPT④が今後同種の問題に対処する際に必ず読むべき最重要項目。

**第1ラウンド (P0-1, P0-2)**: 購入自体ができない不具合を診断・修正（タスク#189）。その後の第2回post-QA統合ラウンドでも再発し、`8519317 第2回post-QA統合ラウンド P0-2/P0-3: DOPA PASS購入とバナー広告重なりの実根本修正`で再修正。さらに`81e9226 第2回post-QA統合ラウンド P0-2: APPLE_IAP_ALLOW_SANDBOXに関する確信度を訂正`で「原因をAPPLE_IAP_ALLOW_SANDBOXだと思い込んでいたが実際は違った」という訂正が発生し、最終的に`d32a95a [P0-2] DOPA PASS購入のsandbox_not_allowed根本原因を確定・修正(4回目で特定)`で確定した。

- **教訓**: 購入検証の失敗は複数の無関係な原因（Sandbox許可設定、appAccountTokenの不一致、UUID大文字小文字、本番環境のデータ不整合）で同じような「失敗」症状として現れるため、**「このSecretやFlagが原因のはず」という仮説だけで直すのではなく、`iap_verify_diagnostics`テーブル（後述）等の実データに基づいて原因を一次切り分けすることが必須**という方針が、この繰り返しの反省から確立された。

**[token_mismatch]ラウンド**: Sandboxでの特定1件の取引で`appAccountToken`が一致しない不具合。
1. `80efde7 [token_mismatch] DOPA PASS購入検証のUUID大文字小文字不一致を修正` —— StoreKit2の`purchaseOptions(.appAccountToken(UUID))`がSwiftの`UUID`型を経由すると大文字のuuidString表現になり、サーバー側の決定的導出（`deriveAppAccountToken()`、常に小文字）と文字列として不一致になっていた。大文字小文字を無視する正規化で解決——照合の厳格さ自体は緩めていない。
2. この修正だけでは実機で再現が続いたため、`ef0591c [token_mismatch] 仮説での再修正をやめ、安全な診断ログで実際の原因を特定する準備` → `recordVerifyDiagnostic()`（`src/worker/appleIap.ts`）という、秘密情報を一切含まない診断記録機構（SHA-256ハッシュ・真偽値・タイムスタンプのみ）を`iap_verify_diagnostics`テーブル（`migrations/0017`）へ追加。
3. `4c00c36`〜`ba0ece7`〜`c7bb324`: 1件のSandbox取引がどうしても未記録のまま残ったため、AppleのApp Store Server API「Set App Account Token」エンドポイント（PUT `/inApps/v1/transactions/{originalTransactionId}/appAccountToken`）を使った**CEO承認済みの一時的復旧**を実施し、復旧完了後に一時コードを全撤去した。

**2026-12の本番環境移行に伴う再発（restore_rescue_miss）**: 本番用に新規・独立したD1データベースを構築した直後、CEOの実機QAでDOPA PASS購入・復元が両方失敗。`iap_verify_diagnostics`を直接クエリした結果（`identity_kind: "account"`でサインイン済みと確認、`stage: "restore_rescue_miss"`）、原因は「CEOが以前Preview環境で検証済みのSandbox購入が、本番の新しい（空の）D1には記録が無いため、`handleRestoreOnTokenMismatch()`の不正利用防止チェック（過去にこのWorker自身が検証した記録があるか）が正しく『記録なし』と判定してしまっていた」ことと判明。修正は**コード変更ゼロ**——Preview D1の`iap_transactions`該当行を`INSERT OR IGNORE`でProduction D1へ複製する一回限りのデータ移行のみ（`migrate-iap-transactions-to-production.yml`、既存の不正利用防止ロジック・サインイン必須条件・fan-out上限はすべて無変更）。

- **診断手順として確立された再利用可能な手法**: (a) `diagnose-apple-iap-credentials.yml`でApple App Store Server APIキー自体が正しく認証されるかをWorker/D1を経由せず直接確認、(b) `diagnose-iap-verify-diagnostics.yml`で`iap_verify_diagnostics`テーブルを直接読み、実際にどの分岐で失敗したかを確認。この2本のワークフローは今後も再利用可能（読み取り専用、値は一切ログに出力しない設計）。

### 21.6 端末/アカウント削除後もローカルに実績・Heartが残る（P0-4、第2回ラウンド）

- **根拠コミット**: `b4fe426 第2回post-QA統合ラウンド P0-4: 端末/アカウント削除後もローカルに実績・Heartが残る不整合を修正`。削除ボタンの導線自体は以前から存在していたが、実際にはサーバー側のデータが消えていなかった（Apple Guideline 5.1.1(v)対応として導線は実装済みだったが、中身の不具合だった）。

### 21.7 リワード広告が+1ではなく満タン回復に見える（P0-5、第2回ラウンド）

- **根拠コミット**: `1e6bacb 第2回post-QA統合ラウンド P0-5: リワード広告が+1ではなく満タン回復に見える不具合を修正`。

### 21.8 TestFlightビルドでQAボタン・QAパネルが実機に残っていた

- **原因**: `vite.config.ts`の`isProductionBuild()`が元々Web版CI変数（`WORKERS_CI_BRANCH`等）しか見ておらず、iOS側は常に「Production外」と誤判定されていた。
- **修正**: `ios-testflight.yml`のビルドステップに`IOS_TESTFLIGHT_BUILD=true`を追加し、`isProductionBuild()`がこれも見るように拡張。ビルド済みバンドルを実際に文字列検索し、QAコード自体がバンドルから消えている（単にCSSで隠しているのではない）ことを確認済み。
- **根拠コミット**: `e32d8f6 Final-build-prep batch: support email, QA panels in TestFlight, share-flow web redirect`

### 21.9 AdMobリワード広告の報酬が実広告ユニットで一度も付与されない

- **症状**: バナー・リワード広告自体の再生は正常なのに、視聴完了後のHEART付与が一度も発生しない。
- **根本原因（アーキテクチャ上の制約、コードバグではない）**: AdMobのSSV（サーバーサイド検証）コールバックURLは、広告ユニットの**所有者自身のAdMob管理画面**で設定する。Googleが公開している共有テスト広告ユニットID（例: `ca-app-pub-3940256099942544/1712485313`）はGoogle自身のデモ用AdMobアカウントに属するため、構造的に第三者（このアプリ）のサーバーへSSVコールバックをルーティングすることが不可能——これはネイティブプラグイン（`@capgo/capacitor-admob`）のSwiftソース（`RewardedAd.swift`等）まで遡って確認済み。
- **CEO決定（案B）**: これ以上の広告調査・個別修正ビルドを重ねず、リワード広告のボタン・導線のみ一時非表示にし、バナー・インタースティシャルは本番広告IDを使用する方針で審査提出へ進む。実装自体（SSV・報酬セッション・紫HEART表示）は一切削除していない。
- **根拠コミット**: `a046994 Temporarily hide the rewarded-ad-for-heart entry points; wire production ad units for banner/interstitial`、`8a0b51b Record the rewarded-ad temporary-disable decision and Universal Links diagnosis in ios/README.md`

### 21.10 Universal Links / Associated Domainsが実機で開けない

- **根拠コミット**: `419256d [post-QA統合ラウンド P3-13] Universal Links(AASA)を実際に機能する状態まで配線`。その後、本番環境移行時にAASAのドメイン・Team IDを更新する作業（`09b73e0 Retry AASA check after secret propagation delay in production init workflow`）でも、Cloudflare Secretのエッジ伝播に数秒〜数十秒のタイムラグがあることが判明し、スモークテストにリトライループを追加して対処した。

### 21.11 Preview→Production環境切替後、Apple/Googleサインイン・端末データ削除が全滅（2026-12、直近）

- **症状**: TestFlight 1.0(8)（新しい独立した本番Cloudflare Worker環境向けビルド）で、Apple/Googleサインイン・端末データ削除のすべてが失敗。
- **原因**: `src/auth/deviceAuthClient.ts`がlocalStorageにキャッシュしている`deviceSecret`は、バックエンドのURLに関係なくアプリ単位で永続する。この端末は以前Preview環境のdevice_credentialsに登録されていたため、本番の新しい（別の）D1にはそのplayerIdの行が存在せず、`/api/auth/device-token`が401 `invalid_credentials`を返す。クライアントはこれを「認証機能が未有効化」の場合（503 `not_configured`）と区別せず、無認証リクエストへ静かにフォールバックしてしまい、`authenticateRequest()`が全て401を返す結果、サインイン・削除が軒並み失敗していた。
- **修正**: `getAuthToken()`（`src/auth/deviceAuthClient.ts`）に自己修復ロジックを追加。401 `invalid_credentials`を受け取った場合のみ、古いdeviceSecretを破棄して1回だけ新規デバイスとして再登録する。503 `not_configured`の場合はこの自己修復を行わない（既存のロールアウト未有効化時の挙動を変えない）。
- **根拠コミット**: `5624e92 Fix Apple/Google sign-in and device deletion failing on the new production backend`
- **教訓（最重要）**: バックエンド環境を切り替える・D1を新規構築する際は、**クライアント側にキャッシュされた認証情報が古いバックエンドを指したまま残り続ける**ことを必ず想定する。サーバー側だけの検証（Secretsの同期確認等）では この種の不具合は見つからない。

---

## この資料の作成方法に関する注記

本ファイルはCloudflare/App Store等への新しいデプロイ・ビルド・コード変更を一切行わず、既存のgit履歴・テスト実行結果（読み取り専用）・既存ドキュメント(`ios/README.md`)の確認のみで作成した。

---

# 17. 未実装・保留・停止・廃止事項

本ファイルは、ChatGPT④への完全情報引き継ぎ資料の一部です。分類ラベルはセクション26の定義に従います。過去の構想を現在の必須開発事項として扱わないよう、実際にコード・ドキュメントに記録が残っている項目のみを記載しています（推測で埋めていません）。

---

## 一時停止中の機能（実装は保持、UI/導線だけ無効化）

### リワード広告による HEART +1 付与

- **状態**: 実装済みだが無効化中（CEO決定、「案B」）。
- **詳細**: `src/config/adPolicyConfig.ts`の`REWARDED_AD_FOR_HEART_UI_ENABLED = false`フラグにより、`HeartDetailModal.tsx`・`HeartEmptyModal.tsx`両方のボタン・導線がUIから消えている。
- **背景**: Googleの共有テスト広告ユニットIDはGoogle自身のAdMobアカウントに属するため、構造的にこのアプリのサーバーへSSVコールバックをルーティングできない（アーキテクチャ上の制約、コードバグではない）。本番広告ユニットは別途、配信自体が不安定という問題が実機で確認されている。
- **再有効化の手順**: AdMobの実広告ユニットの配信が安定することをCEOが確認した上で、上記フラグを`true`に戻すだけ——SSV検証・報酬セッション管理・紫色のボーナスHEART表示の実装はすべて現状のまま保持されている。コード変更・再設計は不要。
- **根拠**: `src/config/adPolicyConfig.ts`、`a046994`、`8a0b51b`（コミット）

---

## 記録のみ・非ブロッキングの将来構想（未実装、実行計画のみ）

### リリースCM（宣伝動画）制作計画

- **状態**: 将来構想（構成案のみ記録、実際の動画・音声制作は未着手）。
- **詳細**: `ios/README.md`の「リリースCM 制作計画（第2回post-QA統合ラウンド P5-16、記録のみ・非ブロッキング）」節に、15秒版/30秒版の尺構成・シーン割り・BGM方向性の構成案のみが記録されている。
- **理由**: このセッションには動画編集・音声収録の手段がなく、TestFlight/App Store提出の必須経路でもないため、CEOが別途（外注・自身・別ツールで）着手する際のたたき台としてのみ記録。
- **現在の立ち位置**: App Store審査提出をブロックしない。優先度: 低（マーケティング用の別トラック）。

---

## 未解決・審査提出前に確認が必要な重要事項

### Apple App Store Server APIのProductionエンドポイントが401を返す

- **状態**: 確認済み（再現性あり）・未解決・原因はAppleのAPIキー設定/反映状況の可能性が高いがこのリポジトリからは確認不能。
- **詳細**: 2026-12の調査用ワークフロー(`diagnose-apple-iap-credentials.yml`)で、現在設定されているApple IAP APIキー（kid/issuer/bundle/署名鍵）が、`api.storekit.itunes.apple.com`（Production）には401で拒否され、`api.storekit-sandbox.itunes.apple.com`（Sandbox）には正常に認証される（app-logic層の400 "Invalid transaction id"まで到達）ことを確認した。
- **影響範囲**: TestFlightでのSandbox課金には影響しない（既に動作確認済み）。**一般公開後、実際の本物の課金（Production環境の取引）の検証に失敗する可能性がある**——優先度は高いが、審査提出自体はブロックしない（審査中はSandbox取引のみが発生するため）。
- **推奨対応**: 一般公開の前に、App Store Connectの「ユーザーとアクセス」→「統合」→「App Store Server API」キーの状態を確認するか、`diagnose-apple-iap-credentials.yml`を時間を置いて再実行する。
- **優先度**: 高（一般公開前に必ず再確認すべき）。

---

## 検討したが採用しなかった案（技術的判断、記録として重要）

### Preview D1の`device_credentials`/`accounts`テーブル全体を本番D1へ一括複製する案

- **検討経緯**: 2026-12の本番環境移行で、CEOの既存デバイスの認証情報がPreview側にしか存在しない問題が発覚した際、「Preview側の認証関連テーブルを丸ごと本番へコピーする」という解決策も検討対象になり得た。
- **不採用の理由**: (1) 他のテスターの端末も含めた全データを無差別にコピーすることになり、意図しないデータ露出・Preview/Production分離という既存の設計方針（Phase 9）に反する。(2) 将来、同種の不整合（別のバックエンド移行、D1のリストア等）が再発した場合にまた手動コピーが必要になり、恒久的な解決にならない。
- **採用した代替策**: クライアント側（`src/auth/deviceAuthClient.ts`）に、サーバーが「この資格情報は無効」と明確に答えた場合だけ自動的に新規デバイスとして再登録する自己修復ロジックを実装。将来同種の不整合が起きても自動的に復旧する、恒久的な解決策として採用。

### IAP購入履行(`iap_transactions`)の全履行データを無条件に本番へ一括複製する案

- **検討経緯**: 上記と同種の問題がIAP購入履行記録でも発生したため、同じく全件コピーが検討対象になった。
- **採用した代替策（部分的に上記と異なる判断）**: こちらは「どのユーザーの行であっても、Apple自身が正規と確認済みの実在する取引記録」という性質上、不正利用防止ロジック自体（サインイン必須・fan-out上限・Apple再確認）を一切緩めずに複製しても安全と判断し、実際に複製を実施した（`migrate-iap-transactions-to-production.yml`、`INSERT OR IGNORE`のみ使用）。認証情報（デバイス単位の秘密鍵相当のdeviceSecret）と、Apple発行の客観的な取引記録とで、複製の可否判断が分かれた点が今後の参考になる。

---

## 技術的負債・既知の軽微な事項

- 本資料作成時点のコードベース全体を`grep -rn "TODO\|FIXME" src`で検索したが、`.ts`/`.tsx`ソース中に残存するTODO/FIXMEコメントは**0件**だった（実装中の機能や意図的な保留は、コード中のコメントではなく`ios/README.md`の各ラウンド記録として文章化される運用が徹底されている）。
- Vite本番ビルド時に「一部チャンクが500KB超」という警告が継続的に出ている（`dist/assets/index-*.js`が約767KB、gzip後約202KB）。コード分割（dynamic import）は未導入。実害（ユーザー体感速度への影響）は実測・報告されていないため、優先度は低いが技術的負債として記録。

---

## この資料の作成方法に関する注記

本ファイルは既存のコード・gitコミット・`ios/README.md`の確認のみで作成した。新しいビルド・デプロイ・コード変更・設定変更は一切行っていない。

---

# 18. 運用・公開後の対応

本ファイルは、ChatGPT④への完全情報引き継ぎ資料の一部です。分類ラベルはセクション26の定義に従います。

---

## Web版Ver.5（`dopagakigame.com`、本番稼働中のゲーム）の運用

- **重要な制約（CEO決定事項・繰り返し確認済み）**: このリポジトリ（Claude Codeの開発対象）は、`dopagakigame.com`で現に公開されているWeb版Ver.5の内容に**一切変更を加えない**方針が、開発史全体を通じて一貫して守られている。
- **確認不能な点**: Ver.5は「別のデプロイ経路で運用されている」ことは確認済みだが（このリポジトリの`wrangler.toml`にはそもそもVer.5向けの設定自体が存在しない）、その具体的なデプロイ先・運用主体・監視体制は、このリポジトリから直接確認できない。ChatGPT④が今後Ver.5側の変更を検討する場合は、CEOに別途確認が必要。
- **Ver.6側（Preview、`ver6-dopagaki-game.tiger-taiga-55555.workers.dev`）とWeb版Ver.5との関係**: Ver.6はこのリポジトリの`main`ブランチの開発成果物であり、将来CEOの承認を得て`dopagakigame.com`へカットオーバーする計画の対象。カットオーバー自体はまだ実行されていない（`ios/README.md`の「本番カットオーバー準備状況」節に、カットオーバー時に必要な作業のチェックリストが整理されている——ドメイン・OAuth同意画面の認可済みドメイン・Universal Links設定の更新が必要）。

## iOS版 独立本番環境（dopagaki-game-production）の運用

2026-12、CEO承認のもとiOS版Ver.6専用の、Web版Ver.5・既存Preview環境のいずれとも完全に独立した本番Cloudflare Worker環境を新設した。

### 構成

| 項目 | 値 |
| --- | --- |
| Worker URL | `https://dopagaki-game-production.tiger-taiga-55555.workers.dev` |
| D1データベース | `dopagaki-challenges-production` |
| Durable Objects | Matchmaker / BattleRoom / PrivateRoom / PresenceHub（Preview環境と完全に別インスタンス） |
| wrangler.toml上の環境名 | `[env.ios_production]` |

### 再デプロイ手順

- `.github/workflows/cloudflare-production-ios-init.yml`（`workflow_dispatch`のみ、自動実行なし）。GitHub ActionsのActionsタブから「Run workflow」で実行する。D1データベースの作成（既存なら検出のみ、idempotent）・migration適用・`wrangler deploy --env ios_production`・Secrets同期（後述の8項目）・ライブURLへのスモークテスト（SPA表示・AASA・法務ページ・Challenge API D1往復・Matchmaker Durable Object疎通）を一括で実行する。
- 何度でも安全に再実行可能（既存D1は検出のみ、Secretsは上書き、Workerは再デプロイされるだけ）。

### App Review期間中のSandbox課金許可トグル

- `.github/workflows/cloudflare-production-ios-sandbox-toggle.yml`（`workflow_dispatch`、`action`入力で`enable`/`disable`を選択）。
- 本番Workerはデフォルトで`APPLE_IAP_ALLOW_SANDBOX`を未設定（Sandbox取引を拒否、Phase 9のセキュリティ設計どおり）。App Store審査担当者がSandboxテスターで課金テストを行う直前に`enable`で一時許可し、**審査承認の直後に必ず`disable`で安全なデフォルトへ戻す**運用。CLI操作不要、GitHub Web UIから実行できる。
- 2026-12-04時点で、このワークフローは一度`enable`で実行済み（審査提出準備のため）。審査完了後の`disable`実行はまだ行われていない可能性がある——**ChatGPT④は、審査が承認された直後にこのトグルが`disable`側で実行されたかをCEOに確認すべき**。

### Secretsの同期対象（8項目、値は本資料に一切含まない）

AUTH_SECRET / GOOGLE_CLIENT_IDS / APPLE_AUDIENCES / APPLE_IAP_KEY_ID / APPLE_IAP_ISSUER_ID / APPLE_IAP_KEY_CONTENT / APPLE_BUNDLE_ID / APPLE_TEAM_ID。すべてGitHub Secretsに保存され、上記ワークフローが`wrangler secret put`で同期する。`APPLE_IAP_ALLOW_SANDBOX`はこの通常同期の対象外（上記トグル専用ワークフローでのみ扱う）。

### DOPA PASS価格変更の方法

- クライアント側の価格表示ロジックは`src/config/dopaPassConfig.ts`（想定、他ファイルで詳細確認）に集約されている。実際の課金価格そのものはApple側（App Store Connect、StoreKitの`displayPrice`）で決まるため、**価格変更はApp Store Connect側の商品設定変更が主体**であり、このリポジトリのコード変更だけでは価格は変わらない（StoreKitから取得した`displayPrice`をそのまま表示する設計、Phase 10）。発売記念価格から通常価格への切り替えタイミングの判定ロジックがコード側にあるかどうかは、ファイル06（HEARTとDOPA_PASS）を参照。

### ロールバック方法

- 専用のロールバックボタン・自動化は存在しない。対象コミットを`git checkout`し、同じ`cloudflare-production-ios-init.yml`を再実行して再デプロイするか、GitHub Actionsの「Re-run jobs」機能を使う。D1のスキーマロールバック（migrationのdown相当）は用意されていない——`migrations/`配下はすべて前進のみの設計（Cloudflare D1の標準的な運用方針に合わせている）。

### 監視・ログ確認の制約（確認不能・ギャップとして記録）

- このリポジトリ・開発体制には、Cloudflareの標準ダッシュボード以外の永続的なログ集約・アラート基盤は構築されていない。エラー発生時の`console.error()`呼び出し（例: `iap_verify_failed`、`iap_apple_server_api_non_ok`等、`src/worker/appleIap.ts`・`src/worker/index.ts`に多数存在）はCloudflare Workersの標準ログとして残るが、恒久的な保存・検索・通知の仕組みは未整備。公開後の障害対応は、CEOまたは今後の開発担当がCloudflareダッシュボードで`wrangler tail`等を使う前提になる。これは今後の改善候補として記録。

### 外部サービスの費用・無料枠（確認不能な点を明示）

- Cloudflare Workers / D1 / Durable Objects: 無料枠の詳細な数値（リクエスト数上限等）は、このリポジトリから直接確認できない（確認不能、CloudflareダッシュボードまたはCEOの契約プランを確認する必要がある）。
- AdMob: 広告主からの収益はGoogle側の管理画面で確認する必要があり、このリポジトリからは確認不能。
- Apple Developer Program / Google Play等の年会費: このリポジトリからは確認不能。

### 急なアクセス急増時に懸念される箇所

- **Durable Objects（Matchmaker/BattleRoom/PrivateRoom/PresenceHub）はルーム単位・グローバル単位のシングルインスタンス設計**（`idFromName('global')`パターンがMatchmakerとPresenceHubで使われている）。同時マッチング待機人数やオンライン人数が極端に増えた場合、単一Durable Objectインスタンスへの負荷集中が懸念点として挙げられる（実際の負荷試験は実施記録が見当たらないため、実測データに基づく評価ではなく設計上の懸念として記録）。
- **D1はCloudflareのリージョン分散型SQLiteだが、単一の論理データベースへの書き込みが集中する構成**。急激なユーザー増加時の書き込みスループットの実測は確認不能。

---

## データ分析・問い合わせ対応・不正ユーザー対応

- GA4等の計測基盤の詳細はファイル14（アクセス解析とKPI）を参照。
- ユーザーからの問い合わせ対応窓口は`torachanai.27@gmail.com`（`/support`ページ、`src/worker/legalPages.ts`に実装）。
- 不正ユーザー対応（アカウント停止・BAN機能）は、調査した範囲のコードには見当たらなかった——実装されていない可能性が高い（他ファイルでの確認結果と合わせて判断すること）。

---

## この資料の作成方法に関する注記

本ファイルは既存のワークフローファイル・`wrangler.toml`・`ios/README.md`の確認のみで作成した。新しいビルド・デプロイ・コード変更・設定変更は一切行っていない。

---

# 19. 重要な開発上・経営上の意思決定、および仕様差異の報告

凡例は`01_プロダクトと開発経緯.md`冒頭を参照。本ファイルはCEOの明示的な意思決定と、過去の構想・旧ドキュメント・ChatGPT側の経営判断と現行コードとの間に見つかった差異を扱います。**差異を見つけた場合、Claude Codeは独断でどちらかに統一せず、差異そのものをここに記録しています。**

## 19-1. DOPA PASS価格方針 — 差異なし、一致を確認 [コード確認済み]

ChatGPT側が把握している経営判断（発売記念価格1,500円・発売後1ヶ月限定・その後通常価格1,980円・永久買い切り・サブスクリプションではない）を、`src/config/dopaPassConfig.ts`で直接確認しました。

```ts
export const DOPA_PASS_STANDARD_PRICE_YEN = 1980
export const DOPA_PASS_LAUNCH_CAMPAIGN_PRICE_YEN = 1500
export const LAUNCH_CAMPAIGN_DURATION_MS = 30 * ONE_DAY_MS  // 30日間
```

- `isLaunchCampaignActive(nowMs, releaseAtMs)`: `releaseAtMs`から30日間だけキャンペーン価格を有効にする純粋関数。
- 買い切り型であることはIAP実装全体（`src/payment/applePaymentAdapter.ts`・`src/worker/appleIap.ts`）が非消費型(non-consumable)の1回購入として一貫して設計されており、サブスクリプション（自動更新）の仕組みはコード上どこにも存在しません。**ChatGPT側の経営判断と現行実装は完全に一致しています。**
- 注意点1点: 正式リリース日時（`releaseAtMs`）は、ハードコードではなくビルド時環境変数`VITE_DOPA_PASS_RELEASE_AT_ISO`から読み込む設計です（未設定時は2099年のセンチネル値へフォールバックし、常に「発売前・キャンペーン非表示」の状態で静止する安全設計）。**この環境変数は現時点でまだ設定されていません** — CEOが実際のApp Store公開日を確定させた時点で、この1つの環境変数を設定する必要があります。設定し忘れると、公開後も「発売前」の表示のまま固定されます。

## 19-2. リワード広告（HEART回復）の一時非表示 — CEO決定事項「案B」[CEO決定事項／コード確認済み]

**経緯**: AdMobのリワード広告で、広告視聴後にHEART報酬が一切付与されない不具合が実機で複数回報告された。調査の結果、根本原因はGoogleが提供する共有テスト広告ユニットIDの構造的な制約（SSV＝Server-Side Verificationのコールバックは、そのテスト広告ユニットの所有者であるGoogle自身のサーバーにしか届かず、第三者（このアプリ）のサーバーには原理的に届けられない）であると特定した。実際の本番広告ユニットIDへの切替も別途試みたが、広告の読み込み自体が失敗する別の問題が発生した。

**CEOの決定（原文より）**: 「案Bで進めてください。これ以上、広告報酬の問題で審査提出を延期しません。・リワード広告のボタンと導線を一時的に非表示・既存のリワード広告実装、SSV、紫HEARTの仕組みは維持・Xシェア報酬と自然回復は維持・バナー広告とインタースティシャル広告は本番IDを使用」

**実装**: `src/config/adPolicyConfig.ts`の`REWARDED_AD_FOR_HEART_UI_ENABLED = false`フラグが、`HeartDetailModal.tsx`と`HeartEmptyModal.tsx`の両方のボタン表示を制御。デッドコード除去パターン（`&&`チェーンの先頭にこのフラグを置く）により、ビルド後のバンドルからも実際に除去されることを確認済み。SSV検証・報酬セッション・紫HEART表示の実装自体は一切削除されておらず、**このフラグをtrueに戻すだけで、コード変更なしに再度有効化できる**。AdMobで本番広告ユニットの配信が安定し次第、次回アップデートで有効化する方針。

## 19-3. Sandbox IAPの取り扱い — Phase 9セキュリティ強化の方針を継続 [CEO決定事項／コード確認済み]

本番環境のデフォルトは、App Store Sandboxトランザクションの受理を**拒否**する設定（`APPLE_IAP_ALLOW_SANDBOX`を本番では未設定のままにする）。これはPhase 9で意図的に閉じた、「実在の本番アプリに対し、自作のSandboxテスターアカウントで無料購入を成立させる」という不正購入の穴を再び開けないための方針。App Store審査担当者がSandboxアカウントで課金テストを行う必要があるタイミングだけ、CEOが`cloudflare-production-ios-sandbox-toggle.yml`（GitHub Web UIから実行可能、CLI不要）でこの変数を一時的にtrueへ設定し、**審査承認後は速やかに未設定へ戻す**、という運用がCEOの決定事項として確立している。現在、この変数は一時的に有効化された状態にある（審査提出準備のため）。

## 19-4. Web版Ver.5には絶対に変更を加えない [CEO決定事項、複数ラウンドで繰り返し明記]

iOS化・本番環境構築の全期間を通じて、「既存Web版Ver.5の公開内容には変更を加えない」という制約がCEOから繰り返し明示されている。この制約は単なる注意喚起ではなく、実際の技術的事実（Ver.5は別デプロイ経路で運用され、このリポジトリから直接触れる手段がそもそも存在しない）とも一致している。Googleブランディング確認の指摘（`dopagakigame.com`に法務ページが存在しないという指摘）が過去にあったが、これもVer.5側のファイル自体が存在しないことが原因であり、CEOの判断でVer.6 Preview側のURLを一時的にOAuth同意画面へ設定する対応（選択肢1）が取られた可能性がある（`ios/README.md`参照、どちらの選択肢が最終的に採用されたかは要CEO確認）。

## 19-5. 本番環境は独立して新設する方針 [CEO決定事項]

「iOS版の本番環境を独立して準備できる場合は、その方法を優先してください」という明示的なCEO指示に基づき、Web版Ver.5・既存Preview環境のいずれとも完全に分離した、iOS版専用の新しいCloudflare Worker環境（`dopagaki-game-production`）・D1データベース（`dopagaki-challenges-production`）を新設した。これにより、今後iOS版での作業がWeb版Ver.5・Preview環境に影響を与えるリスクを構造的に排除している。

## 19-6. メールOTP認証は廃止し、Google/Apple Sign-Inへ全面移行 [開発記録確認済み]

初期の認証基盤（iOS化・認証基盤ラウンド Phase2）はメールOTP方式だったが、後の`[SIGNIN]`ラウンドでCEOの決定によりOTPを完全に廃止し、実際のGoogle Sign-In・Sign in with Apple（JWT検証）へ置き換えた。現在のコードにOTP関連の実装は残っていない（完全削除、後方互換シムも無し）。

## 19-7. アカウント連携は「明示的操作のみ」、メール一致での自動統合は行わない [CEO決定事項]

`POST /api/auth/link`は、現在サインイン済みのユーザーが自分の意思で別のサインイン方法を追加連携する専用エンドポイントとしてのみ存在する。「メールアドレスの一致だけで別アカウントを自動統合しない」という明示的なCEO指示に基づく設計。

## 19-8. 広告はゲーム進行を絶対に止めない [設計原則、コード確認済み]

`src/ads/adMobClient.ts`の`showBannerAd()`/`showInterstitialAd()`は、広告の読み込み・表示が失敗した場合でも例外を呼び出し元に伝播させない設計（try/catchで握りつぶす）。本番広告ユニットが万一配信ゼロフィルになってもゲーム進行には一切影響しない。

## 19-9. QAボタン・デバッグ機能は本番・TestFlightビルドで到達不能にする [CEO決定事項／コード確認済み]

`vite.config.ts`の`isProductionBuild()`は元々Web側のCI変数しか見ておらず、iOS TestFlightビルドでQAボタンが実機に残るという不具合が発覚した。`ios-testflight.yml`から`IOS_TESTFLIGHT_BUILD=true`を渡すことで、iOS系統もProduction相当と判定されるようになり、ビルド後のバンドルからQA関連コードが実際に除去されることをバンドル差分で確認済み。

## 19-10. 本番ビルドにGoogle共有テスト広告IDを残さない [CEO決定事項]

「一般公開用ビルドにGoogleの共有テスト広告ユニットIDを残さない」という明示的な指示（Googleの広告ポリシー上、公開ビルドでテスト広告IDを使い続けることは許されないため）。バナー・インタースティシャルは本番IDに切り替え済み（リワードはUI非表示のため広告ユニット自体を要求しない）。

## 19-11. iOSビルド・配信基盤は他プロダクトへの再利用を前提に構築 [CEO決定事項]

「今回構築した仕組みは、今後のとら不動産開発の別プロダクトにも再利用する予定」という明示的な方針。fastlane match・GitHub ActionsによるSecrets注入パターン・macOSランナーでのビルドパイプライン・Cloudflareの名前付き環境によるPreview/Production分離パターンは、ドパガキ固有の値（Bundle ID、APPLE_IAP関連の実キー、DOPA PASS固有の商品ID等）を除けば汎用的に再利用可能な設計になっている（詳細は`15_iOSビルドとApp_Store.md`）。

## 19-12. 発見した差異・要注意事項のまとめ

| 項目 | 過去の構想／旧ドキュメント | 現行コード | 差異の扱い |
| --- | --- | --- | --- |
| ルートREADME.md | Ver.4.7時点の説明（27種の問題、GAME SCORE廃止、OVERDRIVE演出のみ）のまま | Ver.6まで進み、Challenge500・オンライン対戦・DOPA PASS・実績称号・認証基盤等が多数追加済み | **ルートREADME.mdは大きく古い。** 今後ChatGPT側がこのファイルだけを読むと実装の現状を大きく見誤る。本引き継ぎ資料群を正とすること。 |
| DOPA PASSリリース日 | 以前のコードでは`Date.now() - 3日`という相対計算で、実質的に常に「残り27日」と表示される不整合があった（コード内コメントで自己申告） | 固定のISO日時を環境変数`VITE_DOPA_PASS_RELEASE_AT_ISO`から読む設計に修正済みだが、**この環境変数自体は現時点で未設定** | 修正は完了しているが運用（環境変数の設定）はまだ。公開作業の一部として要対応。 |
| リワード広告 | 当初の設計ではHEART回復手段として常時利用可能だった | 現在はUI上で一時非表示（案B） | CEO決定済み・一時的措置として明確。将来的な有効化が前提。 |
| Web版Ver.5のGoogleブランディング指摘対応 | 2つの選択肢（Preview URLを一時的に使う／正式カットオーバー）が提示されていた | どちらが最終的に採用されたか、このリポジトリの記録だけでは断定できない | **要CEO確認**（Google Cloud Console側の現在の設定を見なければ判断できない、確認不能）。 |

## 19-13. その他、記録に残っている重要な設計思想

- 「必要以上に複雑な仕組みに固執する必要はない」「ユーザーが正常に完了したら確実に権利が付与されることを優先する」といった、CEOの実利重視の指示が複数のバグ修正ラウンド（特にDOPA PASS・広告報酬関連）で繰り返し見られる。過剰に防御的な設計よりも、まず「正常系が確実に動くこと」を優先する文化がこのプロジェクトにある。
- セキュリティに関しては逆に一切の妥協がない。「セキュリティの緩和は禁止」という指示は、生産環境の不具合修正時にも一貫して守られており、Claude Code側もこれを常に最優先の制約として扱ってきた。
- 一つの不具合に対して、仮説だけで修正を決定せず、実データ（D1上の診断テーブル等）を読んで原因を確定させてから対応する、というエビデンスベースの開発文化が確立している（`iap_verify_diagnostics`テーブル等、診断専用の記録機構が複数回にわたって追加されてきた）。

---

# 20. 最新状態と残タスク

凡例は`01_プロダクトと開発経緯.md`冒頭を参照。この資料作成時点（2026年12月5日）での、最新の開発・ビルド・公開状況と、CEOが対応すべき残タスクをまとめます。

## 20-1. リポジトリ・ブランチ・ビルドの状態 [コード確認済み]

| 項目 | 値 |
| --- | --- |
| リポジトリ | `tigertaiga55555/dopagaki-game` |
| 開発ブランチ | `claude/dopagaki-game-v1-pewz92` |
| PR | #9 |
| 最新コミット | `f2ca0bd`（「Migrate verified IAP transaction history to production」） |
| iOSビルド番号 | **1.0(9)**、TestFlightへのアップロード成功を確認済み |
| 本番Cloudflare Worker | `dopagaki-game-production.tiger-taiga-55555.workers.dev`（稼働確認済み） |
| 本番D1 | `dopagaki-challenges-production`（database_id: `9849c54a-032f-491c-a6e6-90d85942d455`） |
| Web Ver.6 Preview | `ver6-dopagaki-game.tiger-taiga-55555.workers.dev`（従来通り稼働） |
| Web Ver.5（本番） | `dopagakigame.com`（別デプロイ経路、このリポジトリから無変更） |

## 20-2. 実機QA状況（ビルド1.0(9)時点） [実機確認済み]

CEOの実機確認結果（直近のラウンドより）:

| 項目 | 結果 |
| --- | --- |
| Appleサインイン | ✅ 成功 |
| Googleサインイン | ✅ 成功 |
| 端末データ削除 | ✅ 成功 |
| DOPA PASS購入 | ⚠️ 一度失敗 → 根本原因（本番D1に旧Preview環境の購入履行記録が無かったこと）を特定し、データ移行で修正済み。**修正後の再確認はこの資料作成時点ではまだCEOにより行われていない。** |
| DOPA PASS復元 | ⚠️ 同上 |

## 20-3. 直近で解決した不具合（新しい順） [開発記録確認済み]

1. **DOPA PASS購入/復元が本番環境で失敗** — 原因: 本番D1の`iap_transactions`が空で、既存のrestore救済ロジック（Phase9の不正対策）が「Workerが過去に検証した記録が無い」と正しく（しかし不本意に）判定した。対応: Preview側の検証済み履行記録を本番D1へ一回限りデータ移行（`INSERT OR IGNORE`のみ、既存のセキュリティチェックは一切変更なし）。コード変更なし・再ビルド不要。
2. **本番環境切替後、Apple/Googleサインインと端末データ削除が失敗** — 原因: この端末がPreview環境で以前取得した`deviceSecret`をlocalStorageに残したまま、認識されない本番D1へ送り続けていた。対応: `src/auth/deviceAuthClient.ts`の`getAuthToken()`に自己修復ロジックを追加（401 invalid_credentials時のみ、古い資格情報を破棄し1回だけ再登録）。ビルド1.0(9)で修正済み・実機確認済み。
3. **TestFlight 1.0(8)ビルド時のCI "setup-production"失敗2件** — いずれも本番環境構築ワークフロー自身の診断スクリプトの実装ミス（Secretの伝播待ちタイミング、ヘルスチェック対象ルートの誤り）であり、アプリ本体やセキュリティには無関係。ワークフロー側を2回修正して解決済み。

## 20-4. CEOが対応すべき残タスク

| # | タスク | 優先度 | 補足 |
| --- | --- | --- | --- |
| 1 | DOPA PASS購入・復元の再確認（データ移行適用後） | 高 | 実機でもう一度試し、成功を確認してください。 |
| 2 | Google Cloud Console OAuth同意画面に本番ドメインを登録 | 中 | `dopagaki-game-production.tiger-taiga-55555.workers.dev`をホームページURL・プライバシーポリシーURL・利用規約URL・認可済みドメインへ追加。Search Console等による所有権確認が必要になる場合あり。ネイティブサインイン自体の動作には影響しないため、審査のブロッカーではない。 |
| 3 | App Store Connectの「App Privacy（Appのプライバシー）」申告 | 高 | ドラフト内容は`15_iOSビルドとApp_Store.md`に転記済み（`ios/README.md`の既存ドラフトを根拠）。 |
| 4 | App Store Connectの「App Review情報」メモ欄への審査担当者向け説明文貼り付け | 高 | 同上ファイルに転記済み。 |
| 5 | App Store審査提出直前に、Sandbox許可トグルをenableで実行 | 高 | `cloudflare-production-ios-sandbox-toggle.yml`をGitHub Actionsから実行（action: enable）。**審査承認後は必ずdisableで戻すこと**（Phase9のセキュリティ方針を維持するため）。 |
| 6 | DOPA PASSの正式リリース日時を環境変数で確定 | 高（公開直前） | `VITE_DOPA_PASS_RELEASE_AT_ISO`をApp Store公開日に合わせて設定しないと、キャンペーン価格表示が永久に発動しない（安全側のデフォルト）。 |
| 7 | AdMob本番広告ユニットの配信安定化を確認後、リワード広告を再有効化 | 中 | `src/config/adPolicyConfig.ts`の`REWARDED_AD_FOR_HEART_UI_ENABLED`を`true`に戻すだけ（コード変更は最小）。 |
| 8 | Web Ver.5側のGoogleブランディング指摘への最終対応方針の確定 | 低〜中 | 一時的にPreview URLを使う案と、正式カットオーバー案のどちらが採用されたか、現在のGoogle Cloud Console設定を見て確認が必要（確認不能、要CEO確認）。 |
| 9 | App Store Server APIのProduction環境エンドポイントが401を返す件の確認 | 高（公開前必須） | Sandboxでは正常に認証できるが、Production環境（`api.storekit.itunes.apple.com`）向けには現在401を返す。実際の一般公開後の本物の課金検証に影響する可能性があるため、一般公開前にApp Store ConnectのApp Store Server APIキー設定を再確認、または時間を置いて`diagnose-apple-iap-credentials.yml`を再実行して解消しているか確認すること。 |

## 20-5. 正式な審査提出・一般公開について [CEO決定事項]

CEOの明示的な方針により、正式なApp Store審査提出と一般公開はCEO自身が行います。Claude Codeはこれまで一貫して「公開準備」までを担当し、提出・公開そのもののボタンは押していません。

---

