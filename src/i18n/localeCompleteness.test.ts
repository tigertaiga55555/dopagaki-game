import { describe, expect, it } from 'vitest'
import { ja } from './locales/ja'
import { en } from './locales/en'
import { ko } from './locales/ko'
import { zhHans } from './locales/zh-Hans'
import { zhHant } from './locales/zh-Hant'
import { es } from './locales/es'
import { pt } from './locales/pt'
import { id } from './locales/id'
import type { Dictionary } from './dictionary'

/**
 * [多言語対応ラウンド、item 354] CEO指示「未翻訳キーの自動検出」の2段目の防御。
 *
 * 1段目はdictionary.ts自体のコメントが説明する通り、tsc --noEmit(各localeファイルが
 * Dictionary型を満たすことの構造的型チェック)がすでに担っている——キーの欠落や型の
 * 不一致はビルド時に必ず検出される。
 *
 * この実行時テストはそれを補強する2段目として、tscの型チェックが素通りしてしまう
 * 可能性がある2つの穴を塞ぐ:
 * 1. TitleId/PassTitleId等、types.tsで厳密なリテラルUnionではなく緩いstring別名に
 *    なっている値をキーにする辞書（titleText/achievementText等は実際には厳密な
 *    リテラルUnionキーを持つため既にtscで守られているが、将来似た構造の辞書が
 *    緩い型のまま追加された場合に備える）。
 *
 * 比較方法: ja(基準言語)を正とし、他7言語それぞれに対して再帰的にオブジェクトの
 * キー集合が完全一致すること（欠落キー・余剰キーが無いこと）、各リーフの型
 * （string/function/boolean/number）がjaと一致することを確認する。関数型の値は
 * 呼び出さない（引数の意味が言語ごとに違う可能性があるため、型一致の確認のみ）。
 *
 * 注意: 空文字列は「未翻訳の誤り」と「言語ごとの語順差で後置の文字列が本当に不要」
 * （例: 日本語「一番 {大きい} 数字を押せ」のexampleAfter=" 数字を押せ"に対し、
 * スペイン語/インドネシア語は形容詞の位置が違うため「Pulsa el número más {grande}」
 * のように名詞を先に置き、exampleAfter=""が文法的に正しい）の両方で起こり得るため、
 * このテストでは意図的にチェックしない——空文字列だけを機械的に検出すると、正しい
 * 翻訳を誤検出する。
 */
type LeafKind = 'string' | 'function' | 'number' | 'boolean' | 'object' | 'other'

function leafKind(value: unknown): LeafKind {
  if (typeof value === 'string') return 'string'
  if (typeof value === 'function') return 'function'
  if (typeof value === 'number') return 'number'
  if (typeof value === 'boolean') return 'boolean'
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) return 'object'
  return 'other'
}

function collectIssues(path: string, reference: unknown, candidate: unknown, issues: string[]): void {
  const refKind = leafKind(reference)
  const candKind = leafKind(candidate)

  if (refKind === 'object') {
    if (candKind !== 'object') {
      issues.push(`${path}: expected an object, got ${candKind}`)
      return
    }
    const refObj = reference as Record<string, unknown>
    const candObj = candidate as Record<string, unknown>
    const refKeys = new Set(Object.keys(refObj))
    const candKeys = new Set(Object.keys(candObj))
    for (const key of refKeys) {
      if (!candKeys.has(key)) issues.push(`${path}.${key}: missing key`)
    }
    for (const key of candKeys) {
      if (!refKeys.has(key)) issues.push(`${path}.${key}: unexpected extra key (not in ja)`)
    }
    for (const key of refKeys) {
      if (candKeys.has(key)) collectIssues(`${path}.${key}`, refObj[key], candObj[key], issues)
    }
    return
  }

  if (refKind !== candKind) {
    issues.push(`${path}: expected ${refKind}, got ${candKind}`)
  }
}

const LOCALES: Record<string, Dictionary> = { en, ko, 'zh-Hans': zhHans, 'zh-Hant': zhHant, es, pt, id }

describe('i18n locale completeness (runtime defense-in-depth, item 354)', () => {
  for (const [code, dict] of Object.entries(LOCALES)) {
    it(`${code} has the exact same key structure as ja`, () => {
      const issues: string[] = []
      collectIssues(code, ja as unknown, dict as unknown, issues)
      expect(issues).toEqual([])
    })
  }
})
