import { describe, expect, it } from 'vitest'
import { isAppDownloadCtaHiddenOnScreen } from './AppDownloadCta'
import type { ScreenName } from '../types'

/**
 * [公開後アップデートラウンド] Web版常設「アプリで遊ぶ」ボタンの表示/非表示ロジック。
 * 実際のDOM描画（ネイティブ判定・VITE_APP_STORE_URL未設定フォールバック）はこの
 * プロジェクトの慣習どおり390x844のE2E確認側で見る——ここでは「どの画面で隠すか」の
 * 純粋な判定だけを確定させる。
 */
describe('isAppDownloadCtaHiddenOnScreen', () => {
  it('プレイ中の画面（DOPA RUSH/ENDLESS/Challenge/世界対戦/フレンド対戦）では非表示', () => {
    const hiddenScreens: ScreenName[] = ['playing', 'endlessPlaying', 'challengePlaying', 'battleMatch', 'privateRoomMatch', 'privateEndlessMatch']
    for (const screen of hiddenScreens) {
      expect(isAppDownloadCtaHiddenOnScreen(screen)).toBe(true)
    }
  })

  it('結果画面・ホーム・メニュー系画面では表示する（既定で表示、非表示は明示リストのみ）', () => {
    const visibleScreens: ScreenName[] = [
      'title',
      'result',
      'endlessResult',
      'profile',
      'achievements',
      'ranking',
      'challengeResult',
      'challengeHistory',
      'battleHome',
      'battleWorldMatching',
      'privateRoomHome',
      'privateRoomLobby',
      'friendsHome',
      'passPaywall',
      'resultShareLanding',
    ]
    for (const screen of visibleScreens) {
      expect(isAppDownloadCtaHiddenOnScreen(screen)).toBe(false)
    }
  })
})
