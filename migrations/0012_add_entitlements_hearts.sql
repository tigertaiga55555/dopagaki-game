-- iOS化・認証基盤ラウンド（設計書§9,10）: DOPA PASS（entitlement）とHeart残高を、
-- クライアントのlocalStorageではなくサーバーが権威を持つ形で管理する。
--
-- デバイス（ゲスト含む全ユーザー）は常にdevice_entitlements/device_heartsを持つ。
-- アカウント連携後は、そのデバイスを含むaccount全体でaccount_entitlements/
-- account_heartsを共有する（worker/entitlementsRepository.tsが、認証済みの
-- playerId/accountIdのどちらを「権威」として読むかを判定する）。
--
-- device側の行はアカウント連携後も削除しない（意図的——IAP購入→アカウント連携前の
-- 端末単体の記録を残しておくことで、デバイス変更後やアカウント削除後のApple IAP
-- restoreが参照できる）。連携時はdevice_entitlements/device_heartsの内容を
-- account側へ「コピー」する（移動ではない）。
CREATE TABLE device_entitlements (
  player_id TEXT NOT NULL,
  entitlement_key TEXT NOT NULL,
  granted_at INTEGER NOT NULL,
  source TEXT NOT NULL,
  metadata_json TEXT,
  PRIMARY KEY (player_id, entitlement_key)
);

CREATE TABLE account_entitlements (
  account_id TEXT NOT NULL,
  entitlement_key TEXT NOT NULL,
  granted_at INTEGER NOT NULL,
  source TEXT NOT NULL,
  metadata_json TEXT,
  PRIMARY KEY (account_id, entitlement_key)
);

-- count・last_update_atの意味は既存クライアント実装（utils/heartRepository.ts、
-- 現在はheart/heartEngine.tsの共有計算式を使う）と完全に同一。サーバー側はこの2値を
-- 権威として持ち、消費・付与は必ずこのテーブルへの単一のUPDATE文（アプリ側のread-then-write
-- ではない、changesで成否判定する条件付きUPDATE）で行う。
CREATE TABLE device_hearts (
  player_id TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  last_update_at INTEGER NOT NULL
);

CREATE TABLE account_hearts (
  account_id TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  last_update_at INTEGER NOT NULL
);
