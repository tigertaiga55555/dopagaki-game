-- iOS化・認証基盤ラウンド（設計書§2,4,5,12）: 「サーバーが発行したdeviceSecretを
-- 持っているか」だけを信頼の根拠とする、デバイス単位の認証基盤。
--
-- device_credentials.player_id はPRIMARY KEY。これにより「自分より先に他人が
-- 同じplayerIdでdeviceSecretを登録してしまう」という事態は、2件目以降のINSERTが
-- UNIQUE制約違反で必ず失敗する形で構造的に防がれる（先着順の奪い合いが起きない）。
-- device_secret_hashはSHA-256ハッシュのみを保存し、平文のdeviceSecretはサーバー側に
-- 一切残さない（/api/device/registerのレスポンスで一度だけクライアントへ返す）。
--
-- token_versionは「現在有効な世代」を表す整数。アカウント連携・デバイス削除・
-- アカウント削除のたびにこの値をインクリメントするだけで、その時点までに発行済みの
-- 署名付きトークン（トークン自体にtoken_versionを埋め込む）が全て即座に無効化される
-- （別途のブロックリスト・失効テーブルを持たない、最小実装での即時失効）。
CREATE TABLE device_credentials (
  player_id TEXT PRIMARY KEY,
  device_secret_hash TEXT NOT NULL,
  token_version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

-- accountsはメールOTPでログインする「アカウント」の実体。1アカウントに複数デバイスを
-- 紐付けられる（account_devices側がplayer_id UNIQUEで1デバイス=1アカウントに限定）。
CREATE TABLE accounts (
  account_id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  token_version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

-- player_id UNIQUEにより、1つのdevice（playerId）は常に高々1つのaccountにしか
-- 紐付かない（アカウント切替時の権限混在を防ぐ。切替は既存行をDELETEしてから
-- 新しい行をINSERTする、常に明示的な置き換えとして扱う）。
CREATE TABLE account_devices (
  account_id TEXT NOT NULL REFERENCES accounts(account_id),
  player_id TEXT NOT NULL UNIQUE,
  linked_at INTEGER NOT NULL,
  PRIMARY KEY (account_id, player_id)
);

-- メールOTP。code_hash（SHA-256）のみ保存。attemptsで総当たり試行を数え、
-- 一定回数超で以後の検証を拒否する（worker/auth.ts側でチェック）。1メールにつき
-- 常に最新の1件だけが有効（新しいリクエストで古い行を上書き＝再利用不可）。
CREATE TABLE email_otp_codes (
  email TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  requested_at INTEGER NOT NULL,
  consumed INTEGER NOT NULL DEFAULT 0
);
