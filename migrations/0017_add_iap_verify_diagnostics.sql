-- [token_mismatch調査] 実機で複数ラウンドに渡り再現し続けるtoken_mismatchの根本原因を、
-- 仮説ではなく実際のログ（ハッシュ化済み、秘密情報・トークン生値は一切含まない）から
-- 特定するための一時的な診断テーブル。原因確定後は削除してよい。
--
-- 生のappAccountToken・transactionId・プレイヤー識別子は一切保存しない——SHA-256ハッシュの
-- 先頭16文字（hex）のみを保存する。これにより「2つの値が同じだったか」は後から比較できるが、
-- ハッシュから元の値を復元することはできない。
CREATE TABLE iap_verify_diagnostics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL,
  -- 'token_issued'（GET /api/iap/app-account-token時）、
  -- 'new_purchase_mismatch'（verifyAndGrantPurchase本体でのtoken不一致検出時）、
  -- 'restore_rescue_miss'（handleRestoreOnTokenMismatchで救済対象が見つからずtoken_mismatchを返す時）、
  -- 'restore_rescue_hit'（同、過去に検証済みのtransactionとして救済された時）のいずれか。
  stage TEXT NOT NULL,
  environment TEXT, -- 'Sandbox' | 'Production'（token_issued時はApple取引がまだ無いためNULL）
  identity_kind TEXT NOT NULL, -- 'device' | 'account'
  token_present INTEGER, -- Appleから返ってきたappAccountTokenがnullでなかったか（token_issued時はNULL）
  token_length INTEGER,
  expected_token_hash TEXT NOT NULL,
  actual_token_hash TEXT, -- Appleから返ってきたappAccountToken（小文字化後）のハッシュ。token_issued時はNULL
  purchase_date_ms INTEGER, -- Apple自身が発行したこの取引の購入日時（過去のSandbox取引の再利用を検知するための鍵）
  now_ms INTEGER NOT NULL,
  transaction_age_ms INTEGER, -- now_ms - purchase_date_ms。これが「今回の操作からの経過時間」より大きく離れていれば、過去のSandbox取引が再利用されている強い証拠になる
  transaction_id_hash TEXT, -- token_issued時はNULL
  original_transaction_id_hash TEXT -- token_issued時はNULL
);

CREATE INDEX idx_iap_verify_diagnostics_created_at ON iap_verify_diagnostics (created_at);
