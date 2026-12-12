import { localPlayerStatsRepository } from '../utils/playerStatsRepository'
import { migrateLegacyRankingBest } from './rankingClient'
import type { PlayerStats, RankingCategoryId } from '../types'

/**
 * [過去記録移行ラウンド] CEO指示「ランキング実装以前からプレイしていた既存ユーザーの過去の
 * 自己ベストもオンラインランキングに反映してほしい」への対応。既存のutils/migrations.ts
 * （Achievement遡及、完全に同期・冪等）とは意図的に別ファイルにした——あちらは
 * ネットワーク呼び出しを一切持たない前提で設計されているため、非同期の通信を伴う
 * この移行をそのまま混ぜると、既存の起動フロー・テストの前提を壊すリスクがある。
 *
 * サーバー側の不正対策（identity×category単位の生涯1回ロック等）はrankingRepository.ts
 * migrateLegacyBest()のコメントを参照。このファイルの責務は「どの記録を移行対象として
 * 送るか」の組み立てと、「全カテゴリの送信が成立したときだけ再試行フラグを立てる」という
 * クライアント側の再試行制御だけ。
 */
const ATTEMPTED_KEY = 'dopagaki:rankingLegacyMigrationAttemptedV1'

export interface LegacyMigrationCandidate {
  category: RankingCategoryId
  value: number
}

/**
 * [過去記録移行ラウンド] 世界対戦2カテゴリ(worldBattleWins/worldBattleMaxStreak)は対象外——
 * player_battle_statsを直接参照するため既にランキングへ反映済み(rankingRepository.ts
 * migrateLegacyBest()のコメント参照、呼んでも'unknown_category'で拒否される)。
 * value<=0(未プレイ)のカテゴリは候補から除外する——意味のない0件申告でロックを無駄に
 * 消費しない。pure関数として抽出し、.test.tsから直接テストできるようにしている
 * （このプロジェクトにReactコンポーネントのレンダリングテストは無く、.tsxから
 * importできるpure関数単位でテストする既存の方針に合わせた）。
 */
export function buildLegacyMigrationCandidates(stats: PlayerStats): LegacyMigrationCandidate[] {
  const candidates: LegacyMigrationCandidate[] = []
  if (stats.maxDopaPercent > 0) candidates.push({ category: 'maxDopaPercent', value: stats.maxDopaPercent })
  if (stats.endlessBeginnerBest > 0) candidates.push({ category: 'endlessBeginner', value: stats.endlessBeginnerBest })
  if (stats.endlessIntermediateBest > 0) candidates.push({ category: 'endlessIntermediate', value: stats.endlessIntermediateBest })
  if (stats.endlessAdvancedBest > 0) candidates.push({ category: 'endlessAdvanced', value: stats.endlessAdvancedBest })
  return candidates
}

function hasAttempted(): boolean {
  try {
    return localStorage.getItem(ATTEMPTED_KEY) === '1'
  } catch {
    return false
  }
}

function markAttempted(): void {
  try {
    localStorage.setItem(ATTEMPTED_KEY, '1')
  } catch {
    // localStorageが使えない環境では何もしない(次回起動時に再試行されるだけで安全)。
  }
}

/**
 * アプリ起動時に1回だけ呼ぶ(App.tsxの起動useEffect、getOrCreatePlayerId/runMigrationsOnce
 * と同じ並び)。既に試行済みフラグが立っていれば即座に何もしない。
 *
 * [再試行方針] 候補カテゴリ全ての送信がhandled:true(通信が成立した——サーバーからの
 * already_migrated/invalid_value等の業務上の拒否も含む)だった場合のみ、試行済みフラグを
 * 立てる。1つでも通信自体が失敗(オフライン等、handled:false)した場合はフラグを立てず、
 * 次回起動時に全カテゴリを丸ごと再試行する——サーバー側は冪等・権威的（1回成功済みの
 * カテゴリはidentity×category単位のロックで即座にalready_migratedを返すだけ）なため、
 * 再試行で二重登録にはならない。
 */
export async function migrateLegacyRankingBestsOnce(): Promise<void> {
  if (hasAttempted()) return

  const candidates = buildLegacyMigrationCandidates(localPlayerStatsRepository.getPlayerStats())
  if (candidates.length === 0) {
    markAttempted()
    return
  }

  let allHandled = true
  for (const candidate of candidates) {
    const result = await migrateLegacyRankingBest(candidate.category, candidate.value)
    if (!result.handled) allHandled = false
  }

  if (allHandled) markAttempted()
}
