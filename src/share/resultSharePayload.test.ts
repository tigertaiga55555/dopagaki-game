import { describe, expect, it } from 'vitest'
import {
  buildEndlessSharePayload,
  buildRushSharePayload,
  decodeResultSharePayload,
  encodeResultSharePayload,
} from './resultSharePayload'

describe('resultSharePayload（item 61-66: X結果シェアのURLペイロード生成）', () => {
  it('DOPA RUSH: percentを含めてエンコード→デコードで完全に復元できる', () => {
    const payload = buildRushSharePayload(428, 'nonce-1')
    const encoded = encodeResultSharePayload(payload)
    expect(decodeResultSharePayload(encoded)).toEqual(payload)
  })

  it.each(['beginner', 'intermediate', 'advanced'] as const)('ENDLESS %s: 難易度＋STREAKを含めてエンコード→デコードで完全に復元できる', (difficulty) => {
    const payload = buildEndlessSharePayload(difficulty, 23, 'nonce-2')
    const encoded = encodeResultSharePayload(payload)
    expect(decodeResultSharePayload(encoded)).toEqual(payload)
  })

  it('同じスコア・同じ難易度でもnonceが違えば別のIDになる（別プレイは別結果として扱う）', () => {
    const a = encodeResultSharePayload(buildRushSharePayload(100, 'nonce-a'))
    const b = encodeResultSharePayload(buildRushSharePayload(100, 'nonce-b'))
    expect(a).not.toBe(b)
  })

  it('同じpayload（同じnonce込み）を2回エンコードすると常に同じIDになる（再シェアの判定が安定する）', () => {
    const payload = buildEndlessSharePayload('advanced', 23, 'same-nonce')
    expect(encodeResultSharePayload(payload)).toBe(encodeResultSharePayload(payload))
  })

  it('壊れた/改ざんされたIDはnullを返す（架空の結果をでっち上げて表示しない）', () => {
    expect(decodeResultSharePayload('not-a-valid-payload-at-all')).toBeNull()
    expect(decodeResultSharePayload('')).toBeNull()
  })

  it('URLセーフな文字だけで構成される（+/=を含まない）', () => {
    const encoded = encodeResultSharePayload(buildRushSharePayload(999999, 'x'.repeat(40)))
    expect(encoded).not.toMatch(/[+/=]/)
  })
})

describe('[多言語対応OGP追加ラウンド] localeの後方互換エンコード/デコード', () => {
  it('DOPA RUSH: locale込みでエンコード→デコードすると、localeも含めて完全に復元できる', () => {
    const payload = buildRushSharePayload(428, 'nonce-locale-1', 'en')
    const encoded = encodeResultSharePayload(payload)
    expect(decodeResultSharePayload(encoded)).toEqual(payload)
  })

  it.each(['ja', 'en', 'ko', 'zh-Hans', 'zh-Hant', 'es', 'pt', 'id'] as const)('ENDLESS: locale=%sでも往復できる', (locale) => {
    const payload = buildEndlessSharePayload('intermediate', 12, 'nonce-locale-2', locale)
    const encoded = encodeResultSharePayload(payload)
    expect(decodeResultSharePayload(encoded)).toEqual(payload)
  })

  it('[後方互換] このラウンド以前に発行済みの4パート形式（locale無し）のrush IDは、従来通りlocale=undefinedとしてデコードできる', () => {
    // toRaw相当を手動で組み立てる（旧バージョンのtoRawが生成していた形式そのもの）。
    const legacyEncoded = encodeURIComponentLikeBase64('1.r.428.legacy-nonce')
    const decoded = decodeResultSharePayload(legacyEncoded)
    expect(decoded).toEqual({ v: 1, mode: 'rush', percent: 428, nonce: 'legacy-nonce' })
  })

  it('[後方互換] このラウンド以前に発行済みの5パート形式（locale無し）のendless IDは、従来通りlocale=undefinedとしてデコードできる', () => {
    const legacyEncoded = encodeURIComponentLikeBase64('1.e.i.12.legacy-nonce-2')
    const decoded = decodeResultSharePayload(legacyEncoded)
    expect(decoded).toEqual({ v: 1, mode: 'endless', difficulty: 'intermediate', streak: 12, nonce: 'legacy-nonce-2' })
  })

  it('壊れた/未知のlocaleパートは、リンク全体を無効にせずlocale=undefinedへフォールバックする（偽装/改ざんでも結果自体は壊さない）', () => {
    const encoded = encodeURIComponentLikeBase64('1.r.428.nonce-3.xx-totally-fake')
    const decoded = decodeResultSharePayload(encoded)
    expect(decoded).toEqual({ v: 1, mode: 'rush', percent: 428, nonce: 'nonce-3' })
  })

  /** resultSharePayload.ts内部のtoBase64Urlと同じ変換（テストから直接rawを組み立てるためだけの複製）。 */
  function encodeURIComponentLikeBase64(raw: string): string {
    return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }
})
