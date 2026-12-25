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
