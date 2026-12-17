-- iOS化・認証基盤ラウンド（設計書§13）: AdMobのリワード広告の「視聴者=報酬の受取人」
-- 紐付け（recipient binding）用。
--
-- Googleの署名検証（SSVコールバックのsignature/key_id）は「本当にリワードを獲得した
-- 広告視聴イベントか」だけを証明するもので、「誰のアプリ内アカウントに付与すべきか」までは
-- 保証しない（コールバックのcustom_dataはGoogleが単に右から左へ素通しするだけの値のため）。
--
-- そこでGET /api/ads/reward-session（認証必須）で広告視聴開始**前**にこの表へ1行作り、
-- その時点の認証済みidentity（player_id/account_id）をsession_idに結び付けておく。
-- session_idだけをAdMobのcustomDataへ渡し、SSVコールバックが届いた時にこの表を
-- 引いて初めて「誰に付与するか」を決める——コールバックの中身自体は受取人の
-- 決定に一切使わない。
CREATE TABLE ad_reward_sessions (
  session_id TEXT PRIMARY KEY,
  player_id TEXT,
  account_id TEXT,
  created_at INTEGER NOT NULL,
  consumed_at INTEGER
);
