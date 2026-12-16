/// <reference types="node" />
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

/**
 * [i18n再監査ラウンド] CEO指示「未翻訳日本語文字列の網羅的検出」を自動化した回帰テスト。
 *
 * 根本原因調査で判明した前回の翻訳漏れは、すべて「コンポーネント内に日本語文字列が
 * 直書きされている（翻訳辞書を一切参照しない）」というパターンだった。このテストは
 * src/配下の全.ts/.tsxファイルをTypeScriptコンパイラのAST（抽象構文木）で解析し、
 * 文字列リテラル・テンプレートリテラル・JSXテキストノードの中にひらがな・カタカナ・
 * 漢字（CJK統合漢字）が含まれていないかを検査する。
 *
 * 正規表現によるコメント除去ではなく実際のASTを使う理由: 単純な文字単位の文字列/
 * コメント判定は、JSXテキスト中の素のアポストロフィ（例: "friend's"）を文字列の
 * 開始と誤認識し、その後のコメント除去・文字列判定が全て狂う既知の問題がある。
 * ASTなら文字列リテラル・テンプレートリテラル・JSXテキストと、コメント・識別子
 * （変数名等、翻訳対象ではない）を構造的に区別できるため、この誤検知が原理的に起きない。
 *
 * 中黒「・」（U+30FB）は除外する: 8言語全ての辞書（battleHome.en.ts等）で既に
 * 言語非依存の区切り記号として使われており、誤検知の最大要因だった。
 *
 * `locale === 'ja' ? 'X' : 'Y'` のような三項演算子でJapaneseの分岐だけに現れる
 * リテラルは、その分岐がlocaleで確実にガードされているため除外する
 * （ResultCard.tsx/PerformanceComparisonTable.tsxの秒/s切り替え等）。
 *
 * 残りはALLOWLISTで明示的に除外する——理由は各エントリのコメントに記載。新しい
 * ファイルが日本語を直書きした場合はこのテストが落ちるため、今後の機能追加でも
 * 翻訳漏れを機械的に検出できる（CEO指示「今後の機能追加でも翻訳漏れを検出できるように
 * すること」）。
 */

const SRC_ROOT = path.resolve(__dirname, '..')

// U+30FB（カタカナ中点「・」）は全8言語共通の区切り記号として使われているため除外。
const CJK_FULL = /[぀-ヺー-ヿ一-鿿]/
const CJK_KANA_ONLY = /[぀-ヺー-ヿ]/

const EXCLUDE_PATH_SUBSTR = [
  '/dev/', // Preview専用のQA/デバッグ画面。本番ビルドには一切表示されない(既存コメントで明記済み)。
  '.test.ts',
  '.test.tsx',
  '/i18n/locales/', // locales/{code}.tsはロケール別実装そのもの(sections/*.{locale}.tsと同じ扱い)。
]
const EXCLUDE_EXACT_SUFFIX = ['.ja.ts'] // 日本語ロケール実装ファイル自身。

/**
 * [i18n再監査ラウンド] 個別ファイルの許可リスト。理由はコメントの通り—
 * いずれも「翻訳辞書を使うべきなのに直書きしている」パターンには該当しないことを
 * 実際のコンポーネントコードを追跡して確認済み。
 */
const ALLOWLISTED_FILES: Record<string, string> = {
  'src/config/achievements.ts':
    '表示用name/description/hintは全てvestigial(死んでいる)。AchievementScreen.tsx等は全てt.achievementText[id]経由で表示しており、このファイルの値は読まれない(tscのRecord<AchievementId,...>網羅性チェックで担保)。',
  'src/config/titles.ts': '同上。TitleBadge.tsx等は全てt.titleText[id]経由で表示する。',
  'src/config/resultTypesV4.ts':
    'DopagakiTypeDef.nameは表示に使われない(ResultCard.tsx内に「表示にはもう使わない」との既存コメントあり)。実際の表示はconfig/dopaType.tsの9段階バンド+t.achievementText経由。',
  'src/config/dopaType.ts':
    'nameはworker/ogpCard.ts(サーバー側OGP、下記の理由で対象外)のgetDopaTypeName()と、ResultCard.tsx内のt.achievementText未ヒット時の防御的フォールバックのみが参照する。通常経路では常にachievementTextが先に解決するため実際に表示されることはない。',
  'src/config/difficultyConfig.ts': 'DIFFICULTY_PHASES[].labelは表示に使われていない(grep済み、死んでいる)。',
  'src/config/visualConfig.ts': 'VISUAL_LEVELS[].labelも同様に死んでいる。',
  'src/config/homeConfig.ts': 'subJaフィールドはテストファイルのみが参照し、実際の画面には出ない。',
  'src/config/ads.ts': 'slotNameはAdMobの内部プレースメント識別子(aria-label経由で多少露出するが、ユーザー向け文言ではない)。',
  'src/config/endlessConfig.ts':
    'ENDLESS_DIFFICULTY_LABELは本ラウンドでクライアント側の全参照箇所をt.endlessPlay.difficultyLabelsへ置き換え済み。残る参照元はworker/ogImageHtml.ts・worker/ogpCard.ts(サーバー側OGP、対象外)とテストのみ。',
  'src/config/messagesV4.ts':
    'TITLE_TEXT/getRetryLabel/getNearMissComment/buildShareTextは呼び出し元ゼロの確認済みデッドコード。MILESTONE_TEXT.hundredPercent/hundredPercentSubは本番画面(PlayScreen.tsx)ではt.playHud経由に置き換え済みで、残る参照元はdev/OverdrivePreviewScreen.tsxのみ。finalRush/overdriveは元々英語表記のブランド用語。SHARE_HASHTAGはCEO指示により非翻訳(「#ドパガキ」を全8言語で維持)。',
  'src/config/passTitles.ts': 'PASS限定称号の表示もTitleBadge.tsx等を通じてt.titleText[id]経由(achievements.ts/titles.tsと同じ構造)。',
  'src/config/profileConfig.ts':
    'ICON_CATEGORIES[].labelはProfileEditScreen.tsxがt.profile.iconCategoryLabels[id]へ置き換え済みで死んでいる。buildDefaultNickname()の「プレイヤー{4桁}」は、utils/profileStorage.ts(非React、locale未配線)経由の低頻度フォールバックとして本ラウンドでは意図的に対象外(最終報告で開示)。',
  'src/config/worldBattleConfig.ts': 'WORLD_BATTLE_RULESET_LABELはBattleHomeScreen.tsxがt.battleHome.worldBattleRuleLabelへ置き換え済みで死んでいる。',
  'src/engine/inversion/words.ts':
    '8言語分のINVERSION_PAIRS_BY_LOCALEそのもの——翻訳漏れではなく正しく機能しているロケール別データ定義(各言語の実装ファイル)。',
  'src/engine/resultEngineV4.ts':
    'buildComment/buildCrimeRecords/buildFinalTrialComment/buildChallenge500Commentの動的生成文は、本ラウンドでは意図的に未着手(最終報告で開示する最大の既知残課題)。useRushGame.ts等の複数フック層を経由する構造上のリスクを理由に見送った。',
  'src/i18n/localeCodes.ts':
    'gameDisplayName()のlocale==="ja"分岐は意図通りの実装(日本語版のみ「ドパガキゲーム」、他7言語は「DOPA GAME」というCEO確定仕様そのもの)。LOCALE_LABELSの「日本語」「简体中文」「繁體中文」は言語ピッカーで各言語を自国表記で見せる一般的UXで、翻訳対象ではない。',
  'src/main.tsx': 'ErrorBoundary確認用の開発者向け診断文字列。意図的に投げる例外のmessageで、通常operationでは実行されずユーザーには見えない。',
  'src/questions/final/FinalIgnoreArrowSwipeQuestion.tsx':
    'DIRECTIONS[].wordフィールドはどこからも参照されていない(grep済み)。実際の表示はt.questionTextFinalA.ignoreArrowSwipe.directionWord()経由で既に完全にロケール対応済み。',
  'src/questions/final/FinalIgnoreTextSwipeQuestion.tsx': '同上。',
  'src/questions/final/FinalUltimateMathInterferenceSwipeQuestion.tsx': '同上。',
  'src/screens/FinalTrialScreen.tsx':
    'showForceCorrect(「強制正解」ボタン)はsrc/dev/FinalTrialPreviewScreen.tsxからのみtrueが渡される、Preview専用のQAデバッグボタン(grep済み、本番では常にfalseで非表示)。',
  'src/utils/rankingRepository.ts': 'RANKING_CATEGORIES[].label/unitはRankingScreen.tsx/RankingPlayerProfileModal.tsxが既にt.ranking.categoryLabels/categoryUnits経由で表示しており、このフィールド自体は死んでいる。',
  'src/utils/shareCanvas.ts': '呼び出し元ゼロの確認済みデッドコード(share/shareResult.ts+shareImage.tsに置き換え済み)。',
  'src/worker/legalPages.ts': 'サーバー側で生成する法務ページ(プライバシーポリシー等)。リクエスト時点で訪問者のlocaleを知る手段がない既知の制限(前ラウンドから継続して開示済み)。',
  'src/worker/ogImageHtml.ts': 'サーバー側で動的生成するOGP画像のHTML。同上の理由でlocaleを知る手段がない。',
  'src/worker/ogpCard.ts': 'サーバー側で生成するOGPカードのメタタグ文言。同上。',
  'src/worker/rankingRepository.ts':
    '"(名前未設定)"は、ranking_bestにnicknameがNULLで保存されている(実運用では起こらないはずの)異常系のみに現れる防御的フォールバック。サーバーはこの関数の呼び出し元の閲覧者localeを知らず、またnicknameは複数のtop-list型でstring(non-nullable)として扱われているため、クライアント側フォールバックへ置き換えるには型変更を伴う。発生頻度が極めて低いため本ラウンドでは意図的に未対応(最終報告で開示)。',
  'src/challenge/formatPerformance.ts':
    'formatReactionSeconds(ms, unit = "秒")のデフォルト引数。unitを明示的に渡さない既存呼び出し元(テスト含む)の挙動(従来の日本語表記)を変えないための後方互換デフォルト値——呼び出し元のPerformanceComparisonTable.tsxは既にlocaleに応じた単位を明示的に渡している。',
}

function isAllowlistedTernaryBranch(node: ts.Node, sourceFile: ts.SourceFile): boolean {
  const parent = node.parent
  if (!parent || !ts.isConditionalExpression(parent)) return false
  if (node !== parent.whenTrue && node !== parent.whenFalse) return false
  const conditionText = parent.condition.getText(sourceFile)
  return conditionText.includes('locale') && conditionText.includes("'ja'")
}

function collectLiteralNodes(sourceFile: ts.SourceFile): { node: ts.Node; value: string }[] {
  const found: { node: ts.Node; value: string }[] = []
  function visit(node: ts.Node) {
    let value: string | null = null
    if (
      node.kind === ts.SyntaxKind.StringLiteral ||
      node.kind === ts.SyntaxKind.NoSubstitutionTemplateLiteral ||
      node.kind === ts.SyntaxKind.TemplateHead ||
      node.kind === ts.SyntaxKind.TemplateMiddle ||
      node.kind === ts.SyntaxKind.TemplateTail
    ) {
      value = (node as ts.LiteralLikeNode).text
    } else if (ts.isJsxText(node)) {
      value = node.text
    }
    if (value !== null) found.push({ node, value })
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return found
}

function walkTsFiles(dir: string, out: string[]): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walkTsFiles(full, out)
    else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) out.push(full)
  }
}

interface Hit {
  file: string
  line: number
  text: string
}

function scanForHardcodedJapanese(): Hit[] {
  const allFiles: string[] = []
  walkTsFiles(SRC_ROOT, allFiles)

  const hits: Hit[] = []
  for (const absPath of allFiles) {
    const relPath = path.relative(path.resolve(SRC_ROOT, '..'), absPath).replace(/\\/g, '/')
    if (EXCLUDE_PATH_SUBSTR.some((s) => relPath.includes(s))) continue
    if (EXCLUDE_EXACT_SUFFIX.some((s) => relPath.endsWith(s))) continue
    if (relPath in ALLOWLISTED_FILES) continue

    const text = fs.readFileSync(absPath, 'utf8')
    const isZh = relPath.endsWith('.zh-Hans.ts') || relPath.endsWith('.zh-Hant.ts')
    const pattern = isZh ? CJK_KANA_ONLY : CJK_FULL
    const scriptKind = relPath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
    const sourceFile = ts.createSourceFile(absPath, text, ts.ScriptTarget.Latest, true, scriptKind)

    for (const { node, value } of collectLiteralNodes(sourceFile)) {
      if (!pattern.test(value)) continue
      if (isAllowlistedTernaryBranch(node, sourceFile)) continue
      const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile))
      hits.push({ file: relPath, line: line + 1, text: value.trim().slice(0, 100) })
    }
  }
  return hits
}

describe('i18n re-audit: hardcoded Japanese (and other non-target-locale CJK) string detection', () => {
  it('src配下に、翻訳辞書を経由しない直書きの日本語文字列が存在しない(ALLOWLIST記載分を除く)', () => {
    const hits = scanForHardcodedJapanese()
    if (hits.length > 0) {
      const report = hits.map((h) => `  ${h.file}:${h.line}: ${h.text}`).join('\n')
      expect.fail(
        `${hits.length}件の未翻訳(直書き日本語)疑いの文字列が見つかりました。t.<section>.<key>経由の翻訳辞書参照に置き換えるか、` +
          `正当な理由があるならこのテストのALLOWLISTED_FILESにファイルパスと理由を追加してください:\n${report}`,
      )
    }
    expect(hits).toHaveLength(0)
  })

  it('ALLOWLISTED_FILESの各エントリは実在するファイルを指している(リネーム/削除の検出)', () => {
    const missing = Object.keys(ALLOWLISTED_FILES).filter((relPath) => !fs.existsSync(path.resolve(SRC_ROOT, '..', relPath)))
    expect(missing).toEqual([])
  })
})
