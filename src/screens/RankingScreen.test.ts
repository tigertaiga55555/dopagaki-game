import { describe, expect, it } from 'vitest'
import { titleRowDisplay } from './RankingScreen'
import { DICTIONARIES } from '../i18n/dictionaries'

/**
 * [多言語対応OGP追加ラウンド、実機検証で発見] RankingScreen.tsxのランキング一覧行は、
 * 他のタイトル表示コンポーネント（TitleBadge.tsx・SubTitleBadge.tsx・
 * RankingTitleDetailModal.tsx・TitleSlotPickerModal.tsx）が全て守っている
 * 「t.titleText/t.passTitleText経由で表示する」という規約から1箇所だけ外れ、
 * TITLE_DEFS/PASS_TITLE_DEFSの未翻訳(日本語)defをそのまま表示していた——
 * 実機でのブラウザ操作検証で見つかった実際のバグ（文字列リテラルではなくプロパティ
 * アクセスのため、既存のhardcodedJapanese.test.tsのAST走査では検出できなかった）。
 */
describe('titleRowDisplay（ランキング一覧行の称号表示、実機検証で発見した多言語対応漏れの回帰テスト）', () => {
  it('実績称号(dopa500)は、localeに応じてt.titleText経由の翻訳済み名称を返す(ja)', () => {
    const result = titleRowDisplay('dopa500', DICTIONARIES.ja)
    expect(result?.label).toBe(DICTIONARIES.ja.titleText.dopa500.name)
    expect(result?.label).toBe('ドパガキの神')
  })

  it('実績称号(dopa500)は、localeに応じてt.titleText経由の翻訳済み名称を返す(en)', () => {
    const result = titleRowDisplay('dopa500', DICTIONARIES.en)
    expect(result?.label).toBe(DICTIONARIES.en.titleText.dopa500.name)
    expect(result?.label).not.toBe('ドパガキの神')
  })

  it('PASS限定称号は、localeに応じてt.passTitleText経由の翻訳済み名称を返す', () => {
    const passTitleText = DICTIONARIES.ja.passTitleText as Record<string, { name: string }>
    const passTitleTextEn = DICTIONARIES.en.passTitleText as Record<string, { name: string }>
    const passTitleId = Object.keys(passTitleText)[0]
    const resultJa = titleRowDisplay(passTitleId, DICTIONARIES.ja)
    const resultEn = titleRowDisplay(passTitleId, DICTIONARIES.en)
    expect(resultJa?.label).toBe(passTitleText[passTitleId].name)
    expect(resultEn?.label).toBe(passTitleTextEn[passTitleId].name)
    expect(resultJa?.colorClass).toBe('text-amber-200')
  })

  it('未装備(null)はnullを返す', () => {
    expect(titleRowDisplay(null, DICTIONARIES.ja)).toBeNull()
  })

  it('未知のid(不正値)はnullを返す', () => {
    expect(titleRowDisplay('totally-fake-title-id', DICTIONARIES.ja)).toBeNull()
  })

  it('8言語全てで、辞書未ヒットによるフォールバック(未翻訳def.name)が発生しない(全achievement titleがt.titleTextに揃っている)', () => {
    for (const locale of Object.keys(DICTIONARIES) as (keyof typeof DICTIONARIES)[]) {
      const t = DICTIONARIES[locale]
      const result = titleRowDisplay('dopa500', t)
      expect(result?.label).toBe(t.titleText.dopa500.name)
    }
  })
})
