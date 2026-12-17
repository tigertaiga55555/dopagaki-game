import { qaLocalEntitlementRepository } from '../payment/entitlementRepository'
import { createAdPolicyState, markInterstitialShown, recordEligiblePlay, shouldShowInterstitial, type AdPolicyState } from './adPolicyEngine'

/**
 * 次フェーズ（DOPA PASS基盤ラウンド）: adPolicyEngine.ts（純粋関数）のlocalStorageラッパー。
 * utils/heartRepository.tsと同じ方針。
 *
 * [Phase11] 独立レビューで発見された問題への対応: このファイルはAD_FREE
 * entitlementを一切見ておらず、呼び出し元（App.tsx・BattleMatchScreen.tsx）側にも
 * PASS所有者をスキップするガードが無かった——DOPA PASS所有者（広告非表示のはず）の
 * プレイでもeligiblePlayCountが蓄積し、しきい値到達時にはインタースティシャルが
 * 実際に表示されてしまっていた。CEOの既存決定（PASS所有者は広告非表示）を壊す
 * バグであり、仕様変更ではなく修正として、呼び出し元を増やさずこの1ファイルだけに
 * AD_FREEチェックを集約する。
 */
const AD_POLICY_STATE_KEY = 'dopagaki:adPolicyStateV1'

function readState(): AdPolicyState {
  try {
    const raw = localStorage.getItem(AD_POLICY_STATE_KEY)
    if (!raw) return createAdPolicyState()
    const parsed = JSON.parse(raw) as Partial<AdPolicyState>
    if (typeof parsed.eligiblePlayCount !== 'number') return createAdPolicyState()
    return { eligiblePlayCount: parsed.eligiblePlayCount, lastInterstitialShownAt: parsed.lastInterstitialShownAt ?? null }
  } catch {
    return createAdPolicyState()
  }
}

function writeState(state: AdPolicyState): void {
  try {
    localStorage.setItem(AD_POLICY_STATE_KEY, JSON.stringify(state))
  } catch {
    // 致命的ではない。
  }
}

/** DOPA RUSH/ENDLESS/World Battleの完了時だけ呼ぶ（Challenge・ENDLESS Challenge・PRIVATE ROOMでは呼ばない）。AD_FREE所有者はカウントしない。 */
export function recordEligiblePlayCompleted(): void {
  if (qaLocalEntitlementRepository.hasEntitlement('AD_FREE')) return
  writeState(recordEligiblePlay(readState()))
}

/**
 * trueを返す場合、呼び出し側は必ずこの呼び出しと同じタイミングでインタースティシャルを
 * 表示する責任を持つ——true判定と同時にここでmarkInterstitialShownも適用済みにする
 * （二重発火を防ぐため、判定と消費を1つの操作として扱う）。AD_FREE所有者には常にfalse
 * （recordEligiblePlayCompletedがそもそも蓄積させないため通常はここに来ないが、
 * 購入直後等でカウンターが既に残っている場合への保険として二重にガードする）。
 */
export function checkAndConsumeInterstitial(now = Date.now()): boolean {
  if (qaLocalEntitlementRepository.hasEntitlement('AD_FREE')) return false
  const state = readState()
  if (!shouldShowInterstitial(state, now)) return false
  writeState(markInterstitialShown(state, now))
  return true
}
