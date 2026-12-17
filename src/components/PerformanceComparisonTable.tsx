import { formatAccuracyPercent, formatReactionSeconds } from '../challenge/formatPerformance'
import type { ChallengeDecidedBy, ChallengePerformance } from '../challenge/types'
import { useLocale } from '../i18n/LocaleContext'

interface Props {
  leftLabel: string
  left: ChallengePerformance
  rightLabel: string
  right: ChallengePerformance
  /** 勝敗を決めた比較項目。exactTie（全項目同値）も含む。 */
  decidedBy: ChallengeDecidedBy
  /** 呼び出し側が組み立てた理由文（視点・WIN/LOSE/DRAWの意味づけは呼び出し側の責務）。 */
  reasonText: string
  /**
   * Ver.6 Phase 8（通常Challengeの勝敗ルール更新）: 反応速度中央値の行を表示するか。
   * 省略時はtrue（Battle側の挙動を一切変えない）。通常Challenge
   * （ChallengeResultScreen）だけがfalseを渡し、勝敗判定から除外された反応速度を
   * 比較表からも隠す。
   */
  showReactionTime?: boolean
}

/**
 * Ver.6 Phase 6（1対1リアルタイム対戦）: Challenge（ChallengeResultScreen）・Battle
 * （BattleResultScreen）の両方が使う、2者間のDOPA%比較表。「同じ76%なのになぜ
 * 負けた？」が起きないよう、勝敗を決めた行だけを強調し、その下に理由文を必ず表示する。
 * WIN/LOSE/DRAW・host/challenger等の意味づけは一切持たず、2つのChallengePerformanceを
 * 並べて見せるだけの中立なプレゼンテーション層にする（Challengeの既存動作を壊さず、
 * Battleでも同じ比較ロジック・同じUIを再利用できるようにするための共通化）。
 */
export function PerformanceComparisonTable({ leftLabel, left, rightLabel, right, decidedBy, reasonText, showReactionTime = true }: Props) {
  const { t, locale } = useLocale()
  const reactionUnit = locale === 'ja' ? '秒' : 's'
  const rows: { key: ChallengeDecidedBy; label: string; leftValue: string; rightValue: string }[] = [
    { key: 'finalDopaPercent', label: t.challengeDecidedBy.labels.finalDopaPercent, leftValue: `${left.finalDopaPercent}%`, rightValue: `${right.finalDopaPercent}%` },
    { key: 'baseDopaPercent', label: t.challengeDecidedBy.labels.baseDopaPercent, leftValue: `${left.baseDopaPercent}%`, rightValue: `${right.baseDopaPercent}%` },
    { key: 'accuracy', label: t.challengeDecidedBy.labels.accuracy, leftValue: formatAccuracyPercent(left.accuracy), rightValue: formatAccuracyPercent(right.accuracy) },
    { key: 'maxCombo', label: t.challengeDecidedBy.labels.maxCombo, leftValue: `${left.maxCombo}`, rightValue: `${right.maxCombo}` },
    ...(showReactionTime
      ? [
          {
            key: 'medianCorrectReactionMs' as const,
            label: t.challengeDecidedBy.reactionMedianRowLabel,
            leftValue: formatReactionSeconds(left.medianCorrectReactionMs, reactionUnit),
            rightValue: formatReactionSeconds(right.medianCorrectReactionMs, reactionUnit),
          },
        ]
      : []),
  ]

  return (
    <div className="w-full max-w-xs space-y-3">
      <div className="overflow-hidden rounded-2xl bg-white/5">
        <div className="grid grid-cols-[1fr_auto_auto] gap-2 px-4 py-2 text-[10px] font-bold text-white/40">
          <span />
          <span className="text-right">{leftLabel}</span>
          <span className="text-right">{rightLabel}</span>
        </div>
        {rows.map((row) => {
          const isDecisive = decidedBy === row.key
          return (
            <div
              key={row.key}
              className={`grid grid-cols-[1fr_auto_auto] items-center gap-2 px-4 py-2 text-sm ${
                isDecisive ? 'border-y border-amber-300/50 bg-amber-400/10' : ''
              }`}
            >
              <span className={isDecisive ? 'font-bold text-amber-200' : 'text-white/60'}>{row.label}</span>
              <span className="text-right font-bold tabular-nums text-white">{row.leftValue}</span>
              <span className={`text-right font-bold tabular-nums ${isDecisive ? 'text-amber-300' : 'text-white'}`}>{row.rightValue}</span>
            </div>
          )
        })}
      </div>
      <p className="text-sm font-black text-amber-200">{reasonText}</p>
      <p className="text-center text-[9px] text-white/30">{t.challengeDecidedBy.baseDopaPercentNote}</p>
    </div>
  )
}
