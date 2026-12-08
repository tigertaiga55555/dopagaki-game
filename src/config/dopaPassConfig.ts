/**
 * 次フェーズ（DOPA PASS基盤ラウンド）: DOPA PASSの価格・発売キャンペーン判定ロジック。
 * battle/battleRoomEngine.tsと同じ「pure engine + 薄いラッパー」方針——isLaunchCampaignActive
 * /getCurrentPassPrice/daysRemainingInLaunchCampaignはDOM/localStorageに一切依存しない
 * 純粋関数（releaseAtMsを明示的な引数で受け取る）。価格・キャンペーン判定ロジックを
 * UI側へ一切ハードコードしない（必ずこのファイルの関数経由で取得する）、というユーザー指示。
 *
 * キャンペーン残り日数は「秒単位のカウントダウン」ではなく「残り日数」表示にする
 * （ユーザー指示）。クライアントの時計は最終的な購入価格の権威にはしない——将来の実決済
 * プロバイダ統合後は、実際に課金される価格はプロバイダ側（Apple IAP等）が確定するため、
 * ここでの計算はあくまで「購入前にUIへ表示するための目安」であり、QA専用の
 * payment/qaPaymentAdapter.tsもこの関数の戻り値をそのまま使うだけで、別の価格計算を
 * 独自に持たない。
 */
export const DOPA_PASS_STANDARD_PRICE_YEN = 1980
export const DOPA_PASS_LAUNCH_CAMPAIGN_PRICE_YEN = 1500
const ONE_DAY_MS = 24 * 60 * 60 * 1000
export const LAUNCH_CAMPAIGN_DURATION_MS = 30 * ONE_DAY_MS

export function isLaunchCampaignActive(nowMs: number, releaseAtMs: number): boolean {
  return nowMs >= releaseAtMs && nowMs < releaseAtMs + LAUNCH_CAMPAIGN_DURATION_MS
}

export function getCurrentPassPrice(nowMs: number, releaseAtMs: number): number {
  return isLaunchCampaignActive(nowMs, releaseAtMs) ? DOPA_PASS_LAUNCH_CAMPAIGN_PRICE_YEN : DOPA_PASS_STANDARD_PRICE_YEN
}

/** キャンペーン中でなければ0。「残り日数」表示用（秒単位カウントダウンにしない、というユーザー指示）。 */
export function daysRemainingInLaunchCampaign(nowMs: number, releaseAtMs: number): number {
  if (!isLaunchCampaignActive(nowMs, releaseAtMs)) return 0
  const remainingMs = releaseAtMs + LAUNCH_CAMPAIGN_DURATION_MS - nowMs
  return Math.max(1, Math.ceil(remainingMs / ONE_DAY_MS))
}

/**
 * 次フェーズ（FRIENDS/TABLE/ナビ追加調整ラウンド、item 51）: 正式リリース日時の
 * アンカー修正。
 *
 * 発見した既存の問題点: 以前の実装は`Date.now() - 3 * ONE_DAY_MS`——つまり
 * 「モジュールが読み込まれた瞬間（＝誰かがページを開いた瞬間）から3日前」を毎回
 * 再計算していた。これは一見「3日前にリリース済み」を表しているように見えるが、
 * 実際には基準点そのものが常にその場の現在時刻へ追従し続けるため、キャンペーンの
 * 残り日数が実際のカレンダー上の経過と一切対応しない（今日見ても1ヶ月後に見ても
 * 常に「残り27日」のまま固定されて見える、という静かな不整合——このラウンドの
 * coordinatorからの指摘どおり「開発中の今の時点を基準に計算される」結果、本当の
 * 発売日という実在の未来の1点に全く紐付いていなかった）。
 *
 * 修正: 正式リリース日時を、Date.now()から相対的に計算するのではなく、実在の未来の
 * 1点を指す固定タイムスタンプとして直接書く。
 *
 * [Phase12] CEO指示: 上記の固定タイムスタンプは、実際のApp Store審査・公開日がまだ
 * 確定していない時点での「推測」に過ぎなかった（2026-12-01は仮置き）。本物の発売日は
 * App Store Connectの公開設定でCEOが最終ビルド提出時に確定させるものなので、
 * ハードコードを続けるのは誤り。config/adMobConfig.ts・auth/signInConfig.tsと同じ
 * 「ビルド時env変数、未設定時は安全なデフォルトへフォールバック」方式へ変更した——
 * VITE_DOPA_PASS_RELEASE_AT_ISOへ実際のISO8601日時を渡すだけで、このファイル・
 * UI側のコードは一切変更不要に差し替わる。未設定時のデフォルトは「今日の推測日」
 * ではなく、十分遠い未来（2099年）のセンチネル値——これによりisLaunchCampaignActive
 * は常にfalseのまま静止する。これはPreview/開発中/発売前のTestFlightビルドすべてで
 * 「標準価格・キャンペーン非表示」という実態（本当にまだ発売されていない）に正しく
 * 一致する。CEOが実際の公開日を確定させた最終ビルドの時だけ、この1つのenv変数を
 * 設定すれば、既存のキャンペーン計算（30日間・価格切替）はそのまま動く。
 */
function readEnv(key: string): string | undefined {
  const value = (import.meta.env as Record<string, string | undefined>)[key]
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined
}

// 実際の発売日がまだ分からない間の安全なデフォルト(十分遠い未来)。
// 「今日の推測日」を書かないことで、発売前は常にキャンペーン非表示のまま静止する。
const UNKNOWN_RELEASE_SENTINEL_MS = new Date('2099-01-01T00:00:00+09:00').getTime()

function resolveRealLaunchReleaseAtMs(): number {
  const raw = readEnv('VITE_DOPA_PASS_RELEASE_AT_ISO')
  if (!raw) return UNKNOWN_RELEASE_SENTINEL_MS
  const parsed = new Date(raw).getTime()
  return Number.isFinite(parsed) ? parsed : UNKNOWN_RELEASE_SENTINEL_MS
}

const RELEASE_OVERRIDE_KEY = 'dopagaki:qaPassReleaseAtOverrideV1'

/**
 * QA専用（Preview限定の確認を容易にするための薄いラッパー、dev/PassQaPanel.tsx参照）:
 * localStorageへ保存された上書き値があれば使う（例: 発売前のPreviewで「キャンペーン中」の
 * 見た目を今すぐ確認したいQA担当者が、ここだけ一時的に過去日へ上書きする）。保存値が
 * 無い・読み込み失敗時は、resolveRealLaunchReleaseAtMs()（VITE_DOPA_PASS_RELEASE_AT_ISO、
 * 未設定時は2099年センチネル）へ安全にフォールバックする——本番UIが直接この関数を呼ぶのは
 * 問題ない（未設定時は常に「発売前」のまま動くだけで、QA操作をしていない限り
 * 本番の挙動と完全に一致する）。
 */
export function getEffectiveReleaseAtMs(): number {
  try {
    const raw = localStorage.getItem(RELEASE_OVERRIDE_KEY)
    if (raw) {
      const parsed = Number(raw)
      if (Number.isFinite(parsed)) return parsed
    }
  } catch {
    // localStorageアクセス不可時はデフォルトへフォールバック。
  }
  return resolveRealLaunchReleaseAtMs()
}

/** Preview/QA専用: リリース日時を直接差し替える（PassQaPanel参照）。nullで既定値へ戻す。 */
export function qaSetReleaseAtOverrideMs(ms: number | null): void {
  try {
    if (ms === null) localStorage.removeItem(RELEASE_OVERRIDE_KEY)
    else localStorage.setItem(RELEASE_OVERRIDE_KEY, String(ms))
  } catch {
    // 致命的ではない。
  }
}
