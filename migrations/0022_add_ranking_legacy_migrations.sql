-- [過去記録移行ラウンド] ランキング実装以前からプレイしていた既存ユーザーの端末内自己ベスト
-- （ソロ系4カテゴリ: maxDopaPercent/endlessBeginner/endlessIntermediate/endlessAdvanced）を
-- 一度だけオンラインランキングへ反映するための移行専用テーブル。世界対戦2カテゴリ
-- （worldBattleWins/worldBattleMaxStreak）は既にplayer_battle_stats（migrations/0004、
-- サーバー確定済み）を直接参照しているため対象外（worker/rankingRepository.tsのコメント参照）。
--
-- identity_key×category_idの組み合わせごとに生涯1回だけしか移行を許可しない
-- （PRIMARY KEYでロック——2回目以降のINSERT試行はUNIQUE制約違反で機械的に拒否される）。
-- submitSoloRun()の不正対策（issueRunToken+経過時間+レート制限、「今まさにプレイした」
-- ことの検証が前提）はこの移行には原理的に当てはまらないため、代わりにこのテーブルによる
-- 「生涯1回」ロックと、既存のVALUE_BOUNDS（ライブプレイにも適用される理論上限）、
-- 認証済みidentityからの呼び出しのみ、という組み合わせで現実的な対策とする
-- （worker/rankingRepository.ts migrateLegacyBest()のコメント参照）。
--
-- claimed_value/appliedは、新規ライブプレイ由来の記録と移行由来の記録をサーバー側で
-- 区別するための監査証跡（CEO指示）。appliedは「申告値が既存のranking_best.valueより
-- 高く、実際に上書きされたか」を示す（既にそれ以上の値が登録済みなら0のまま記録だけ残す）。
CREATE TABLE ranking_legacy_migrations (
  identity_key TEXT NOT NULL,
  category_id TEXT NOT NULL,
  migrated_at INTEGER NOT NULL,
  claimed_value INTEGER NOT NULL,
  applied INTEGER NOT NULL,
  PRIMARY KEY (identity_key, category_id)
);
