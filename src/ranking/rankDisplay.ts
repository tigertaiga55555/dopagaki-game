import { RANKING_TOP_LIMIT } from '../config/rankingConfig'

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
 */
export function formatRankLabel(rank: number | null): string {
  if (rank === null) return '未プレイ'
  if (rank > RANKING_TOP_LIMIT) return 'ランク外'
  return `${rank}位`
}
