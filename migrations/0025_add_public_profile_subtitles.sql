-- [称号3つ表示ラウンド] CEO指示「ランキングの簡易プロフィールにDOPA PASSユーザーの
-- サブ称号2つも表示する(メイン+サブ2=最大3つ)」。既存のchallenges.creator_sub_title_1/2
-- (migration 0010)と同じ列名規約で、player_public_profiles側にも同じ概念を追加する。
--
-- ranking_best には追加しない——ランキング一覧自体は従来通りメイン称号(equipped_title_id)
-- のみ(CEO指示「ランキング一覧自体は従来通りメイン称号1つのまま」)。サブ称号は
-- RankingPlayerProfileModal(簡易プロフィール)でのみ表示するため、worker/rankingRepository.ts
-- の getRankingProfile() が player_public_profiles 側を参照する経路だけで足りる。
--
-- サーバー側の値はクライアント自己申告のスナップショットだが(nickname等と同じ経過措置)、
-- 書き込み時(handleUpsertPublicProfile)に必ずgetPassState()で検証したDOPA PASS所有状態と
-- 突き合わせ、非所有者のsub_title_1/2は常にNULLへ強制する(無料ユーザーによる偽装防止、
-- CEO指示)。既存行は全てNULL(未設定)のまま——次回のプロフィール同期で自然に埋まる。
ALTER TABLE player_public_profiles ADD COLUMN sub_title_1 TEXT;
ALTER TABLE player_public_profiles ADD COLUMN sub_title_2 TEXT;
