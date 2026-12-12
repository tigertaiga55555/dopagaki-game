import { RANKING_TOP_LIMIT } from '../config/rankingConfig'
import type { RankLabelWords } from '../i18n/sections/ranking'

/**
 * [順位表示統一ラウンド] CEO指示による全6カテゴリ共通の順位表示ルール。
 * ランキング一覧・自分の順位表示・簡易プロフィール・その他の記録画面のすべてで、
 * この1つの関数を通して順位ラベルを生成する(表示文言のばらつきを防ぐ)。
 *
 * - 未プレイ(rankがnull) → '未プレイ'
 * - 101位以下(RANKING_TOP_LIMIT超) → 'ランク外'(自己ベストの記録自体は呼び出し元が別途表示する)
 * - 100位以内 → '{rank}位'
 *
 * ランキング一覧自体(getSoloTop/getBattleTop)は同率100位まで全員を含めて返す仕様に
 * なっているため、一覧内の各行がこの関数を通る場合は常に100位以内になる
 * (ランク外に変換されることは実質無い)。
 *
 * [多言語対応ラウンド] 「{rank}位」のような言語固有の構造は言語ごとに異なる(英語の"#12"、
 * スペイン語の"Puesto 12"等)ため、分岐ロジック自体(どの文言を使うか)はこの1箇所に残しつつ、
 * 実際の文言はi18n/LocaleContext経由のt.ranking.rankLabelWordsを呼び出し元から渡してもらう
 * ——「どの状態でどの文言を使うか」という表示ルールの単一の真実の源はこのファイルのまま、
 * 実際の言葉だけが言語ごとに差し替わる。
 */
export function formatRankLabel(rank: number | null, words: RankLabelWords): string {
  if (rank === null) return words.unplayed
  if (rank > RANKING_TOP_LIMIT) return words.outOfRank
  return words.ranked(rank)
}
