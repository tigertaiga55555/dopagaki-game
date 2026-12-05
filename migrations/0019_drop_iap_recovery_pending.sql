-- [token_mismatch復旧、後始末] migrations/0018で追加したiap_recovery_pendingは、Apple公式の
-- Set App Account Tokenによる特定1件のSandbox取引の復旧作業専用の一時テーブルだった。
-- 復旧作業は完了・検証済み（PUT成功後に取引情報を再取得し、appAccountTokenが正しい値に
-- 更新されたことを確認済み）のため撤去する。
DROP TABLE IF EXISTS iap_recovery_pending;
