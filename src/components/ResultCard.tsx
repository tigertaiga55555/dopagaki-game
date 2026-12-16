import type { AchievementId, FinalResultV4 } from '../types'
import { CHALLENGE500_CONFIG } from '../config/challenge500Config'
import { getDopaType } from '../config/dopaType'
import { FINAL_TRIAL_CONFIG } from '../config/finalTrialConfig'
import { DICTIONARIES } from '../i18n/LocaleContext'
import { gameDisplayName, type LocaleCode } from '../i18n/localeCodes'

/**
 * [i18n再監査ラウンド] DOPA TYPE名(config/dopaType.tsのDOPA%帯)は、既にachievementText
 * 辞書(dopaTypeReason等のid)へ全言語分の翻訳が存在するため、新しい辞書を増やさず
 * こちらを参照する(dopaType.ts自体は既存ロジック・日本語名ともに一切変更しない——
 * サーバー側OGP(worker/ogpCard.ts等、locale不明)は従来通りgetDopaTypeNameを使い続ける)。
 */
function getDopaTypeDisplayName(percent: number, locale: LocaleCode): string {
  const tier = getDopaType(percent)
  const entry = DICTIONARIES[locale].achievementText[tier.id as AchievementId]
  return entry?.name ?? tier.name
}

interface Props {
  result: FinalResultV4
  locale: LocaleCode
}

/** ゴールド結果カードの装飾パーティクル位置（画面端寄り、控えめな数に限定） */
const GOLD_CARD_PARTICLES = [
  { x: 6, y: 12 },
  { x: 92, y: 20 },
  { x: 10, y: 78 },
  { x: 88, y: 70 },
  { x: 50, y: 6 },
]

/**
 * Ver.4.11: 120%（PERFECT CLEAR）専用カードのsparkle装飾。金・白・虹を混ぜる。
 * Ver.5.0追加(TASK C-11): 200%専用カードとしてさらに豪華にするため、密度を増やした。
 */
const MAX_CARD_SPARKLES = [
  { x: 8, y: 8, color: '#facc15' },
  { x: 90, y: 10, color: '#ffffff' },
  { x: 5, y: 45, color: '#5cc8ff' },
  { x: 93, y: 48, color: '#ff5757' },
  { x: 10, y: 88, color: '#7dfcae' },
  { x: 88, y: 86, color: '#b98bff' },
  { x: 50, y: 4, color: '#ffffff' },
  { x: 20, y: 96, color: '#facc15' },
  { x: 80, y: 96, color: '#5cc8ff' },
  { x: 96, y: 28, color: '#facc15' },
  { x: 4, y: 28, color: '#ff5757' },
]

/** Ver.5.0追加(TASK C-11): 200%専用カードにだけ浮かべる金貨のあしらい。 */
const MAX_CARD_COINS = [
  { x: 14, y: 18 },
  { x: 86, y: 22 },
  { x: 12, y: 62 },
  { x: 88, y: 60 },
]

/**
 * Ver.5.0追加修正: isOverdrive/isMax/isFinalTrialの判定を1箇所に集約する。
 * ライブ画面（このファイル）と、共有PNG専用のCanvas描画（shareCanvas.ts）の
 * 両方が同じこの関数を使うことで、判定ロジックが2箇所に分かれてズレる事故を防ぐ。
 */
export function getResultCardVariant(result: FinalResultV4) {
  const isOverdrive = result.percent > 100
  // Ver.6 Phase 1: 200%到達後の「限界突破チャレンジ」追加に伴い、200%ちょうど（従来通りの
  // PERFECT CLEAR）と、それを超えて挑戦した結果（300/400チェックポイント終了・500%完全クリア）を
  // 区別する。旧実装は「percent >= 200」を一括してisMaxとしていたため、500%到達時も200%と
  // 全く同じ「PERFECT CLEAR」表示になってしまう不具合があった（isMaxの基準値自体は
  // 変更せず、200%ちょうどの場合だけに絞り込む形で解消する）。
  const isChallenge500Clear = result.percent >= CHALLENGE500_CONFIG.clearPercent
  const isChallenge500Progress = result.percent > FINAL_TRIAL_CONFIG.clearPercent && !isChallenge500Clear
  const isMax = result.percent >= FINAL_TRIAL_CONFIG.clearPercent && !isChallenge500Progress && !isChallenge500Clear
  // FINAL DOPA TRIALへ突入した（=result.finalTrialが存在する）が、200%まで到達できなかった場合。
  const isFinalTrial = !!result.finalTrial && !isMax && !isChallenge500Progress && !isChallenge500Clear
  // カードの背景・光彩・虹ボーダーなど「見た目の豪華さ」はisMax/isChallenge500Progress/isChallenge500Clearの
  // 3つで共通にする（Phase 1では演出の作り込みより文言の正確さを優先するため、チェックポイント
  // 終了と500%完全クリアを視覚的にさらに作り分けることはしない。テキストでは明確に区別する）。
  const isPremium = isMax || isChallenge500Progress || isChallenge500Clear
  return { isOverdrive, isMax, isFinalTrial, isChallenge500Progress, isChallenge500Clear, isPremium }
}

/**
 * Ver.5.0追加修正: カード下部の一言CTAは、isMax/isFinalTrialのような表示上の分岐ではなく、
 * result.percentだけを唯一の判定材料にする（ライブ画面・共有PNG・画像保存はすべて同じ
 * このロジックを使うため、この関数を1箇所に置くだけで3経路が自動的に一致する）。
 * 以前はisMax/isFinalTrialで分岐しており、「finalTrialへ突入する前のOVERDRIVE（100〜119%）」が
 * どちらの分岐にも該当せず、進行と矛盾する固定文言「100％いける？」が表示される不具合があった。
 */
export function getBottomStatusLine(percent: number, locale: LocaleCode = 'ja'): string {
  const s = DICTIONARIES[locale].rushResult.statusLine
  if (percent >= CHALLENGE500_CONFIG.clearPercent) return s.absoluteClear
  if (percent > FINAL_TRIAL_CONFIG.clearPercent) return s.aimFor500
  if (percent >= FINAL_TRIAL_CONFIG.clearPercent) return s.perfectClear
  if (percent === FINAL_TRIAL_CONFIG.clearPercent - FINAL_TRIAL_CONFIG.percentPerCorrect) return s.oneMoreQuestion
  if (percent >= FINAL_TRIAL_CONFIG.startPercent) return s.aimFor200
  if (percent >= 100) return s.aimForFinal
  return s.aimFor100
}

export function ResultCard({ result, locale }: Props) {
  const { isOverdrive, isMax, isFinalTrial, isChallenge500Progress, isChallenge500Clear, isPremium } = getResultCardVariant(result)
  const percentColor = isOverdrive ? 'text-amber-300' : result.percent >= 100 ? 'text-amber-200' : 'text-white'

  const card = (
    <div
      className={`relative isolate w-full overflow-hidden rounded-3xl bg-gradient-to-b p-5 ${
        isPremium ? 'from-[#2e2408] to-[#120a02]' : isOverdrive ? 'from-[#241606] to-[#0b0620]' : 'from-[#1c1033] to-[#0b0620]'
      } ${
        isPremium
          ? 'shadow-[0_0_0_3px_rgba(255,255,255,0.85),0_0_110px_rgba(250,204,21,0.75)]'
          : isOverdrive
            ? 'shadow-[0_0_0_1px_rgba(250,204,21,0.4),0_0_60px_rgba(250,204,21,0.35)]'
            : 'shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_20px_40px_rgba(0,0,0,0.5)]'
      }`}
    >
      {isOverdrive && !isPremium && (
        <div className="pointer-events-none absolute inset-0 -z-10">
          {GOLD_CARD_PARTICLES.map((p, i) => (
            <span key={i} className="absolute text-sm text-amber-300/80" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
              ✦
            </span>
          ))}
        </div>
      )}

      {isPremium && (
        <>
          {/* 白ハイライト：カード上部から柔らかく白く発光させ、金一色にならないようにする */}
          <div className="pointer-events-none absolute -top-10 left-1/2 -z-10 h-32 w-56 -translate-x-1/2 rounded-full bg-white/25 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 -z-10">
            {MAX_CARD_SPARKLES.map((p, i) => (
              <span key={i} className="absolute text-sm" style={{ left: `${p.x}%`, top: `${p.y}%`, color: p.color }}>
                ✦
              </span>
            ))}
            {MAX_CARD_COINS.map((p, i) => (
              <span key={i} className="absolute text-base opacity-90" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
                🪙
              </span>
            ))}
          </div>
        </>
      )}

      {isChallenge500Clear ? (
        <p className="relative text-center text-sm font-black tracking-widest text-white drop-shadow-[0_0_10px_rgba(250,204,21,0.9)]">
          🏆 DOPA 500% ABSOLUTE CLEAR 🏆
        </p>
      ) : isChallenge500Progress ? (
        <p className="relative text-center text-sm font-black tracking-widest text-white drop-shadow-[0_0_10px_rgba(250,204,21,0.9)]">
          {DICTIONARIES[locale].rushResult.limitBreakChallengeLabel}
        </p>
      ) : isMax ? (
        <p className="relative text-center text-sm font-black tracking-widest text-white drop-shadow-[0_0_10px_rgba(250,204,21,0.9)]">
          🏆 PERFECT CLEAR!! 🏆
        </p>
      ) : isFinalTrial ? (
        <p className="relative text-center text-xs font-black tracking-widest text-amber-300">⚡ FINAL DOPA TRIAL ⚡</p>
      ) : isOverdrive ? (
        <p className="relative text-center text-xs font-black tracking-widest text-amber-300">⚡ DOPA OVERDRIVE ⚡</p>
      ) : (
        <p className="relative text-center text-xs font-bold tracking-widest text-fuchsia-300">{gameDisplayName(locale)}</p>
      )}

      <p className="relative mt-2 text-center text-xs font-bold text-white/40">{DICTIONARIES[locale].rushResult.statLabels.dopaPercent}</p>
      <p
        className={`relative text-center text-7xl font-black tabular-nums leading-none drop-shadow-[0_0_30px_rgba(217,70,239,0.5)] ${percentColor} ${
          isPremium ? 'drop-shadow-[0_0_35px_rgba(250,204,21,0.9)]' : ''
        }`}
      >
        {result.percent}
        <span className="text-3xl">{locale === 'ja' ? '％' : '%'}</span>
      </p>

      {/*
        次フェーズ（ゲーム機能クローズラウンド、item 104-106）: DOPA TYPE名称の単一定義
        （config/dopaType.ts）をDOPA%のすぐ下に表示する——結果画面／Xシェア本文／OGP画像／
        Achievement／Titleすべてがこの1つの定義だけを参照する。旧来のプレイスタイル判定
        （result.type.name、engine/resultEngineV4.ts determineType/getOverdriveTitle）は
        エンジン内部では変更していないが、表示にはもう使わない。
      */}
      <p className={`relative mt-3 text-center text-lg font-black ${isOverdrive ? 'text-amber-200' : 'text-fuchsia-300'}`}>
        {getDopaTypeDisplayName(result.percent, locale)}
      </p>

      {result.finalTrial && (
        <p className="relative mt-1 text-center text-sm font-black tracking-widest text-white/70">
          FINAL DOPA TRIAL {result.finalTrial.trialsCleared} / 16
        </p>
      )}
      {result.challenge500 && (
        <p className="relative mt-1 text-center text-sm font-black tracking-widest text-white/70">
          {result.challenge500.cleared ? 'CHALLENGE COMPLETE' : `CHECKPOINT ${result.challenge500.floor}%`}
        </p>
      )}

      <div className="mt-4 flex justify-center gap-4 text-center">
        <div>
          <p className="text-[10px] font-bold text-white/40">{DICTIONARIES[locale].rushResult.statLabels.maxCombo}</p>
          <p className="text-sm font-bold text-white/80">{result.maxCombo}</p>
        </div>
        <div>
          <p className="text-[10px] font-bold text-white/40">{DICTIONARIES[locale].rushResult.statLabels.fastestReaction}</p>
          <p className="text-sm font-bold text-white/80">
            {result.fastestReactionMs !== null ? `${(result.fastestReactionMs / 1000).toFixed(2)}${locale === 'ja' ? '秒' : 's'}` : '--'}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-bold text-white/40">{DICTIONARIES[locale].rushResult.statLabels.accuracy}</p>
          <p className="text-sm font-bold text-white/80">
            {Math.round(result.accuracy * 100)}
            {locale === 'ja' ? '％' : '%'}
          </p>
        </div>
      </div>

      {result.crimeRecords.length > 0 && (
        <div className="mt-4 space-y-1 rounded-2xl bg-white/5 p-3 text-left">
          <p className="text-[11px] font-bold text-white/40">{DICTIONARIES[locale].rushResult.statLabels.crimeRecord}</p>
          {result.crimeRecords.map((line) => (
            <p key={line} className="whitespace-pre-line text-xs text-white/80">
              ・{line}
            </p>
          ))}
        </div>
      )}

      <p className="mt-4 whitespace-pre-line text-center text-sm font-bold text-white/70">「{result.comment}」</p>

      <p className="mt-5 text-center text-[11px] font-bold text-white/40">{getBottomStatusLine(result.percent, locale)}</p>
    </div>
  )

  // Ver.4.11: 120%（PERFECT CLEAR）だけ、カードの外側に虹色プレミアムボーダーを回す
  // （カード自身はoverflow-hiddenのため、ボーダーの疑似要素は別のラッパーに付ける）。
  // Ver.6 Phase 1: 200%を超える限界突破チャレンジの結果（isPremium）にも同様に適用する。
  if (isPremium) {
    return (
      <div className="rainbow-premium-border w-full max-w-xs rounded-3xl p-[3px]">
        {card}
      </div>
    )
  }

  return <div className="w-full max-w-xs">{card}</div>
}
