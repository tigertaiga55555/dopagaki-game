import { afterEach, describe, expect, it, vi } from 'vitest'
import { ENDLESS_DIFFICULTIES } from '../config/endlessConfig'
import { SUPPORTED_LOCALES } from '../i18n/localeCodes'
import { buildChallengeShareText, buildXShareText, shareResult, shareResultViaWebShare, type ShareResultInput } from './shareResult'

/**
 * 次フェーズ（ゲーム機能クローズラウンド、item 97-99）: 「結果を共有」
 * （shareResultViaWebShare）のユニットテスト。navigator.share自体はjsdom環境に無いため、
 * テストごとにグローバルnavigatorをモックして差し替える。
 */
describe('shareResultViaWebShare（item 97-99: OSの共有シートへ結果テキスト＋/s/:id URLを渡す）', () => {
  const originalNavigator = globalThis.navigator

  afterEach(() => {
    Object.defineProperty(globalThis, 'navigator', { value: originalNavigator, configurable: true })
    vi.restoreAllMocks()
  })

  it('navigator.shareがある環境: text＋urlを1本の文字列にまとめて渡して呼び出し、"shared"を返す（urlを別フィールドで渡すと共有先アプリがtextを無視することがある既知の問題を回避）', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(globalThis, 'navigator', { value: { share }, configurable: true })

    const outcome = await shareResultViaWebShare({ mode: 'rush', percent: 49, resultId: 'rid-1', shareUrl: 'https://example.com/s/rid-1', locale: 'ja' })

    expect(outcome).toBe('shared')
    // {text}だけの1オブジェクトで呼ばれる（urlは別フィールドとして渡さない）ことを、
    // 完全一致のtoHaveBeenCalledWithで保証する。
    expect(share).toHaveBeenCalledWith({ text: expect.stringContaining('49') })
    const [{ text: calledText }] = share.mock.calls[0]
    expect(calledText).toContain('https://example.com/s/rid-1')
  })

  it('ENDLESSのpayloadでも正しいmode別テキスト＋urlで呼び出す', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(globalThis, 'navigator', { value: { share }, configurable: true })

    await shareResultViaWebShare({ mode: 'endless', difficulty: 'advanced', streak: 23, resultId: 'rid-2', shareUrl: 'https://example.com/s/rid-2', locale: 'ja' })

    expect(share).toHaveBeenCalledWith({ text: expect.stringContaining('23') })
    const [{ text: calledText }] = share.mock.calls[0]
    expect(calledText).toContain('https://example.com/s/rid-2')
  })

  it('ユーザーが共有シートを自分でキャンセルした場合（AbortError）は"cancelled"を返す（トースト非表示の判断に使う）', async () => {
    const abortError = Object.assign(new Error('cancelled'), { name: 'AbortError' })
    const share = vi.fn().mockRejectedValue(abortError)
    Object.defineProperty(globalThis, 'navigator', { value: { share }, configurable: true })

    const outcome = await shareResultViaWebShare({ mode: 'rush', percent: 10, resultId: 'rid-3', shareUrl: 'https://example.com/s/rid-3', locale: 'ja' })

    expect(outcome).toBe('cancelled')
  })

  it('navigator.shareが無い環境: クリップボードへコピーして"copied"を返す（詰まらせない）', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText } }, configurable: true })

    const outcome = await shareResultViaWebShare({ mode: 'rush', percent: 10, resultId: 'rid-4', shareUrl: 'https://example.com/s/rid-4', locale: 'ja' })

    expect(outcome).toBe('copied')
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('https://example.com/s/rid-4'))
  })

  it('navigator.share・clipboardのどちらも無い/失敗する環境では"failed"を返す', async () => {
    Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true })

    const outcome = await shareResultViaWebShare({ mode: 'rush', percent: 10, resultId: 'rid-5', shareUrl: 'https://example.com/s/rid-5', locale: 'ja' })

    expect(outcome).toBe('failed')
  })
})

describe('buildXShareText（item 107, 110: DOPA TYPE名を必ず含める／「お前」表現を削除）', () => {
  it('DOPA RUSH: DOPA TYPE名（80-99%帯=野生型ドパガキ）を含み、「お前」は含まない', () => {
    const text = buildXShareText({ mode: 'rush', percent: 92, resultId: 'rid', shareUrl: 'https://example.com/s/rid', locale: 'ja' })
    expect(text).toContain('92％')
    expect(text).toContain('野生型ドパガキ')
    expect(text).not.toContain('お前')
    expect(text).toContain('あなたは')
  })

  it.each([
    [10, '理性残存型ドパガキ'],
    [300, '伝説のドパガキ'],
    [500, 'ドパガキの神'],
  ])('percent=%i → %sを含む', (percent, typeName) => {
    const text = buildXShareText({ mode: 'rush', percent, resultId: 'rid', shareUrl: 'https://example.com/s/rid', locale: 'ja' })
    expect(text).toContain(typeName)
  })

  it('ENDLESS: 「お前」を含まない（DOPA TYPEは追加しない、item 114で現状維持）', () => {
    const text = buildXShareText({ mode: 'endless', difficulty: 'beginner', streak: 5, resultId: 'rid', shareUrl: 'https://example.com/s/rid', locale: 'ja' })
    expect(text).not.toContain('お前')
    expect(text).not.toContain('型ドパガキ')
  })
})

/** 全8言語×全共有経路（X投稿・OSの共有・コピー・挑戦状）で、言語別のハッシュタグが1回だけ付くこと。 */
describe.each(SUPPORTED_LOCALES)('共有文のハッシュタグ（%s）', (locale) => {
  const originalNavigator = globalThis.navigator
  const originalWindow = globalThis.window
  const tags = locale === 'ja' ? '#ドパガキ #ドパガキゲーム' : '#DOPAGAME #Gaming'
  const shareUrl = 'https://example.com/s/rid'
  const inputs: ShareResultInput[] = [
    ...[50, 165, 500].map((percent) => ({ mode: 'rush' as const, percent, resultId: 'rid', shareUrl, locale })),
    ...ENDLESS_DIFFICULTIES.map((difficulty) => ({ mode: 'endless' as const, difficulty, streak: 7, resultId: 'rid', shareUrl, locale })),
  ]
  const expectTags = (text: string) => {
    expect(text.match(/#\S+/g)).toEqual(tags.split(' '))
    expect(text.split('\n')).toContain(tags)
  }

  afterEach(() => {
    Object.defineProperty(globalThis, 'navigator', { value: originalNavigator, configurable: true })
    Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true })
  })

  it('結果: X投稿（URLは別パラメータのまま）', () => {
    const open = vi.fn()
    Object.defineProperty(globalThis, 'window', { value: { open }, configurable: true })
    for (const input of inputs) {
      shareResult(input)
      const params = new URL(open.mock.lastCall![0]).searchParams
      expectTags(params.get('text')!)
      expect(params.get('url')).toBe(shareUrl)
    }
  })

  it('結果: OSの共有・コピー', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    const writeText = vi.fn().mockResolvedValue(undefined)
    for (const input of inputs) {
      Object.defineProperty(globalThis, 'navigator', { value: { share }, configurable: true })
      await shareResultViaWebShare(input)
      Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText } }, configurable: true })
      await shareResultViaWebShare(input)
      const shared = share.mock.lastCall![0].text as string
      expectTags(shared)
      expect(shared.endsWith(`\n${shareUrl}`)).toBe(true)
      expect(writeText.mock.lastCall![0]).toBe(shared)
    }
  })

  it('挑戦状: 全モード・ENDLESS全難易度', () => {
    const base = { creatorNickname: 'TESTER', creatorScore: 123 }
    for (const mode of ['normal', 'finalTrial', 'challenge500'] as const) {
      const text = buildChallengeShareText({ ...base, mode, conditions: { mode } }, locale)
      expectTags(text)
      expect(text).toContain('TESTER')
    }
    for (const endlessDifficulty of ENDLESS_DIFFICULTIES) {
      expectTags(buildChallengeShareText({ ...base, mode: 'endless', conditions: { mode: 'endless', endlessDifficulty } }, locale))
    }
  })
})
