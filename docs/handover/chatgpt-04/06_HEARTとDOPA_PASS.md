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
