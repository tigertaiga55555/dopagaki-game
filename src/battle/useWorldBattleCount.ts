import { useEffect, useState } from 'react'
import { fetchWorldBattleCount, type WorldBattleCountResponse } from './battleClient'

/**
 * [世界対戦リアルタイム参加人数ラウンド] GET /api/battles/world-countを一定間隔で
 * ポーリングする共有hook。WorldMatchingScreen.tsx（詳細3数値、5秒間隔）とTitleScreen.tsx
 * （合計のみ、8秒間隔——最も表示頻度が高い画面のため、少しだけ間隔を空けてリクエスト数を
 * 抑える）の両方から使う。通信失敗時・未取得の間はnullのまま——呼び出し元はnullの間、
 * 数字そのものを表示しない（架空の人数を表示しない、というユーザー指示）。
 */
export function useWorldBattleCount(intervalMs: number): WorldBattleCountResponse | null {
  const [count, setCount] = useState<WorldBattleCountResponse | null>(null)
  useEffect(() => {
    let cancelled = false
    const poll = () => {
      void fetchWorldBattleCount().then((result) => {
        if (!cancelled) setCount(result)
      })
    }
    poll()
    const interval = setInterval(poll, intervalMs)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return count
}
