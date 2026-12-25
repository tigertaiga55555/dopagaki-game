/**
 * [順位表示統一ラウンド] 全6カテゴリ共通の「ランクイン」上限件数。
 * worker/rankingRepository.tsのトップリスト取得（同率を含むTOP100）と、
 * クライアント側の「ランク外」表示切り替え閾値の両方がこの1つの値を参照する。
 */
export const RANKING_TOP_LIMIT = 100
