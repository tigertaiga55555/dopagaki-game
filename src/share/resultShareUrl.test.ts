import { afterEach, describe, expect, it } from 'vitest'
import { buildResultShareUrl, extractResultShareIdFromLocation, extractResultShareIdFromPath } from './resultShareUrl'

/**
 * challenge/url.test.tsと同じ方針（node環境・DOM無し、window.locationだけ最小限用意する）。
 * buildResultShareUrl()は内部でconfig/apiOrigin.ts経由になったが、Capacitorのネイティブ
 * ブリッジが無いこのテスト環境では常にWeb扱いになる（config/apiOrigin.test.tsで確認済み）
 * ため、window.location.originを使う既存の挙動は変わらない。
 */
function setLocation(pathname: string, origin = 'https://ver6-dopagaki-game.tiger-taiga-55555.workers.dev') {
  ;(globalThis as unknown as { window: { location: { origin: string; pathname: string } } }).window = {
    location: { origin, pathname },
  }
}

describe('resultShareUrl（item 61-66: X結果シェアURL /s/:id）', () => {
  afterEach(() => {
    setLocation('/')
  })

  it('buildResultShareUrl: 現在のorigin + /s/{id} を組み立てる', () => {
    setLocation('/')
    expect(buildResultShareUrl('abc-123')).toBe('https://ver6-dopagaki-game.tiger-taiga-55555.workers.dev/s/abc-123')
  })

  it('/challenge/:idや/room/:codeとは別のパスである', () => {
    setLocation('/')
    expect(buildResultShareUrl('abc-123')).not.toContain('/challenge/')
    expect(buildResultShareUrl('abc-123')).not.toContain('/room/')
  })

  it('extractResultShareIdFromLocation: /s/{id} パスからidを取り出す', () => {
    setLocation('/s/abc-123')
    expect(extractResultShareIdFromLocation()).toBe('abc-123')
  })

  it('末尾スラッシュがあっても取り出せる', () => {
    setLocation('/s/abc-123/')
    expect(extractResultShareIdFromLocation()).toBe('abc-123')
  })

  it('/s/で始まらないパスはnull', () => {
    setLocation('/challenge/abc-123')
    expect(extractResultShareIdFromLocation()).toBeNull()
    setLocation('/')
    expect(extractResultShareIdFromLocation()).toBeNull()
  })

  describe('[シェアリンクのアプリ誘導導線 完成ラウンド] extractResultShareIdFromPath(window.locationに依存しない純粋版)', () => {
    it('appUrlOpen(Universal Links)から渡される任意のURLのpathnameからも同じように取り出せる', () => {
      const pathname = new URL('https://dopagakigame.com/s/abc-123').pathname
      expect(extractResultShareIdFromPath(pathname)).toBe('abc-123')
    })

    it('結果シェアURLでなければnull', () => {
      expect(extractResultShareIdFromPath('/')).toBeNull()
      expect(extractResultShareIdFromPath('/challenge/abc-123')).toBeNull()
    })
  })
})
