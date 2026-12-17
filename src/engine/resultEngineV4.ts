import { NORMAL_TYPES, TYPE_THRESHOLDS, getOverdriveTitle } from '../config/resultTypesV4'
import { OVERDRIVE_CONFIG } from '../config/overdriveConfig'
import {
  checkDopaPercentAchievements,
  checkDopaTypeBandAchievements,
  checkChallenge500MissedFinalAchievement,
  checkGrindAchievements,
  checkNoMissAchievements,
} from '../utils/achievementStorage'
import { getBestPercent, getOfficialPlayCount, getPlayCount, incrementOfficialPlayCount, incrementPlayCount, updateBestPercent } from '../utils/storage'
import { computeMedian } from '../challenge/performance'
import type { Challenge500PerformanceStats } from './useChallenge500'
import type { Challenge500State } from './challenge500Engine'
import type { RushFinishPayload } from './useRushGame'
import type { FinalTrialFinishPayload } from './useFinalTrial'
import type { ChallengePerformance, ChallengeProblemSetItem } from '../challenge/types'
import type { CrimeRecordEntry, DopagakiTypeDef, FinalResultV4, PlayStats, QuestionTypeId, ResultCommentDescriptor } from '../types'

const SPEED_TYPES = new Set<QuestionTypeId>([
  'color',
  'oddOneOut',
  'maxNumber',
  'minNumber',
  'differentOne',
  'sameOne',
  'moreSide',
  'biggerShape',
  'simpleMath',
  'goWait',
  'skipWait',
  'spotChange',
  'clearNotifications',
  'sequenceTap',
  'findTarget',
  'flashSpot',
  'colorWord',
  'notifRush',
])

function computeSpeedStats(stats: PlayStats): { avgRatio: number; avgMs: number; count: number } {
  const samples = stats.reactionSamples.filter((s) => SPEED_TYPES.has(s.type))
  if (samples.length === 0) return { avgRatio: 1, avgMs: Infinity, count: 0 }
  const avgRatio = samples.reduce((sum, s) => sum + s.reactionMs / s.targetTimeMs, 0) / samples.length
  const avgMs = samples.reduce((sum, s) => sum + s.reactionMs, 0) / samples.length
  return { avgRatio, avgMs, count: samples.length }
}

function typeAccuracy(stats: PlayStats, type: QuestionTypeId): number | null {
  const entry = stats.typeStats[type]
  if (!entry || entry.total === 0) return null
  return entry.correct / entry.total
}

function determineType(finalPercent: number, overdriveActive: boolean, stats: PlayStats): DopagakiTypeDef {
  if (overdriveActive) return getOverdriveTitle(finalPercent)
  if (finalPercent >= 100) return NORMAL_TYPES.complete

  const accuracy = stats.totalAnswered > 0 ? stats.correctCount / stats.totalAnswered : 0
  const { avgRatio, avgMs, count } = computeSpeedStats(stats)
  const repeatTapAcc = typeAccuracy(stats, 'repeatTap')
  const repeatTapCount = stats.typeStats.repeatTap?.total ?? 0
  const swipeAcc = typeAccuracy(stats, 'swipe')
  const swipeCount = stats.typeStats.swipe?.total ?? 0
  const noPressFailRate = stats.noPressTotal > 0 ? stats.noPressFails / stats.noPressTotal : 0

  // 待てない型: 「押すな」を実際に何度も押した、またはGO/SKIPのフライングや指定回数オーバーが
  // 積み重なった場合。最も納得感のある判定なので最優先。
  const impulseEvents = stats.earlyPressCount + stats.overPressCount
  if (
    (stats.noPressTotal >= TYPE_THRESHOLDS.impatient.minNoPressTotal && noPressFailRate >= TYPE_THRESHOLDS.impatient.minFailRate) ||
    impulseEvents >= TYPE_THRESHOLDS.impatient.minImpulseEvents
  ) {
    return NORMAL_TYPES.impatient
  }
  // 刺激処理マシーン: サンプル数が十分な上で正答率・速度の両方が突出している場合のみ。
  if (
    count >= TYPE_THRESHOLDS.minSamplesForSpecialType &&
    accuracy >= TYPE_THRESHOLDS.machine.minAccuracy &&
    avgRatio <= TYPE_THRESHOLDS.machine.maxAvgRatio
  ) {
    return NORMAL_TYPES.machine
  }
  // 連打中毒型 / 高速フリック型: そのタイプの出題を複数回こなし、かつ高精度だった場合のみ。
  if (
    repeatTapCount >= TYPE_THRESHOLDS.repeatTap.minSamples &&
    repeatTapAcc !== null &&
    repeatTapAcc >= TYPE_THRESHOLDS.repeatTap.minAccuracy &&
    repeatTapAcc >= (swipeAcc ?? 0)
  ) {
    return NORMAL_TYPES.repeatTap
  }
  if (swipeCount >= TYPE_THRESHOLDS.swipe.minSamples && swipeAcc !== null && swipeAcc >= TYPE_THRESHOLDS.swipe.minAccuracy) {
    return NORMAL_TYPES.swipe
  }
  // 脳直高速処理型: 比率・絶対反応時間(ms)・正答率・サンプル数の4条件すべてを満たす場合のみ。
  if (
    count >= TYPE_THRESHOLDS.minSamplesForSpecialType &&
    avgRatio <= TYPE_THRESHOLDS.speed.maxAvgRatio &&
    avgMs <= TYPE_THRESHOLDS.speed.maxAvgReactionMs &&
    accuracy >= TYPE_THRESHOLDS.speed.minAccuracy
  ) {
    return NORMAL_TYPES.speed
  }
  if (finalPercent < TYPE_THRESHOLDS.noviceMaxPercent) return NORMAL_TYPES.novice
  return NORMAL_TYPES.balanced
}

function buildCrimeRecords(stats: PlayStats): CrimeRecordEntry[] {
  const candidates: { entry: CrimeRecordEntry; weight: number }[] = []

  if (stats.comboLostToNoPress > 0) {
    candidates.push({ entry: { kind: 'comboLostToNoPress', combo: stats.comboLostToNoPress }, weight: 90 })
  }
  if (stats.noPressTotal > 0 && stats.noPressFails > 0) {
    candidates.push({
      entry: { kind: 'noPressFails', total: stats.noPressTotal, fails: stats.noPressFails },
      weight: 70 + stats.noPressFails * 5,
    })
  }
  if (stats.maxTapsInOneSecond >= 4) {
    candidates.push({ entry: { kind: 'maxTapsInOneSecond', taps: stats.maxTapsInOneSecond }, weight: 30 + stats.maxTapsInOneSecond })
  }
  if (stats.fastestReactionMs !== null) {
    candidates.push({ entry: { kind: 'fastestReaction', ms: stats.fastestReactionMs }, weight: 40 })
  }
  if (stats.maxCombo >= 5) {
    candidates.push({ entry: { kind: 'maxCombo', combo: stats.maxCombo }, weight: 20 + stats.maxCombo })
  }
  if (stats.earlyPressCount > 0) {
    candidates.push({ entry: { kind: 'earlyPress', count: stats.earlyPressCount }, weight: 55 + stats.earlyPressCount * 6 })
  }
  if (stats.overPressCount > 0) {
    candidates.push({ entry: { kind: 'overPress', count: stats.overPressCount }, weight: 50 + stats.overPressCount * 5 })
  }
  if (stats.stopAt100Samples.length > 0) {
    const worst = stats.stopAt100Samples.reduce((a, b) => (b.diff > a.diff ? b : a))
    if (worst.diff > 0) candidates.push({ entry: { kind: 'stopAt100', stopped: worst.stopped }, weight: 30 + worst.diff })
  }
  if (stats.notificationClearSamples.length > 0) {
    const fastest = stats.notificationClearSamples.reduce((a, b) => (b.ms < a.ms ? b : a))
    candidates.push({ entry: { kind: 'notificationClearRed', count: fastest.count, ms: fastest.ms }, weight: 25 })
  }
  if (stats.sequenceTapSamples.length > 0) {
    const fastest = stats.sequenceTapSamples.reduce((a, b) => (b.ms < a.ms ? b : a))
    candidates.push({ entry: { kind: 'sequenceTap', ms: fastest.ms }, weight: 25 })
  }
  if (stats.findTargetSamples.length > 0) {
    const fastest = stats.findTargetSamples.reduce((a, b) => (b.ms < a.ms ? b : a))
    candidates.push({ entry: { kind: 'findTarget', icon: fastest.icon, ms: fastest.ms }, weight: 25 })
  }
  if (stats.releaseZoneOverMs.length > 0) {
    const worst = Math.max(...stats.releaseZoneOverMs)
    candidates.push({ entry: { kind: 'releaseZoneOver', ms: worst }, weight: 25 })
  }
  if (stats.shortVideoSamples.length > 0) {
    const fastest = stats.shortVideoSamples.reduce((a, b) => (b.ms < a.ms ? b : a))
    candidates.push({ entry: { kind: 'shortVideoSkip', ms: fastest.ms }, weight: 25 })
  }
  if (stats.colorWordFooledCount > 0) {
    candidates.push({ entry: { kind: 'colorWordFooled', count: stats.colorWordFooledCount }, weight: 45 + stats.colorWordFooledCount * 6 })
  }
  if (stats.notifRushSamples.length > 0) {
    const fastest = stats.notifRushSamples.reduce((a, b) => (b.ms < a.ms ? b : a))
    candidates.push({ entry: { kind: 'notifRush', count: fastest.count, ms: fastest.ms }, weight: 25 })
  }
  if (stats.rapidStopRedTaps > 0) {
    candidates.push({ entry: { kind: 'rapidStopRedTaps', count: stats.rapidStopRedTaps }, weight: 55 + stats.rapidStopRedTaps * 6 })
  }

  candidates.sort((a, b) => b.weight - a.weight)
  return candidates.slice(0, 2).map((c) => c.entry)
}

/**
 * [多言語化追加対応ラウンド] 閾値判定ロジック自体は変更せず、該当する文言パターンの
 * keyだけを返す(表示文字列化はengine/resultTextRender.ts renderResultComment()が
 * i18n辞書を使って行う)。
 */
function buildComment(percent: number): ResultCommentDescriptor {
  if (percent >= 99 && percent < 100) return { kind: 'nearMissOne' }
  if (percent >= 95 && percent < 99) return { kind: 'nearMissClose' }
  if (percent > 100) return { kind: 'over100' }
  if (percent >= 100) return { kind: 'exactly100' }
  if (percent >= 90) return { kind: 'great' }
  if (percent >= 75) return { kind: 'good' }
  if (percent >= 50) return { kind: 'okay' }
  return { kind: 'default' }
}

/**
 * Ver.5.0: FINAL DOPA TRIAL専用のコメント。120は「途中失敗」ではなく「これから挑む」トリガー値のため、trialsCleared=0（Q1で即MISS）でも「挑んだ」ことを称える文にする。
 * [多言語化追加対応ラウンド] 文言そのものはi18n辞書(resultComment)へ移した。ここでは
 * どのパターンかだけを返す。
 */
function buildFinalTrialComment(trialsCleared: number, cleared200: boolean): ResultCommentDescriptor {
  if (cleared200) return { kind: 'finalTrialCleared200' }
  if (trialsCleared === 0) return { kind: 'finalTrialZeroCleared' }
  return { kind: 'finalTrialProgress', trialsCleared }
}

/** Ver.6 Phase 1: 限界突破チャレンジ（200〜500%）専用のコメント。文言はi18n辞書(resultComment)へ移した。 */
function buildChallenge500Comment(state: Challenge500State): ResultCommentDescriptor {
  if (state.cleared) return { kind: 'challenge500Cleared' }
  if (state.floor >= 400) return { kind: 'challenge500Floor400' }
  if (state.floor >= 300) return { kind: 'challenge500Floor300' }
  return { kind: 'challenge500Floor200' }
}

/**
 * Ver.6 Phase 5.3（Challenge勝敗判定強化）: 通常プレイ（0〜120%）用のChallengePerformance。
 * 「通常獲得DOPA%」は、最終DOPA%の計算に使ったのと同じcap/round処理を
 * （rawPercentからPlayStats.bonusGainRawを除いた値に）適用して求める——
 * useRushGame.tsのfinishGame()と同じcap式（overdrive中かつ一度でもMISSしていれば119、
 * そうでなければ120、overdrive前なら100）をここでも使う。stats.missCount > 0は
 * hasEverMissedRefと等価（両方とも「MISSが一度でも発生したか」を表す既存の値）。
 * 正解した問題のreaction time一覧（stats.reactionSamples、既存の「最速反応」表示と
 * 同じNON_SPEED_TYPES除外済みの集合）の中央値をmedianCorrectReactionMsとする。
 */
function buildNormalChallengePerformance(payload: RushFinishPayload, finalPercent: number): ChallengePerformance {
  const { rawPercent, overdriveActive, stats } = payload
  const cap = overdriveActive ? (stats.missCount > 0 ? 119 : OVERDRIVE_CONFIG.maxPercent) : 100
  const baseDopaPercent = Math.max(0, Math.round(Math.min(cap, rawPercent - stats.bonusGainRaw)))
  return {
    finalDopaPercent: finalPercent,
    baseDopaPercent,
    accuracy: stats.totalAnswered > 0 ? stats.correctCount / stats.totalAnswered : 0,
    maxCombo: stats.maxCombo,
    medianCorrectReactionMs: computeMedian(stats.reactionSamples.map((s) => s.reactionMs)),
  }
}

/**
 * Ver.6 Phase 10（実績拡張ラウンド）: official（既定true、本番の単機プレイの挙動は不変）を
 * falseにすると、自己ベスト更新・playCount加算・DOPA%実績判定を一切行わない。
 *
 * 根本修正: このofficialフラグが存在する以前は、PlayScreen.tsxが replayQuestions の
 * 有無に関わらず常にこの関数を無条件に呼んでいたため、Challenge（mode='normal'の
 * リプレイ）・Battle（世界対戦・フレンド対戦の対局、どちらもPlayScreenをreplayQuestions
 * 付きで再利用する）の最中にも、本来「公式DOPA RUSHプレイ」だけに閉じるべき
 * incrementPlayCount/updateBestPercent/checkDopaPercentAchievementsが毎回発火していた
 * （Challengeに何度もリトライするだけでGrind実績やDOPA%実績を稼げてしまい、自己ベストも
 * リプレイのスコアで汚染されてしまう既存バグ）。呼び出し側（PlayScreen.tsx）は
 * replayQuestionsが無いとき（＝正真正銘の単機プレイ）だけofficial=trueを渡す。
 */
export function computeFinalResult(
  payload: RushFinishPayload,
  recordedProblemSet?: ChallengeProblemSetItem[],
  official = true,
): FinalResultV4 {
  const { finalPercent, overdriveActive, stats } = payload
  const type = determineType(finalPercent, overdriveActive, stats)
  const crimeRecords = buildCrimeRecords(stats)
  const comment = buildComment(finalPercent)

  const isFirstPlay = getPlayCount() === 0
  const bestBefore = getBestPercent()
  const isNewBest = official && updateBestPercent(finalPercent)
  const accuracy = stats.totalAnswered > 0 ? stats.correctCount / stats.totalAnswered : 0
  if (official) {
    incrementPlayCount()
    incrementOfficialPlayCount()
  }
  // Ver.6 Phase 5: DOPA%実績（100/120%はこの通常プレイ経路で到達しうる）の判定。
  // 300/400チェックポイント等の既存演出と競合しないよう、ここでは解除するだけで
  // 通知はしない——結果画面（ResultScreen.tsx）がnewlyUnlockedAchievementsをまとめて表示する。
  // Ver.6 Phase 10: ノーミス/完全体（DOPA%以上かつ正答率100%）・Grind（公式プレイ回数）も
  // 同じofficial経路でのみ判定する。
  const newlyUnlockedAchievements = official
    ? [
        ...checkDopaPercentAchievements(finalPercent),
        ...checkDopaTypeBandAchievements(finalPercent),
        ...checkNoMissAchievements(finalPercent, accuracy),
        ...checkGrindAchievements(getOfficialPlayCount()),
      ]
    : []

  return {
    percent: finalPercent,
    rawPercent: payload.rawPercent,
    overdriveActive,
    type,
    comment,
    crimeRecords,
    maxCombo: stats.maxCombo,
    fastestReactionMs: stats.fastestReactionMs,
    accuracy,
    isFirstPlay,
    isNewBest,
    bestPercent: isNewBest ? finalPercent : bestBefore,
    playCount: getPlayCount(),
    newlyUnlockedAchievements,
    // Ver.6 Phase 5.2（Challenge機能完成）: このプレイで実際に出題された問題列。
    // 結果画面の「挑戦状を送る」がこれをそのままChallengeのproblemSetとして送信する。
    recordedProblemSet: recordedProblemSet && recordedProblemSet.length > 0 ? recordedProblemSet : undefined,
    challengePerformance: buildNormalChallengePerformance(payload, finalPercent),
  }
}

/**
 * Ver.5.0: FINAL DOPA TRIAL（120%到達後）の結果を計算する。通常のcomputeFinalResult()とは
 * スコア域が完全に別（120〜200、rawScore式は使わない）なため専用関数として分離する。
 * statsは120%到達までにcomputeFinalResult側と同じPlayStatsを引き継いで使う
 * （犯行記録・最大COMBO・最速反応・正答率は通常プレイぶんの実績をそのまま表示する）。
 */
export function computeFinalTrialResult(
  payload: FinalTrialFinishPayload,
  stats: PlayStats,
  recordedProblemSet?: ChallengeProblemSetItem[],
  official = true,
): FinalResultV4 {
  const { finalPercent, trialsCleared, cleared200 } = payload
  const type = getOverdriveTitle(finalPercent)
  const crimeRecords = buildCrimeRecords(stats)
  const comment = buildFinalTrialComment(trialsCleared, cleared200)

  const isFirstPlay = getPlayCount() === 0
  const bestBefore = getBestPercent()
  const isNewBest = official && updateBestPercent(finalPercent)
  const accuracy = stats.totalAnswered > 0 ? stats.correctCount / stats.totalAnswered : 0
  if (official) {
    incrementPlayCount()
    incrementOfficialPlayCount()
  }
  // Ver.6 Phase 5: DOPA%実績（120/200%はこの経路で到達しうる）の判定。490 FINAL QUESTION・
  // 200% PERFECT CLEAR等の既存演出と競合しないよう、ここでは解除するだけで通知はしない。
  // Ver.6 Phase 10: official=false（Challenge/Battleのリプレイ経路）では一切解除しない。
  // ノーミス/完全体・Grindも同じofficial経路でのみ判定する。
  const newlyUnlockedAchievements = official
    ? [
        ...checkDopaPercentAchievements(finalPercent),
        ...checkDopaTypeBandAchievements(finalPercent),
        ...checkNoMissAchievements(finalPercent, accuracy),
        ...checkGrindAchievements(getOfficialPlayCount()),
      ]
    : []

  return {
    percent: finalPercent,
    rawPercent: finalPercent,
    overdriveActive: true,
    type,
    comment,
    crimeRecords,
    maxCombo: stats.maxCombo,
    fastestReactionMs: stats.fastestReactionMs,
    accuracy,
    isFirstPlay,
    isNewBest,
    bestPercent: isNewBest ? finalPercent : bestBefore,
    playCount: getPlayCount(),
    finalTrial: { trialsCleared, cleared200 },
    newlyUnlockedAchievements,
    recordedProblemSet: recordedProblemSet && recordedProblemSet.length > 0 ? recordedProblemSet : undefined,
    // Ver.6 Phase 5.3: FINAL DOPA TRIALにはボーナスタイム機構が存在しないため、
    // 通常獲得DOPA%＝最終DOPA%になる（推測ではなく、このゾーンのスコア式自体に
    // ボーナス加算の概念が無いことによる）。
    challengePerformance: {
      finalDopaPercent: finalPercent,
      baseDopaPercent: finalPercent,
      accuracy: payload.trialPerformance.accuracy,
      maxCombo: payload.trialPerformance.maxCombo,
      medianCorrectReactionMs: computeMedian(payload.trialPerformance.reactionMsList),
    },
  }
}

/**
 * Ver.6 Phase 1: 限界突破チャレンジ（200〜500%）の結果を計算する。200%到達時点の
 * FinalResultV4（baseResult、finalTrial情報を含む）をベースに、percent/type/comment/
 * bestPercent等をチャレンジの最終状態で上書きする。犯行記録・最大COMBO・最速反応・
 * 正答率は200%到達までの実績（baseResultのもの）をそのまま引き継ぎ表示する。
 *
 * persist（既定true、本番の挙動は不変）をfalseにすると自己ベストの読み取りのみ行い、
 * localStorageへの書き込み（updateBestPercent）を一切行わない。Preview専用のQA直接
 * ジャンプ機能（本物の200%到達を経ていない）が結果画面を確認する際、正式な自己ベストが
 * 書き換わってしまわないようにするためのフラグで、通常プレイの呼び出し元
 * （FinalTrialScreen.tsxの本番経路）は常に省略してtrue（既存動作）のまま呼ぶ。
 */
export function computeChallenge500Result(
  state: Challenge500State,
  baseResult: FinalResultV4,
  persist = true,
  recordedProblemSet?: ChallengeProblemSetItem[],
  performanceStats?: Challenge500PerformanceStats,
): FinalResultV4 {
  const finalPercent = state.percent
  const type = getOverdriveTitle(finalPercent)
  const comment = buildChallenge500Comment(state)

  const bestBefore = getBestPercent()
  const isNewBest = persist ? updateBestPercent(finalPercent) : false
  // Ver.6 Phase 5: 300/400/500%のDOPA%実績。persist=false（QAジャンプ）では自己ベストと
  // 同様に一切解除しない。baseResult（200%到達時点、120/200%の実績解除を含みうる）の
  // newlyUnlockedAchievementsに追記する形でまとめる——結果画面は最終的なFinalResultV4
  // 1つだけを見れば、このプレイで新しく解除された実績が全て分かる。
  const challenge500NewUnlocks = persist
    ? [...checkDopaPercentAchievements(finalPercent), ...checkDopaTypeBandAchievements(finalPercent)]
    : []
  // 次フェーズ（item 137-140、大型最終仕上げラウンド）: 旧DOPA 490（FINAL QUESTION到達）
  // 実績は削除した。代わりに、490%（FINAL QUESTION）に到達しながら不正解に終わり500%到達を
  // 逃した場合だけ解除するSECRET「全部水の泡」をここで判定する
  // （state.reached490 && state.ended && !state.cleared、engine/challenge500Engine.ts参照）。
  const missedFinal = state.reached490 && state.ended && !state.cleared
  const finalQuestionNewUnlocks = persist ? checkChallenge500MissedFinalAchievement(missedFinal) : []

  return {
    ...baseResult,
    percent: finalPercent,
    rawPercent: finalPercent,
    type,
    comment,
    isNewBest,
    bestPercent: isNewBest ? finalPercent : bestBefore,
    challenge500: { floor: state.floor, cleared: state.cleared },
    newlyUnlockedAchievements: [
      ...(baseResult.newlyUnlockedAchievements ?? []),
      ...challenge500NewUnlocks,
      ...finalQuestionNewUnlocks,
    ],
    // Ver.6 Phase 5.2: 500%チャレンジ自身の問題列で上書きする（baseResultが120/200%側の
    // problemSetを持っていても、「500%挑戦状」としてはこちらだけが正しいproblemSetのため）。
    recordedProblemSet: recordedProblemSet && recordedProblemSet.length > 0 ? recordedProblemSet : baseResult.recordedProblemSet,
    // Ver.6 Phase 5.3: 限界突破チャレンジ（200〜500%）にもボーナスタイム機構は存在しないため、
    // 通常獲得DOPA%＝最終DOPA%。performanceStatsが無い場合（呼び出し元が未対応の場合）は
    // challengePerformanceを持たせない（推測値で埋めない）。
    challengePerformance: performanceStats
      ? {
          finalDopaPercent: finalPercent,
          baseDopaPercent: finalPercent,
          accuracy: performanceStats.totalAnswered > 0 ? performanceStats.correctCount / performanceStats.totalAnswered : 0,
          maxCombo: performanceStats.maxCombo,
          medianCorrectReactionMs: computeMedian(performanceStats.reactionMsList),
        }
      : baseResult.challengePerformance,
  }
}
