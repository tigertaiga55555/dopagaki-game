import { authFetch } from '../auth/deviceAuthClient'
import { getApiOrigin } from '../config/apiOrigin'
import { getProfile } from '../utils/profileStorage'
import type { RankingCategoryId } from '../types'

/**
 * [オンラインランキング正式実装] worker/rankingRepository.tsのAPIを叩くだけの薄いクライアント。
 * 失敗しても画面には何も出さない経路（startRun/submitRun）と、画面が明示的にハンドリングする
 * 経路（fetchTop/fetchMyRank、通信失敗時はok:falseを返す）の両方を持つ。
 */
export interface RankingEntryDto {
  rank: number
  identityKey: string
  value: number
  /** [多言語化追加対応ラウンド] 低頻度の異常系(プロフィール未作成)でnullになりうる。表示側がlocale別フォールバックを当てる。 */
  nickname: string | null
  avatarJson: string
  equippedTitleId: string | null
  /** [ランキング×プロフィール連携ラウンド] DOPA PASS所有者のアイコンを金枠で囲むためのフラグ。 */
  hasDopaPass: boolean
  /** [国・地域設定ラウンド] 自己申告のISO 3166-1 alpha-2コード。未設定はnull。 */
  countryCode: string | null
  achievedAt: number
}

export async function fetchRankingTop(category: RankingCategoryId): Promise<{ ok: true; entries: RankingEntryDto[] } | { ok: false }> {
  try {
    const res = await fetch(`${getApiOrigin()}/api/ranking/top?category=${encodeURIComponent(category)}`)
    if (!res.ok) return { ok: false }
    const body = (await res.json()) as { ok: boolean; entries?: RankingEntryDto[] }
    if (!body.ok || !body.entries) return { ok: false }
    return { ok: true, entries: body.entries }
  } catch {
    return { ok: false }
  }
}

export interface MyRankingDto {
  value: number | null
  rank: number | null
}

/**
 * [ランキング×プロフィール連携ラウンド2] GET /api/ranking/profileのレスポンス。
 * categoriesは6カテゴリ全てのキーを持つ（未プレイのカテゴリはvalue/rankともnull）。
 */
export interface RankingProfileDto {
  nickname: string | null
  avatarJson: string | null
  equippedTitleId: string | null
  /** [称号3つ表示ラウンド] サブ1/サブ2。hasDopaPassがfalseの間は常に[null, null]（サーバー側で検証済み）。 */
  subTitleIds: [string | null, string | null]
  hasDopaPass: boolean
  /** [国・地域設定ラウンド] 自己申告のISO 3166-1 alpha-2コード。未設定はnull。 */
  countryCode: string | null
  categories: Record<RankingCategoryId, MyRankingDto>
}

/**
 * ランキング行をタップした際の「その他の記録を見る」向け。認証不要（ゲストも閲覧可能）。
 * identityKeyはランキング一覧で既に受け取っているentry.identityKeyをそのまま渡す。
 * 通信失敗時はnullを返す——架空の記録・称号を表示しないため、呼び出し元はnullの間、
 * 既にタップ時点で手元にあるentry自身のスナップショット値をフォールバックとして使う。
 */
export async function fetchRankingProfile(identityKey: string): Promise<RankingProfileDto | null> {
  try {
    const res = await fetch(`${getApiOrigin()}/api/ranking/profile?identityKey=${encodeURIComponent(identityKey)}`)
    if (!res.ok) return null
    const body = (await res.json()) as { ok: boolean; value?: RankingProfileDto }
    return body.ok && body.value ? body.value : null
  } catch {
    return null
  }
}

export async function fetchMyRanking(category: RankingCategoryId): Promise<{ ok: true; data: MyRankingDto } | { ok: false }> {
  try {
    const res = await authFetch(`${getApiOrigin()}/api/ranking/me?category=${encodeURIComponent(category)}`)
    if (!res.ok) return { ok: false }
    const body = (await res.json()) as { ok: boolean; value?: number | null; rank?: number | null }
    if (!body.ok) return { ok: false }
    return { ok: true, data: { value: body.value ?? null, rank: body.rank ?? null } }
  } catch {
    return { ok: false }
  }
}

/**
 * ソロモード(DOPA RUSH/ENDLESS)の公式プレイ開始時に、画面をブロックせず裏で呼ぶ。
 * 取得したトークンはsubmitRankingRun()が終了時に1回だけ使う。失敗（オフライン等）しても
 * 何もしない——このプレイがランキングへ登録されないだけで、既存のローカル自己ベスト・
 * ゲーム進行には一切影響しない。
 */
export async function startRankingRun(category: RankingCategoryId): Promise<string | null> {
  try {
    const res = await authFetch(`${getApiOrigin()}/api/ranking/start-run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ category }),
    })
    if (!res.ok) return null
    const body = (await res.json()) as { ok: boolean; token?: string }
    return body.ok && body.token ? body.token : null
  } catch {
    return null
  }
}

/**
 * 自己ベスト更新時にだけ呼ぶ（呼び出し側の責務）。tokenがnull（start-run未完了・失敗）なら
 * 何もしない——オフライン等で裏のstart-runが完了していなかった場合、今回のプレイは
 * ランキングへ登録されない（次回プレイ時に再試行される、既存のsyncPassStateFromServer等と
 * 同じ「失敗しても黙って次回に委ねる」方針）。
 */
export async function submitRankingRun(category: RankingCategoryId, token: string, value: number): Promise<void> {
  try {
    const profile = getProfile()
    await authFetch(`${getApiOrigin()}/api/ranking/submit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        token,
        category,
        value,
        nickname: profile.nickname,
        avatar: profile.avatar,
        equippedTitleId: profile.equippedTitleId,
        countryCode: profile.countryCode,
      }),
    })
  } catch {
    // 黙って諦める。ローカル自己ベストはこれより前に確定済みで、この呼び出しの成否とは独立している。
  }
}

/**
 * [過去記録移行ラウンド] POST /api/ranking/migrate-legacyの薄いクライアント。
 * handled:falseは「通信自体が失敗した」場合のみ（HTTP層の失敗・例外）——呼び出し元
 * (legacyRankingMigration.ts)はhandled:falseの場合だけ次回起動時に再試行する。
 * サーバーがJSONで応答した結果（already_migrated/invalid_valueのような業務上の
 * 拒否も含む）は全てhandled:trueとして扱う——それらは再試行しても結果が変わらない
 * ため、再試行対象にしない。
 */
export async function migrateLegacyRankingBest(
  category: RankingCategoryId,
  value: number,
): Promise<{ handled: true; applied: boolean } | { handled: false }> {
  try {
    const profile = getProfile()
    const res = await authFetch(`${getApiOrigin()}/api/ranking/migrate-legacy`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        category,
        value,
        nickname: profile.nickname,
        avatar: profile.avatar,
        equippedTitleId: profile.equippedTitleId,
        countryCode: profile.countryCode,
      }),
    })
    if (!res.ok && res.status !== 400) return { handled: false }
    const body = (await res.json()) as { ok: boolean; applied?: boolean }
    return { handled: true, applied: body.ok ? Boolean(body.applied) : false }
  } catch {
    return { handled: false }
  }
}
