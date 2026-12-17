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
