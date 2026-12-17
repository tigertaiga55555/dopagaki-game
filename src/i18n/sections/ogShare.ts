/**
 * [多言語対応OGP追加ラウンド] /s/:id（結果シェア）・/challenge/:id（挑戦状）のOGPカード
 * （meta description・動的PNG画像内テキスト）専用の、新規翻訳が必要な文言だけを持つ
 * 最小限の辞書。
 *
 * OGPのmeta title/descriptionの大部分は、既存の辞書（rushResult.shareText・
 * endlessPlay.shareText・challengeLetter.sent.shareDialogTitle/shareTextPercent/
 * shareTextEndless、いずれもXシェア本文用に全8言語分が既に存在する）をそのまま
 * worker側から参照して再利用する（worker/ogpCard.ts参照）——同じ意味の文言を
 * 2重に翻訳・管理しない。ここに新規追加するのは、PNG画像内の決め打ちレイアウト
 * （worker/ogImageHtml.ts）専用で、既存辞書に同等のものが無い4項目だけ。
 */
export interface OgShareDict {
  /** 「挑戦状」バッジ（Challenge OGP画像のpillBadge）。「DOPA RUSH」「ENDLESS」「STREAK」とは
   * 違い、翻訳対象のブランド用語ではない固有の日本語のため、全言語で翻訳する。 */
  challengeBadge: string
  /** 「{nickname}の記録、超えられる？」相当（Challenge OGP画像の2行目）。 */
  challengeQuestion: (nickname: string) => string
  /** DOPA RUSH結果シェア画像のタグライン後半（前半のアプリ名はgameDisplayName()で別途組み立てる）。 */
  rushTaglineSuffix: string
  /** ENDLESS結果シェア画像のタグライン後半（前半のアプリ名はgameDisplayName()で別途組み立てる）。 */
  endlessTaglineSuffix: string
}
