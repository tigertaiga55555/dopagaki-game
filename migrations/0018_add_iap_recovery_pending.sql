-- [token_mismatch復旧] CEO承認済み: Apple公式のApp Store Server API「Set App Account
-- Token」（PUT /inApps/v1/transactions/{originalTransactionId}/appAccountToken、
-- https://developer.apple.com/documentation/appstoreserverapi/set-app-account-token）を
-- 使い、Sandbox環境で過去に未記録のまま残ってしまった特定の1件の取引のappAccountTokenだけを
-- 正しい値に書き換えて復旧するための、完全に一時的なテーブル。
--
-- このテーブルへの書き込み(src/worker/appleIap.ts recordSandboxRecoveryCandidate)は、
-- info.environment === 'Sandbox'の場合のみ発生し、verifyAndGrantPurchase/
-- handleRestoreOnTokenMismatchが返すok/reasonの判定には一切関与しない
-- （既存の購入者照合・不正購入防止ロジックは変更しない、副作用としての記録のみ）。
-- Production環境の取引はこのテーブルに一切書き込まれない。
--
-- transaction_id/original_transaction_idを平文で保持するのは、iap_transactions
-- テーブル（既存・承認済み）が検証成功した取引のtransaction_idを平文で保持しているのと
-- 同じ扱い——これらはApple発行の取引参照番号であり、秘密鍵やappAccountTokenの値のような
-- 機密情報ではない。appAccountTokenの値そのものはこのテーブルにも一切保存しない。
--
-- 復旧作業の完了後、このテーブルは撤去（DROP）する。
CREATE TABLE iap_recovery_pending (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL,
  transaction_id TEXT NOT NULL,
  original_transaction_id TEXT NOT NULL,
  bundle_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  environment TEXT NOT NULL,
  purchase_date_ms INTEGER NOT NULL,
  account_id TEXT -- 本人確認用（このidentityが過去の診断記録のexpected_token_hashと一致するかを後で突き合わせる）
);
