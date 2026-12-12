import { afterEach, describe, expect, it } from 'vitest'
import { buildChallengeUrl, extractChallengeIdFromLocation, extractChallengeIdFromPath } from './url'

/**
 * 次フェーズ（iOS化ラウンド）: buildChallengeUrl()は内部でconfig/apiOrigin.ts経由に
 * なったが、Web（Capacitorのネイティブブリッジが存在しない環境）では
 * Capacitor.isNativePlatform()が常にfalseを返す（config/apiOrigin.test.tsで確認済み）ため、
 * window.location.originを使う既存の挙動は一切変わらない。ネイティブ分岐自体の網羅的な
 * テストはconfig/apiOrigin.test.tsに集約し、ここでは重複させない。
 */

/**
 * このプロジェクトのvitestはデフォルト（node環境、DOM無し）で動くため、windowは
 * 元々存在しない。url.tsが参照するwindow.locationだけを最小限のオブジェクトとして
 * グローバルに用意する（jsdom等は導入しない、既存方針どおり）。
 */
function setLocation(pathname: string, origin = 'https://ver6-dopagaki-game.tiger-taiga-55555.workers.dev') {
  ;(globalThis as unknown as { window: { location: { origin: string; pathname: string } } }).window = {
    location: { origin, pathname },
  }
}

describe('Challenge URL (Ver.6 Phase 5.2: Challenge share URL生成)', () => {
  afterEach(() => {
    setLocation('/')
  })

  it('buildChallengeUrl: 現在のorigin + /challenge/{id} を組み立てる', () => {
    setLocation('/')
    const url = buildChallengeUrl('abc-123')
    expect(url).toBe('https://ver6-dopagaki-game.tiger-taiga-55555.workers.dev/challenge/abc-123')
  })

  it('extractChallengeIdFromLocation: /challenge/{id} パスからidを取り出す', () => {
    setLocation('/challenge/abc-123')
    expect(extractChallengeIdFromLocation()).toBe('abc-123')
  })

  it('extractChallengeIdFromLocation: 末尾スラッシュがあっても正しく取り出す', () => {
    setLocation('/challenge/abc-123/')
    expect(extractChallengeIdFromLocation()).toBe('abc-123')
  })

  it('extractChallengeIdFromLocation: Challenge URLでなければnullを返す', () => {
    setLocation('/')
    expect(extractChallengeIdFromLocation()).toBeNull()
    setLocation('/profile')
    expect(extractChallengeIdFromLocation()).toBeNull()
  })

  it('extractChallengeIdFromLocation: URLエンコードされたidもデコードして返す', () => {
    setLocation('/challenge/' + encodeURIComponent('id with space'))
    expect(extractChallengeIdFromLocation()).toBe('id with space')
  })

  describe('[シェアリンクのアプリ誘導導線 完成ラウンド] extractChallengeIdFromPath(window.locationに依存しない純粋版)', () => {
    it('appUrlOpen(Universal Links)から渡される任意のURLのpathnameからも同じように取り出せる', () => {
      const pathname = new URL('https://dopagakigame.com/challenge/abc-123').pathname
      expect(extractChallengeIdFromPath(pathname)).toBe('abc-123')
    })

    it('Challenge URLでなければnull', () => {
      expect(extractChallengeIdFromPath('/')).toBeNull()
      expect(extractChallengeIdFromPath('/s/abc-123')).toBeNull()
    })
  })
})
