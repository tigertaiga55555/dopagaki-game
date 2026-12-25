-- [HIGH] 独立レビューで発見: /api/me/heart/grantはsourceの自己申告（source: 'rewarded_ad' /
-- 'share_reward'）を一切検証せず、サーバー側の上限も持たなかった。rewarded_adは
-- Phase5のAdMob SSV（Googleの署名で実際の広告視聴イベントを検証する、既に存在する
-- 正規の経路）で既に完全に代替されているため、index.ts側でsourceとして受け付けなく
-- した。一方share_rewardは「Xに実際にシェアしたか」をサーバー側で暗号学的に
-- 証明する手段が存在しないため、ad_reward_grantsと同じ「reward_idで重複防止 +
-- 日次件数カウントで上限」パターンをこちら専用に用意し、shareRewardConfig.tsの
-- SHARE_REWARD_DAILY_CAP（1日2回）をサーバー側でも強制する。
CREATE TABLE share_reward_grants (
  reward_id TEXT PRIMARY KEY,
  player_id TEXT,
  account_id TEXT,
  granted_at INTEGER NOT NULL
);
