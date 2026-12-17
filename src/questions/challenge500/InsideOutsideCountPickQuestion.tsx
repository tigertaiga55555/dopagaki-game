import { useRef } from 'react'
import { SHAPE_IDS, SHAPE_LABELS, type ShapeId } from '../../components/ShapeIcon'
import { ShapeGroupButton, ShapeOptionsGrid, ShapeOptionsTwoColumns } from '../../components/ShapeOptionsLayout'
import { InversionPrompt, type PromptSegment } from '../../components/InversionPrompt'
import { axisWordForSlot, oppositeSlot, pickAxisSlot, type AxisSlot } from '../../engine/inversion/words'
import { pick, pickExcluding, randInt, shuffle } from '../../engine/random'
import { useLocale } from '../../i18n/LocaleContext'
import { useInputGateReady } from '../useInputGateReady'
import { pickInversionCount } from './inversionPicker'
import type { Challenge500QuestionComponentProps, Challenge500QuestionModule, Challenge500Tier } from './types'

interface Group {
  id: number
  zone: 'inside' | 'outside'
  icons: ShapeId[]
  targetCount?: number
}

type Slot = 'count' | 'zone'

/**
 * Ver.6 Phase 1（再設計版）: 下線反転ギミックのテンプレート5（内側/外側グループの個数比較）。
 * ShapeCountPickQuestionの「左右」をinsideOutside軸に置き換えた変種——軸が変わると
 * 判断の種類も変わる（左右は水平位置、内側/外側は入れ子構造の判断）ため、見た目が似ていても
 * 別の「系統」として扱う。
 *
 * ・tier1（200〜299%）：反転候補は「多い/少ない」の1箇所のみ。
 * ・tier2（300〜399%）：位置条件「内側/外側」を追加し、反転候補は最大2箇所。
 * ・tier3（400〜499%）：反転しない通常条件「○の図形だけを数えて」を常に追加する。
 *
 * 内側ゾーンは画面中央の枠内、外側ゾーンはその枠を囲む周囲に配置して視覚的に区別する
 * （色には依存しない——枠線の有無という形で示す）。各ゾーン内のグループ個数は、
 * 比較が行われる範囲の中で必ず重複しないよう構造的に生成する。
 *
 * [多言語対応ラウンド] manyFew軸・insideOutside軸の実際の単語はWorld Battle等での対戦同期
 * のため、generate()内ではlocaleに依存しない「スロット(a/b)」だけで決定する
 * (manyFew: a=多い側, b=少ない側／insideOutside: a=内側, b=外側 — INVERSION_PAIRS_*参照)。
 * 実際の表示語・文言はComponent側でuseLocale()のlocaleを使って解決する。
 */
function buildGroups(tier: Challenge500Tier): { groups: Group[]; targetShape?: ShapeId } {
  if (tier === 1) {
    const shape = pick(SHAPE_IDS)
    const counts = shuffle([2, 3, 4, 5, 6]).slice(0, 4)
    return { groups: counts.map((n, id) => ({ id, zone: 'inside' as const, icons: Array(n).fill(shape) })) }
  }
  const shape = tier === 2 ? pick(SHAPE_IDS) : undefined
  const targetShape = tier === 3 ? pick(SHAPE_IDS) : undefined
  const insideCounts = shuffle([1, 2, 3, 4, 5]).slice(0, 3)
  const outsideCounts = shuffle([1, 2, 3, 4, 5]).slice(0, 3)

  function buildZoneGroups(counts: number[], zone: 'inside' | 'outside', idOffset: number): Group[] {
    return counts.map((n, i) => {
      if (tier === 2) return { id: idOffset + i, zone, icons: Array(n).fill(shape) }
      const distractorCount = randInt(1, 3)
      const icons = shuffle([
        ...Array(n).fill(targetShape),
        ...Array.from({ length: distractorCount }, () => pickExcluding(SHAPE_IDS, targetShape)),
      ])
      return { id: idOffset + i, zone, icons, targetCount: n }
    })
  }
  const groups = [...buildZoneGroups(insideCounts, 'inside', 0), ...buildZoneGroups(outsideCounts, 'outside', 3)]
  return { groups, targetShape }
}

function generate(tier: Challenge500Tier) {
  const { groups, targetShape } = buildGroups(tier)
  const slots: Slot[] = tier === 1 ? ['count'] : ['count', 'zone']
  const maxSlots = slots.length as 1 | 2
  const invertCount = pickInversionCount(tier, maxSlots)
  const invertedSlots = new Set(shuffle(slots).slice(0, invertCount))

  const countShownSlot = pickAxisSlot()
  const countInverted = invertedSlots.has('count')
  const countEffectiveSlot = countInverted ? oppositeSlot(countShownSlot) : countShownSlot
  const wantMost = countEffectiveSlot === 'a'

  let zoneShownSlot: AxisSlot | null = null
  let effectiveZone: 'inside' | 'outside' | null = null
  let zoneInverted = false
  if (tier >= 2) {
    zoneShownSlot = pickAxisSlot()
    zoneInverted = invertedSlots.has('zone')
    const zoneEffectiveSlot = zoneInverted ? oppositeSlot(zoneShownSlot) : zoneShownSlot
    effectiveZone = zoneEffectiveSlot === 'a' ? 'inside' : 'outside'
  }

  let pool = groups
  if (effectiveZone) pool = pool.filter((g) => g.zone === effectiveZone)

  function countOf(g: Group) {
    return tier === 3 ? g.targetCount! : g.icons.length
  }

  const target = wantMost ? Math.max(...pool.map(countOf)) : Math.min(...pool.map(countOf))
  const targetId = pool.find((g) => countOf(g) === target)!.id

  return { groups: shuffle(groups), targetId, targetShape, countShownSlot, countInverted, zoneShownSlot, zoneInverted }
}

function Component({ spec, onResult }: Challenge500QuestionComponentProps) {
  const { groups, targetId, targetShape, countShownSlot, countInverted, zoneShownSlot, zoneInverted } = spec.data as {
    groups: Group[]
    targetId: number
    targetShape?: ShapeId
    countShownSlot: AxisSlot
    countInverted: boolean
    zoneShownSlot: AxisSlot | null
    zoneInverted: boolean
  }
  const { t, locale } = useLocale()
  const dict = t.questionTextC500.insideOutsideCountPick
  const countWord = axisWordForSlot('manyFew', countShownSlot, locale)
  const segments: PromptSegment[] = []
  if (targetShape) segments.push({ text: `${SHAPE_LABELS[targetShape]}${dict.onlyCountSuffix}`, inverted: false })
  if (zoneShownSlot) {
    const zoneWord = axisWordForSlot('insideOutside', zoneShownSlot, locale)
    segments.push({ text: zoneWord, inverted: zoneInverted }, { text: dict.zoneSuffix, inverted: false })
  }
  segments.push(
    { text: dict.mostPrefix, inverted: false },
    { text: countWord, inverted: countInverted },
    { text: dict.mostSuffix, inverted: false },
  )

  const doneRef = useRef(false)
  const ready = useInputGateReady()
  const insideGroups = groups.filter((g) => g.zone === 'inside')
  const outsideGroups = groups.filter((g) => g.zone === 'outside')

  function finish(correct: boolean) {
    if (doneRef.current) return
    doneRef.current = true
    onResult({ correct })
  }

  function renderGroup(g: Group) {
    return <ShapeGroupButton key={g.id} icons={g.icons} onPointerDown={() => ready && finish(g.id === targetId)} />
  }

  const hasZones = outsideGroups.length > 0
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-6 px-4 py-4 text-center select-none">
      <InversionPrompt segments={segments} />
      {hasZones ? (
        <ShapeOptionsTwoColumns
          left={outsideGroups.map(renderGroup)}
          right={
            <div className="flex flex-col items-center gap-2.5 rounded-2xl border-2 border-dashed border-white/40 p-2">
              {insideGroups.map(renderGroup)}
            </div>
          }
        />
      ) : (
        <ShapeOptionsGrid columns={2}>{insideGroups.map(renderGroup)}</ShapeOptionsGrid>
      )}
    </div>
  )
}

export const InsideOutsideCountPickChallenge500Module: Challenge500QuestionModule = {
  id: 'challenge500InsideOutsideCountPick',
  generate,
  Component,
}
