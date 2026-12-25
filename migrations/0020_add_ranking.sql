-- [オンラインランキング正式実装] ソロモード(DOPA RUSH最高DOPA%、ENDLESS初級/中級/上級
-- 最高STREAK)のサーバー確定ランキング。worldBattleWins/worldBattleMaxStreakの2カテゴリは
-- 既存のplayer_battle_stats（migrations/0004、BattleRoom DOがmode==='world'の試合確定時に
-- だけ書き込む、既にサーバー確定済みのデータ）を読むだけで実現できるため、新しいテーブルは
-- 追加しない（既存のBattleRoom.tsには一切手を入れない）。
--
-- identity_keyは"device:<player_id>"または"account:<account_id>"
-- （worker/appleIap.ts expectedAppAccountTokenIdentity()と同じ命名規則）。
-- アカウント連携時は常にaccount側へ一本化し、デバイス側の行は削除しない
-- （既存のpromoteDeviceToAccountと同じ「コピー」方針、worker/rankingRepository.ts参照）。
--
-- nickname/avatar_json/equipped_title_idは表示用のスナップショット（既存の
-- player_public_profilesと同じ、常時リアルタイムではない既知の設計）。
CREATE TABLE ranking_best (
  identity_key TEXT NOT NULL,
  category_id TEXT NOT NULL,
  value INTEGER NOT NULL,
  achieved_at INTEGER NOT NULL,
  nickname TEXT NOT NULL,
  avatar_json TEXT NOT NULL,
  equipped_title_id TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (identity_key, category_id)
);

-- 上位N件の取得（「top100」クエリ）用。
CREATE INDEX idx_ranking_best_category_value ON ranking_best (category_id, value DESC);

-- [不正対策] ソロモードのスコア提出は、事前にこのテーブルへ発行された使い捨てトークンを
-- 消費して初めて成立する（POST /api/ranking/start-run → POST /api/ranking/submit）。
-- これにより、(a) トークンを経ない任意のAPI直接呼び出しでの登録、(b) 同じ提出の2回利用
-- （リプレイ）、(c) 開始から提出までの経過時間を使った人間として不自然な提出、
-- の3つを機械的に拒否できる（詳細はworker/rankingRepository.tsのコメント参照）。
CREATE TABLE ranking_run_tokens (
  token TEXT PRIMARY KEY,
  identity_key TEXT NOT NULL,
  category_id TEXT NOT NULL,
  issued_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  consumed_at INTEGER
);

CREATE INDEX idx_ranking_run_tokens_identity ON ranking_run_tokens (identity_key, issued_at);

-- [不正対策] identity単位のレート制限用。古い行の削除は行わない方針だが、
-- 直近1時間だけを見るクエリしか発行しないため、読み取りコストはインデックスで抑えられる。
CREATE TABLE ranking_submission_log (
  identity_key TEXT NOT NULL,
  submitted_at INTEGER NOT NULL
);

CREATE INDEX idx_ranking_submission_log_identity ON ranking_submission_log (identity_key, submitted_at);
