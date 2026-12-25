import { REWARDED_AD_DAILY_CAP } from '../config/adPolicyConfig'
import { grantRewardedHeart } from './heartRepository'

/**
 * 次フェーズ（DOPA PASS基盤ラウンド）: リワード広告（無料ユーザーのみ、1日3回まで）の
 * 視聴回数管理。日付（ローカル日付、UTC日単位の簡易実装）が変わると自動的に0へ戻る。
 */
interface RewardedAdState {
  dateKey: string
  count: number
}

const REWARDED_AD_STATE_KEY = 'dopagaki:rewardedAdStateV1'

function dateKeyFor(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10)
}

function readState(now: number): RewardedAdState {
  const todayKey = dateKeyFor(now)
  try {
    const raw = localStorage.getItem(REWARDED_AD_STATE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RewardedAdState>
      if (parsed.dateKey === todayKey && typeof parsed.count === 'number') {
        return { dateKey: todayKey, count: parsed.count }
      }
    }
  } catch {
    // フォールスルーして初期値を返す。
  }
  return { dateKey: todayKey, count: 0 }
}

function writeState(state: RewardedAdState): void {
  try {
    localStorage.setItem(REWARDED_AD_STATE_KEY, JSON.stringify(state))
  } catch {
    // 致命的ではない。
  }
}

export function getRewardedAdViewsRemainingToday(now = Date.now()): number {
  return Math.max(0, REWARDED_AD_DAILY_CAP - readState(now).count)
}

export function canWatchRewardedAd(now = Date.now()): boolean {
  return getRewardedAdViewsRemainingToday(now) > 0
}

/** 視聴完了時に呼ぶ。即+1 Heart（heartRepository.grantRewardedHeart）＋本日の視聴回数を1進める。 */
export function recordRewardedAdViewed(now = Date.now()): number {
  const state = readState(now)
  writeState({ dateKey: state.dateKey, count: state.count + 1 })
  return grantRewardedHeart(now)
}

/**
 * [Phase11] 実AdMob SDK導入ラウンド: iOSネイティブの実広告視聴後専用。本日の視聴回数だけを
 * 1進め、Heartはここではgrantしない——実際の付与はGoogleのSSVを経てサーバー側で確定した
 * ことをads/adMobClient.tsのshowRewardedAdForHeart()自身が確認済みの上で、その内部で
 * 既にgrantRewardedHeart()を1回呼んでいる（第2回post-QA統合ラウンド P0-5で、サーバー側の
 * 絶対値をそのまま上書きする旧方式から、ローカルの値への+1デルタ方式へ変更——ゲームプレイ
 * 消費を一切知らないサーバー側カウンタの絶対値で上書きすると、「+1ではなく満タン回復した
 * ように見える」不具合があったため）。ここでもgrantRewardedHeart()を呼ぶと、二重付与に
 * なってしまう。
 */
export function recordRewardedAdViewedWithoutGrant(now = Date.now()): void {
  const state = readState(now)
  writeState({ dateKey: state.dateKey, count: state.count + 1 })
}
