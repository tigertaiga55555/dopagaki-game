import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  DOPA_PASS_LAUNCH_CAMPAIGN_PRICE_YEN,
  DOPA_PASS_STANDARD_PRICE_YEN,
  LAUNCH_CAMPAIGN_DURATION_MS,
  daysRemainingInLaunchCampaign,
  getCurrentPassPrice,
  getEffectiveReleaseAtMs,
  isLaunchCampaignActive,
  qaSetReleaseAtOverrideMs,
} from './dopaPassConfig'

const RELEASE_ENV_KEY = 'VITE_DOPA_PASS_RELEASE_AT_ISO'

function setReleaseEnv(value: string): void {
  (import.meta.env as Record<string, string | undefined>)[RELEASE_ENV_KEY] = value
}

function clearReleaseEnv(): void {
  delete (import.meta.env as Record<string, string | undefined>)[RELEASE_ENV_KEY]
}

function installFakeLocalStorage(): void {
  const store = new Map<string, string>()
  globalThis.localStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => store.set(k, String(v)),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size
    },
  } as Storage
}

// 「十分遠い未来」であることの確認用: 2050年より後であればキャンペーン目的としては
// 実質「無限未来」とみなせる(センチネルの正確な年を本テストでは固定しない)。
const FAR_FUTURE_THRESHOLD_MS = new Date('2050-01-01T00:00:00Z').getTime()

const RELEASE_AT = 1_000_000_000_000
const ONE_DAY_MS = 24 * 60 * 60 * 1000

describe('dopaPassConfig (DOPA PASS基盤ラウンド)', () => {
  it('リリース前はキャンペーン非アクティブ・標準価格', () => {
    expect(isLaunchCampaignActive(RELEASE_AT - 1, RELEASE_AT)).toBe(false)
    expect(getCurrentPassPrice(RELEASE_AT - 1, RELEASE_AT)).toBe(DOPA_PASS_STANDARD_PRICE_YEN)
  })

  it('リリース直後〜29日目まではキャンペーン価格', () => {
    expect(isLaunchCampaignActive(RELEASE_AT, RELEASE_AT)).toBe(true)
    expect(getCurrentPassPrice(RELEASE_AT + 10 * ONE_DAY_MS, RELEASE_AT)).toBe(DOPA_PASS_LAUNCH_CAMPAIGN_PRICE_YEN)
  })

  it('30日経過後は標準価格へ戻る', () => {
    const after = RELEASE_AT + LAUNCH_CAMPAIGN_DURATION_MS
    expect(isLaunchCampaignActive(after, RELEASE_AT)).toBe(false)
    expect(getCurrentPassPrice(after, RELEASE_AT)).toBe(DOPA_PASS_STANDARD_PRICE_YEN)
  })

  it('daysRemainingInLaunchCampaign: キャンペーン外は常に0', () => {
    expect(daysRemainingInLaunchCampaign(RELEASE_AT - 1, RELEASE_AT)).toBe(0)
  })

  it('daysRemainingInLaunchCampaign: 残り時間は秒単位ではなく日数（切り上げ、最小1）', () => {
    const almostDone = RELEASE_AT + LAUNCH_CAMPAIGN_DURATION_MS - 1000
    expect(daysRemainingInLaunchCampaign(almostDone, RELEASE_AT)).toBe(1)
  })
})

describe('getEffectiveReleaseAtMs (Phase12: 実際の発売日が未確定の間は常に「発売前」で静止する)', () => {
  beforeEach(() => {
    installFakeLocalStorage()
  })

  afterEach(() => {
    clearReleaseEnv()
    qaSetReleaseAtOverrideMs(null)
  })

  it('VITE_DOPA_PASS_RELEASE_AT_ISO未設定: 十分遠い未来のセンチネルを返し、現在時刻ではキャンペーン非アクティブ', () => {
    clearReleaseEnv()
    const releaseAtMs = getEffectiveReleaseAtMs()
    expect(releaseAtMs).toBeGreaterThan(FAR_FUTURE_THRESHOLD_MS)
    expect(isLaunchCampaignActive(Date.now(), releaseAtMs)).toBe(false)
  })

  it('VITE_DOPA_PASS_RELEASE_AT_ISOに実際のISO日時を設定すると、その値を使う', () => {
    setReleaseEnv('2027-03-15T00:00:00+09:00')
    expect(getEffectiveReleaseAtMs()).toBe(new Date('2027-03-15T00:00:00+09:00').getTime())
  })

  it('VITE_DOPA_PASS_RELEASE_AT_ISOが不正な文字列の場合は安全なセンチネルへフォールバックする', () => {
    setReleaseEnv('not-a-valid-date')
    const releaseAtMs = getEffectiveReleaseAtMs()
    expect(releaseAtMs).toBeGreaterThan(FAR_FUTURE_THRESHOLD_MS)
  })

  it('QA上書き(qaSetReleaseAtOverrideMs)はenv変数より優先される', () => {
    setReleaseEnv('2027-03-15T00:00:00+09:00')
    qaSetReleaseAtOverrideMs(RELEASE_AT)
    expect(getEffectiveReleaseAtMs()).toBe(RELEASE_AT)
  })
})
