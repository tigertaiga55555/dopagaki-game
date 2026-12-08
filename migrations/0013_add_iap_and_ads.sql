-- iOS化・認証基盤ラウンド（設計書§11）: Apple IAPの検証済みトランザクション記録。
--
-- transaction_idをPRIMARY KEYにすることで、同じトランザクションの検証リクエストが
-- 何度リトライされても（Apple Server NotificationsのリトライやクライアントのAPI
-- 再送を含む）、2回目以降は既存行を見つけるだけで二重処理にならない
-- （entitlementsRepository.grantPassのON CONFLICT DO NOTHINGと二重の安全網）。
--
-- original_transaction_idにインデックスを張るのは、同じ購読/購入の更新トランザクション
-- （renewal等）やリファンド通知が「どのoriginal_transaction_idの話か」で届いた時に、
-- そのオリジナル購入が誰（player_id/account_id）に属していたかを追跡できるようにするため。
--
-- player_id/account_idのどちらか一方だけが入る（購入時点でアカウント連携済みかどうかで
-- 決まる、entitlementsRepository.AuthContextと同じ考え方）。
CREATE TABLE iap_transactions (
  transaction_id TEXT PRIMARY KEY,
  original_transaction_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  player_id TEXT,
  account_id TEXT,
  app_account_token TEXT,
  environment TEXT NOT NULL,
  purchased_at INTEGER NOT NULL,
  revoked_at INTEGER
);

CREATE INDEX idx_iap_transactions_original ON iap_transactions (original_transaction_id);

-- iOS化・認証基盤ラウンド（設計書§13）: AdMob SSV（Server-Side Verification）で
-- 検証済みのリワード付与記録。reward_idはGoogleのSSVコールバックに含まれる
-- 署名対象パラメータ（ad_network+transaction_id等）から組み立てる一意な値で、
-- PRIMARY KEYにすることで同じ視聴の重複コールバックが二重付与にならない。
CREATE TABLE ad_reward_grants (
  reward_id TEXT PRIMARY KEY,
  player_id TEXT,
  account_id TEXT,
  granted_at INTEGER NOT NULL
);
