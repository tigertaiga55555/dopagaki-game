import type { LocaleCode } from '../../i18n/localeCodes'

/**
 * [多言語対応ラウンド] Ver.6 Phase 1で導入した200〜499%「下線反転」ギミック
 * (CEO指示「下線によって指示が反転する問題」の公平性要件、今回最も重視された項目)の
 * 反転語ペア一覧を、8言語分へ拡張した。
 *
 * 公平性の核心: `opposite()`/`pickAxisWord()`は元々「2語の文字列比較」だけで判定する
 * 完全に言語に依存しない設計だった(投資調査フォークで確認済み)。この構造自体は一切
 * 変更していない——変更したのは「どの2語を使うか」をlocaleごとに切り替えるようにした
 * 点だけ。結果として、世界対戦で異なる言語のプレイヤーが対戦しても、内部的には全員が
 * 「同じ軸(InversionAxis)・同じ反転ロジック」で判定されており(CEO指示どおり)、見た目の
 * 表示語だけが各自の言語になる。既存の制限時間・難易度・スコア計算・出題確率は一切
 * 変更していない。
 *
 * 重要：このリストを無条件に全問題タイプへ機械適用しない。どの軸をどの問題タイプで
 * 使ってよいかは、各問題テンプレート側（src/questions/challenge500/*）が個別に
 * ホワイトリスト管理する（このファイルは「存在する反転語」を定義するだけで、
 * 「どこで使えるか」には関与しない）——この既存方針は変更していない。
 */
export type InversionAxis =
  | 'leftRight'
  | 'upDown'
  | 'bigSmall'
  | 'manyFew'
  | 'longShort'
  | 'nearFar'
  | 'firstLast'
  | 'leftmostRightmost'
  | 'insideOutside'
  | 'sameDifferent'
  | 'winLose'

type InversionPairsTable = Record<InversionAxis, readonly [string, string]>

/**
 * 日本語(基準言語)の反転語ペア。既存の表記を一切変更していない
 * （既存ユーザーの表示を1文字も変えない）。
 */
const INVERSION_PAIRS_JA: InversionPairsTable = {
  leftRight: ['左', '右'],
  upDown: ['上', '下'],
  bigSmall: ['大きい', '小さい'],
  manyFew: ['多い', '少ない'],
  longShort: ['長い', '短い'],
  nearFar: ['近い', '遠い'],
  firstLast: ['最初', '最後'],
  leftmostRightmost: ['一番左', '一番右'],
  insideOutside: ['内側', '外側'],
  sameDifferent: ['同じ', '異なる'],
  winLose: ['勝つ', '負ける'],
}

const INVERSION_PAIRS_EN: InversionPairsTable = {
  leftRight: ['Left', 'Right'],
  upDown: ['Up', 'Down'],
  bigSmall: ['Big', 'Small'],
  manyFew: ['Many', 'Few'],
  longShort: ['Long', 'Short'],
  nearFar: ['Near', 'Far'],
  firstLast: ['First', 'Last'],
  leftmostRightmost: ['Leftmost', 'Rightmost'],
  insideOutside: ['Inside', 'Outside'],
  sameDifferent: ['Same', 'Different'],
  winLose: ['Win', 'Lose'],
}

const INVERSION_PAIRS_KO: InversionPairsTable = {
  leftRight: ['왼쪽', '오른쪽'],
  upDown: ['위', '아래'],
  bigSmall: ['큰', '작은'],
  manyFew: ['많은', '적은'],
  longShort: ['긴', '짧은'],
  nearFar: ['가까운', '먼'],
  firstLast: ['처음', '마지막'],
  leftmostRightmost: ['맨 왼쪽', '맨 오른쪽'],
  insideOutside: ['안쪽', '바깥쪽'],
  sameDifferent: ['같은', '다른'],
  winLose: ['이기는', '지는'],
}

const INVERSION_PAIRS_ZH_HANS: InversionPairsTable = {
  leftRight: ['左', '右'],
  upDown: ['上', '下'],
  bigSmall: ['大', '小'],
  manyFew: ['多', '少'],
  longShort: ['长', '短'],
  nearFar: ['近', '远'],
  firstLast: ['最先', '最后'],
  leftmostRightmost: ['最左边', '最右边'],
  insideOutside: ['内侧', '外侧'],
  sameDifferent: ['相同', '不同'],
  winLose: ['赢', '输'],
}

const INVERSION_PAIRS_ZH_HANT: InversionPairsTable = {
  leftRight: ['左', '右'],
  upDown: ['上', '下'],
  bigSmall: ['大', '小'],
  manyFew: ['多', '少'],
  longShort: ['長', '短'],
  nearFar: ['近', '遠'],
  firstLast: ['最先', '最後'],
  leftmostRightmost: ['最左邊', '最右邊'],
  insideOutside: ['內側', '外側'],
  sameDifferent: ['相同', '不同'],
  winLose: ['贏', '輸'],
}

const INVERSION_PAIRS_ES: InversionPairsTable = {
  leftRight: ['Izquierda', 'Derecha'],
  upDown: ['Arriba', 'Abajo'],
  bigSmall: ['Grande', 'Pequeño'],
  manyFew: ['Muchos', 'Pocos'],
  longShort: ['Largo', 'Corto'],
  nearFar: ['Cerca', 'Lejos'],
  firstLast: ['Primero', 'Último'],
  leftmostRightmost: ['Más a la izquierda', 'Más a la derecha'],
  insideOutside: ['Dentro', 'Fuera'],
  sameDifferent: ['Igual', 'Diferente'],
  winLose: ['Ganar', 'Perder'],
}

const INVERSION_PAIRS_PT: InversionPairsTable = {
  leftRight: ['Esquerda', 'Direita'],
  upDown: ['Cima', 'Baixo'],
  bigSmall: ['Grande', 'Pequeno'],
  manyFew: ['Muitos', 'Poucos'],
  longShort: ['Longo', 'Curto'],
  nearFar: ['Perto', 'Longe'],
  firstLast: ['Primeiro', 'Último'],
  leftmostRightmost: ['Mais à esquerda', 'Mais à direita'],
  insideOutside: ['Dentro', 'Fora'],
  sameDifferent: ['Igual', 'Diferente'],
  winLose: ['Vencer', 'Perder'],
}

const INVERSION_PAIRS_ID: InversionPairsTable = {
  leftRight: ['Kiri', 'Kanan'],
  upDown: ['Atas', 'Bawah'],
  bigSmall: ['Besar', 'Kecil'],
  manyFew: ['Banyak', 'Sedikit'],
  longShort: ['Panjang', 'Pendek'],
  nearFar: ['Dekat', 'Jauh'],
  firstLast: ['Pertama', 'Terakhir'],
  leftmostRightmost: ['Paling kiri', 'Paling kanan'],
  insideOutside: ['Dalam', 'Luar'],
  sameDifferent: ['Sama', 'Berbeda'],
  winLose: ['Menang', 'Kalah'],
}

const INVERSION_PAIRS_BY_LOCALE: Record<LocaleCode, InversionPairsTable> = {
  ja: INVERSION_PAIRS_JA,
  en: INVERSION_PAIRS_EN,
  ko: INVERSION_PAIRS_KO,
  'zh-Hans': INVERSION_PAIRS_ZH_HANS,
  'zh-Hant': INVERSION_PAIRS_ZH_HANT,
  es: INVERSION_PAIRS_ES,
  pt: INVERSION_PAIRS_PT,
  id: INVERSION_PAIRS_ID,
}

/** [多言語対応ラウンド] 既存テスト(words.test.ts)向けの後方互換エイリアス。日本語テーブルそのもの。 */
export const INVERSION_PAIRS: InversionPairsTable = INVERSION_PAIRS_JA

/**
 * [多言語対応ラウンド] 後方互換のため、locale引数を省略した場合は日本語を使う
 * （既存のテストファイル(*.test.ts)がlocale無しで呼んでいるため、既存テストの
 * 大量書き換えを避ける——意味的にも「既存の既定言語は日本語」なので自然な既定値）。
 */
export function getInversionPairs(locale: LocaleCode = 'ja'): InversionPairsTable {
  return INVERSION_PAIRS_BY_LOCALE[locale] ?? INVERSION_PAIRS_JA
}

/** axisの反対語を返す。wordがそのaxisに属さない場合は例外にする（生成ミスを早期発見するため）。 */
export function opposite(axis: InversionAxis, word: string, locale: LocaleCode = 'ja'): string {
  const [a, b] = getInversionPairs(locale)[axis]
  if (word === a) return b
  if (word === b) return a
  throw new Error(`word "${word}" is not a member of inversion axis "${axis}" for locale "${locale}"`)
}

/** axisの2語のうち、ランダムに一方を返す。 */
export function pickAxisWord(axis: InversionAxis, locale: LocaleCode = 'ja'): string {
  const [a, b] = getInversionPairs(locale)[axis]
  return Math.random() < 0.5 ? a : b
}
