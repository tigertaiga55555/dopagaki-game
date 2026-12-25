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
