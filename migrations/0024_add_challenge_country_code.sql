-- [国・地域設定ラウンド拡張] 挑戦状（Challenge）機能は独立したD1テーブル
-- （challenges/challenge_attempts）を持つ、ranking/friendsとは別系統のバックエンドのため、
-- 0023で追加したplayer_public_profiles/ranking_best.country_codeとは別にこちらにも
-- 列が必要。既存のcreator_equipped_title/creator_has_pass（challenges）・
-- equipped_title（challenge_attempts）と全く同じ「作成/挑戦時点のスナップショット」
-- 方式で、プレイヤー自身の自己申告をそのまま保存する（has_dopa_passのようなサーバー
-- 権威の検証は不要——country_codeに「偽装すると実害が出る」種類の価値は無いため、
-- 0023と同じ理由でCHECK制約は追加しない）。
--
-- challenges.creator_country_code: Challenge作成者（ホスト）のスナップショット。
-- challenge_attempts.country_code: 挑戦者のスナップショット。
--
-- CHECK制約を増やさない単純なADD COLUMNのため、0010/0021/0023と同じ理由でテーブル
-- 再作成は不要。既存行（このmigration以前に作成/挑戦されたChallenge/attempt）は
-- NULL（未設定）のままになる——推測で埋めない（既存のcountry_code追加と同じ経過措置）。
ALTER TABLE challenges ADD COLUMN creator_country_code TEXT;
ALTER TABLE challenge_attempts ADD COLUMN country_code TEXT;
