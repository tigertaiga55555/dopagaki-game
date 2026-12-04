import { beforeEach, describe, expect, it } from 'vitest'
import { addPendingAdRewardSession, getPendingAdRewardSessionIds, removePendingAdRewardSession } from './pendingAdRewardSessions'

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

const T0 = Date.UTC(2026, 0, 1, 12, 0, 0)

describe('pendingAdRewardSessions', () => {
  beforeEach(() => {
    installFakeLocalStorage()
  })

  it('starts empty', () => {
    expect(getPendingAdRewardSessionIds(T0)).toEqual([])
  })

  it('remembers a session added after polling timed out', () => {
    addPendingAdRewardSession('session-1', T0)
    expect(getPendingAdRewardSessionIds(T0)).toEqual(['session-1'])
  })

  it('does not duplicate the same session_id added twice', () => {
    addPendingAdRewardSession('session-1', T0)
    addPendingAdRewardSession('session-1', T0 + 1000)
    expect(getPendingAdRewardSessionIds(T0)).toEqual(['session-1'])
  })

  it('keeps multiple independent sessions', () => {
    addPendingAdRewardSession('session-1', T0)
    addPendingAdRewardSession('session-2', T0)
    expect(getPendingAdRewardSessionIds(T0).sort()).toEqual(['session-1', 'session-2'])
  })

  it('removes a session once it has been resolved (granted or not_found)', () => {
    addPendingAdRewardSession('session-1', T0)
    addPendingAdRewardSession('session-2', T0)
    removePendingAdRewardSession('session-1')
    expect(getPendingAdRewardSessionIds(T0)).toEqual(['session-2'])
  })

  it('removing an unknown session_id is a harmless no-op', () => {
    addPendingAdRewardSession('session-1', T0)
    removePendingAdRewardSession('never-added')
    expect(getPendingAdRewardSessionIds(T0)).toEqual(['session-1'])
  })

  it('drops entries older than 48 hours (SSV that never arrives should not be retried forever)', () => {
    addPendingAdRewardSession('old-session', T0)
    const justUnder48h = T0 + 48 * 60 * 60 * 1000 - 1
    const justOver48h = T0 + 48 * 60 * 60 * 1000 + 1
    expect(getPendingAdRewardSessionIds(justUnder48h)).toEqual(['old-session'])
    expect(getPendingAdRewardSessionIds(justOver48h)).toEqual([])
  })

  it('corrupted storage contents are treated as empty rather than throwing', () => {
    localStorage.setItem('dopagaki:pendingAdRewardSessionsV1', '{not valid json')
    expect(getPendingAdRewardSessionIds(T0)).toEqual([])
  })
})
