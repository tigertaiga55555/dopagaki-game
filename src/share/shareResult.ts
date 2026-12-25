import { getDopaType } from '../config/dopaType'
import { getShareHashtags } from '../config/messagesV4'
import { DICTIONARIES } from '../i18n/LocaleContext'
import type { LocaleCode } from '../i18n/localeCodes'
import type { ChallengeRecord } from '../challenge/types'
import type { AchievementId, EndlessDifficulty } from '../types'

export type ShareResultInput =
  | { mode: 'rush'; percent: number; resultId: string; shareUrl: string; locale: LocaleCode }
  | { mode: 'endless'; difficulty: EndlessDifficulty; streak: number; resultId: string; shareUrl: string; locale: LocaleCode }

/**
 * 次フェーズ（ゲーム機能クローズラウンド、item 61-66）: 結果画面側のコピー（既存の
 * config/messagesV4.ts buildShareTextと同じ「ドパガキ度○○％」トーン・getShareHashtagsを
 * 1回だけ付与する規約）に揃えつつ、X専用の短い文面にする（既存のbuildShareTextは
 * 画像付き共有／Web Share API経路専用の、もっと長い文面のため使い回さない）。
 *
 * 次フェーズ（item 107、110）: DOPA RUSH（rush）はDOPA TYPE名（config/dopaType.tsの
 * 単一定義）を必ず含める。「お前」表現は削除し、自然な「あなたは」に変更した。
 */
export function buildXShareText(input: ShareResultInput): string {
  const t = DICTIONARIES[input.locale]
  if (input.mode === 'rush') {
    const tierId = getDopaType(input.percent).id as AchievementId
    const typeName = t.achievementText[tierId]?.name ?? getDopaType(input.percent).name
    return `${t.rushResult.shareText(input.percent, typeName)}\n${getShareHashtags(input.locale)}`
  }
  return `${t.endlessPlay.shareText(t.endlessPlay.difficultyLabels[input.difficulty], input.streak)}\n${getShareHashtags(input.locale)}`
}

/** 挑戦状の共有文（URLは含まない）。ENDLESSは％ではなくSTREAK数を煽り文に使う。 */
export function buildChallengeShareText(
  challenge: Pick<ChallengeRecord, 'mode' | 'creatorNickname' | 'creatorScore' | 'conditions'>,
  locale: LocaleCode,
): string {
  const t = DICTIONARIES[locale]
  const difficulty = challenge.conditions.endlessDifficulty as EndlessDifficulty | undefined
  const body =
    challenge.mode === 'endless' && difficulty
      ? t.challengeLetter.sent.shareTextEndless(challenge.creatorNickname, t.endlessPlay.difficultyLabels[difficulty], challenge.creatorScore)
      : t.challengeLetter.sent.shareTextPercent(challenge.creatorNickname, t.challengeLetter.modeLabel[challenge.mode], challenge.creatorScore)
  return `${body}\n${getShareHashtags(locale)}`
}

/** X（旧Twitter）のWeb Intent（投稿画面を開くだけ、OAuth不要）のURLを組み立てる。 */
export function buildXIntentUrl(text: string, url: string): string {
  const params = new URLSearchParams({ text, url })
  return `https://twitter.com/intent/tweet?${params.toString()}`
}

/**
 * 結果画面（ResultScreen.tsx/EndlessResultScreen.tsx）からシェア処理の中身を隠す
 * サービス境界。今回はXのWeb Intentをポップアップで開くだけだが、iOS化後に
 * ネイティブ共有シート／Universal Linksへ差し替える際、この関数の中身だけを
 * 書き換えれば済み、結果画面側のコードは一切変更不要にするための設計
 * （ユーザー指示: 「ResultScreen.tsx/EndlessResultScreen.tsxへ直接インラインしない」）。
 */
export function shareResult(input: ShareResultInput): void {
  const text = buildXShareText(input)
  const intentUrl = buildXIntentUrl(text, input.shareUrl)
  window.open(intentUrl, '_blank', 'noopener,noreferrer')
}

export type WebShareOutcome = 'shared' | 'cancelled' | 'copied' | 'failed'

/**
 * 次フェーズ（ゲーム機能クローズラウンド、item 97-99）: 「結果を共有」。OSの共有シート
 * （navigator.share、LINE/メッセージ/AirDrop/メール等）へ、結果テキスト（buildXShareText、
 * 「𝕏 結果をシェア」と同じmode別の文面を再利用——文面を2重実装しない）＋既存の
 * /s/:id共有URLを渡すだけの、shareResult()とは完全に独立した別経路。
 *
 * Share reward（Heart付与）・X Web Intent・動的OGPのいずれにも一切関与しない
 * ——「𝕏 結果をシェア」側（shareResult/grantShareRewardIfEligible）は無変更のまま。
 * navigator.shareが無い環境（主にデスクトップブラウザ）では、詰まらせないために
 * テキスト＋URLをクリップボードへコピーするフォールバックへ進む。
 */
export async function shareResultViaWebShare(input: ShareResultInput): Promise<WebShareOutcome> {
  const text = buildXShareText(input)
  const nav = typeof navigator !== 'undefined' ? navigator : undefined
  if (typeof nav?.share === 'function') {
    try {
      // 次フェーズ: textと別にurlも渡すと、共有先アプリ（X等）がurlだけを採用してtextを
      // 丸ごと無視することがある既知の不安定な挙動がある（utils/share.tsの既存知見と同じ）。
      // urlをtextへ直接埋め込み、urlフィールドは渡さない。
      await nav.share({ text: `${text}\n${input.shareUrl}` })
      return 'shared'
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return 'cancelled'
      // navigator.share自体が例外で失敗した場合も、下のクリップボードへのフォールバックへ進む。
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${input.shareUrl}`)
    return 'copied'
  } catch {
    return 'failed'
  }
}
