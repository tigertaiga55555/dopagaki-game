-- [Phase8] CEO決定: メールOTP（Resend）を廃止し、Googleログイン/Appleサインインに
-- 完全に置き換える（OTPはフォールバックとして残さない）。
--
-- 重要な設計変更: accountsはもう「emailで一意」ではない。CEOの明示的な指示
-- 「メールアドレスの一致だけで別アカウントを自動統合しないでください」を満たすため、
-- identityの一意キーは(auth_provider, provider_subject)——Googleの`sub`またはAppleの
-- `sub`クレーム——に変える。emailは表示/連絡用の付随情報に過ぎず、統合の根拠には
-- 二度と使わない。
--
-- 1つのaccountが複数のprovider identityを持てるようにする（ユーザーが明示的に
-- 「別のサインイン方法を今のアカウントに連携する」操作をした場合のみ）。そのため
-- identityはaccounts本体ではなく別テーブルaccount_identitiesへ分離し、
-- accounts(account_id)への外部キーで束ねる——1 account : N identities。
--
-- accounts.emailのUNIQUE制約を外す必要があるが、SQLiteは既存制約を直接ALTERで
-- 外せないため、標準の「テーブル再作成」手順を使う（0005と同じ理由・同じ手順）。
-- 既存行（これまでのメールOTPアカウント）はemailをそのまま維持してコピーするのみで、
-- provider/subjectへの推測変換は行わない——この移行より前に作られたaccountは
-- 今後どのprovider identityにも結び付かない「孤立したaccount」として残る
-- （この並行作業ラウンドの直前までPreview上のクライアントはどの認証エンドポイントも
-- 一切呼んでいなかったため、実データが存在する可能性は無いと判断している）。
CREATE TABLE accounts_new (
  account_id TEXT PRIMARY KEY,
  email TEXT,
  token_version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
INSERT INTO accounts_new (account_id, email, token_version, created_at)
SELECT account_id, email, token_version, created_at FROM accounts;

-- account_devicesはaccounts(account_id)をREFERENCESしているため、旧accountsを
-- DROPする前に、まだ存在するaccounts_newを参照するaccount_devices_newへ先に移す
-- （0005と同じ「まだ何かから参照されているテーブルをDROPしない」の原則）。
CREATE TABLE account_devices_new (
  account_id TEXT NOT NULL REFERENCES accounts_new(account_id),
  player_id TEXT NOT NULL UNIQUE,
  linked_at INTEGER NOT NULL,
  PRIMARY KEY (account_id, player_id)
);
INSERT INTO account_devices_new (account_id, player_id, linked_at) SELECT account_id, player_id, linked_at FROM account_devices;

DROP TABLE account_devices;
DROP TABLE accounts;
ALTER TABLE accounts_new RENAME TO accounts;
ALTER TABLE account_devices_new RENAME TO account_devices;

-- providerは'google'|'apple'。provider_subjectはそのprovider内で一意な`sub`クレーム。
-- PRIMARY KEY (provider, provider_subject)が「emailの一致だけで自動統合しない」
-- という設計をスキーマレベルで保証する——Google/Appleそれぞれの`sub`は、たとえ同じ
-- emailに結び付いていても、ここでは完全に別の行・別の参照先account_idになり得る。
CREATE TABLE account_identities (
  auth_provider TEXT NOT NULL,
  provider_subject TEXT NOT NULL,
  account_id TEXT NOT NULL REFERENCES accounts(account_id),
  email TEXT,
  linked_at INTEGER NOT NULL,
  PRIMARY KEY (auth_provider, provider_subject)
);
CREATE INDEX idx_account_identities_account_id ON account_identities (account_id);

-- 認証フロー中のnonce（replay対策）。1デバイスにつき常に最新の1件だけが有効
-- （email_otp_codesと同じ「新しいリクエストで古い行を上書き」方式）。有効期限は
-- OTPのexpires_atと同じ考え方で短く切る（worker/providerAuth.ts側で判定）。
CREATE TABLE auth_nonces (
  player_id TEXT PRIMARY KEY,
  nonce TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

-- メールOTP関連テーブルは完全に廃止。
DROP TABLE email_otp_codes;
