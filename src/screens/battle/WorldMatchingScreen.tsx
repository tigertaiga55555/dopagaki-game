import { useEffect, useRef, useState } from 'react'
import { BackButton } from '../../components/BackButton'
import { connectToWorldQueue, type BattleSocket } from '../../battle/battleClient'
import { useWorldBattleCount } from '../../battle/useWorldBattleCount'
import { trackBattleMatchmakingCancel, trackBattleMatchmakingStart, trackBattleMatchmakingTimeout } from '../../utils/analytics'
import { useLocale } from '../../i18n/LocaleContext'
import { sfx } from '../../utils/sound'
import type { BattleOpponentProfile } from '../../battle/types'

interface Props {
  playerId: string
  profile: BattleOpponentProfile
  onBack: () => void
  onMatchFound: (matchId: string, opponent: BattleOpponentProfile) => void
}

type State = 'connecting' | 'matching' | 'timeout'

/**
 * Ver.6 Phase 6（1対1リアルタイム対戦）: 世界対戦のマッチング画面。
 * 待機時間（15秒）の判定は必ずサーバー（Matchmaker Durable Object）側で行い、
 * クライアントは単にqueue_timeoutメッセージを待つだけにする（client/server間のタイマー
 * ズレを作らない）。待機中のキャンセルは敗北扱いにしない（cancel_world_queueを送るだけ）。
 */
export function WorldMatchingScreen({ playerId, profile, onBack, onMatchFound }: Props) {
  const [state, setState] = useState<State>('connecting')
  const [retryKey, setRetryKey] = useState(0)
  const socketRef = useRef<BattleSocket | null>(null)
  const battleCount = useWorldBattleCount(5000)
  const { t } = useLocale()

  useEffect(() => {
    setState('connecting')
    trackBattleMatchmakingStart()
    const socket = connectToWorldQueue(
      playerId,
      profile,
      (msg) => {
        if (msg.type === 'queue_joined') setState('matching')
        if (msg.type === 'match_found') onMatchFound(msg.matchId, msg.opponent)
        if (msg.type === 'queue_timeout') {
          trackBattleMatchmakingTimeout()
          setState('timeout')
        }
      },
      () => {},
    )
    socketRef.current = socket
    socket.send({ v: 1, type: 'join_world_queue' })
    return () => socket.close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryKey])

  function handleCancel() {
    trackBattleMatchmakingCancel()
    socketRef.current?.send({ v: 1, type: 'cancel_world_queue' })
    onBack()
  }

  if (state === 'timeout') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
        <p className="text-base font-bold text-white/70">{t.battleShared.matchNotFoundLabel}</p>
        <div className="flex w-full max-w-xs flex-col gap-3">
          <button
            onClick={() => {
              sfx.uiTap()
              setRetryKey((k) => k + 1)
            }}
            className="w-full rounded-2xl bg-gradient-to-b from-rose-500 to-red-700 py-4 text-base font-black tracking-widest text-white active:scale-95"
          >
            {t.battleShared.searchAgainButton}
          </button>
          <button
            onClick={() => {
              sfx.navBack()
              onBack()
            }}
            className="w-full rounded-2xl bg-white/10 py-3 text-sm font-bold text-white active:scale-95"
          >
            {t.profile.cancelButton}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-black">
      <BackButton onBack={handleCancel} label={t.profile.cancelButton} />
      <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="h-16 w-16 animate-spin rounded-full border-4 border-rose-400/60 border-t-transparent" />
        <p className="text-lg font-black tracking-widest text-white/90">
          {state === 'connecting' ? t.battleShared.connectingLabel : 'MATCHING...'}
        </p>
        <p className="text-xs text-white/40">{t.battleShared.searchingOpponentLabel}</p>
        {/* 次フェーズ（item 81）: 世界対戦はNORMAL（DOPA RUSH）ルール専用であることを小さく明示する。 */}
        <p className="text-[10px] font-bold tracking-widest text-white/25">{t.battleHome.worldBattleRuleLabel}</p>

        {/* [世界対戦リアルタイム参加人数ラウンド] 通信失敗時・未取得の間はbattleCountがnullのまま
            ——架空の人数を表示しないため、この間はパネル自体を出さない。 */}
        {battleCount && (
          <div className="grid w-full max-w-xs grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5">
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-base font-black tabular-nums text-white">{battleCount.total}</span>
              <span className="text-[9px] font-bold text-white/40">{t.battleShared.participatingLabel}</span>
            </div>
            <div className="flex flex-col items-center gap-0.5 border-x border-white/10">
              <span className="text-base font-black tabular-nums text-white">{battleCount.matching}</span>
              <span className="text-[9px] font-bold text-white/40">{t.battleShared.matchingLabel}</span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-base font-black tabular-nums text-white">{battleCount.inBattle}</span>
              <span className="text-[9px] font-bold text-white/40">{t.battleShared.inBattleLabel}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
