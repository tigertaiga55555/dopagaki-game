import type { HomeModeId } from '../config/homeConfig'
import type { RankingDict } from './sections/ranking'
import type { HeartDict } from './sections/heart'
import type { ShareLandingDict } from './sections/shareLanding'
import type { NavChromeDict } from './sections/navChrome'
import type { PassDict } from './sections/pass'
import type { ProfileDict } from './sections/profile'
import type { ChallengeGameDict } from './sections/challengeGame'
import type { AchievementTextDict } from './sections/achievementText'
import type { TitleTextDict } from './sections/titleText'
import type { PassTitleTextDict } from './sections/passTitleText'
import type { TitleRarityLabelDict } from './sections/titleRarity'
import type { ChallengeLetterDict } from './sections/challengeLetter'
import type { AchievementScreenDict } from './sections/achievementScreen'
import type { QuestionTextFinalBDict } from './sections/questionTextFinalB'
import type { QuestionTextFinalADict } from './sections/questionTextFinalA'
import type { QuestionTextTopDict } from './sections/questionTextTop'
import type { QuestionTextC500Dict } from './sections/questionTextC500'
import type { ResultShareDict } from './sections/resultShare'
import type { RushResultDict } from './sections/rushResult'
import type { EndlessPlayDict } from './sections/endlessPlay'
import type { BattleHomeDict } from './sections/battleHome'
import type { BattleSharedDict } from './sections/battleShared'
import type { PrivateRoomDict } from './sections/privateRoom'
import type { FriendsHomeDict } from './sections/friendsHome'
import type { SignInDict } from './sections/signIn'
import type { ChallengeInfoModalDict } from './sections/challengeInfoModal'
import type { RoomInviteBannerDict } from './sections/roomInviteBanner'
import type { TitleChromeDict } from './sections/titleChrome'
import type { AchievementUnlockBannerDict } from './sections/achievementUnlockBanner'
import type { PlayHudDict } from './sections/playHud'
import type { ResultCommentDict } from './sections/resultComment'
import type { CrimeRecordDict } from './sections/crimeRecord'
import type { OgShareDict } from './sections/ogShare'
import type { ChallengeDecidedByDict } from './sections/challengeDecidedBy'
import type { MockAdDict } from './sections/mockAd'

/**
 * [多言語対応ラウンド] 翻訳辞書の一元管理ポイント(CEO指示「翻訳辞書を一元管理」)。
 *
 * この1つのinterfaceが「全8言語が必ず持つべきキー」の唯一の正本になる。各
 * src/i18n/locales/{code}.ts はこの型を満たす実装を1つずつ持ち、TypeScriptの構造的型
 * チェックにより、キーの欠落・型の不一致は`tsc --noEmit`(既存の検証パイプラインに
 * 既に組み込まれている)が自動的に検出する——専用の実行時チェッカーを新設しなくても、
 * 「未翻訳キーの自動検出」(CEO指示)の主要な仕組みとして機能する(task #354で追加する
 * 実行時/vitestの再検証は、これを補強する2段目の防御)。
 *
 * 値が単純な文字列ではなく関数になっているキーは、変数を含む文章(CEO指示「変数を含む
 * 文章、数値...にも対応」)——呼び出し側が引数を渡し忘れることも、文章の構造を壊すことも
 * TypeScript側で防げる。単純な${変数}埋め込みの文字列テンプレートではなく関数にすることで、
 * 言語ごとに語順が異なる文(例: 日本語「{nickname}からの挑戦状」→英語「Challenge from
 * {nickname}」)も、文字列の断片連結ではなく各言語が完全な1文として組み立てられる。
 */
export interface Dictionary {
  common: {
    close: string
    cancel: string
    confirm: string
    delete: string
    back: string
    loading: string
    retry: string
    /** 通信失敗等、汎用のエラー本文。 */
    errorGeneric: string
    /** 一覧取得等、読み込み失敗時の汎用本文(errorGenericとは別の既存文言を維持するため分離)。 */
    loadFailed: string
  }
  languagePicker: {
    /** ホーム画面の地球儀ボタンのaria-label。 */
    buttonLabel: string
    /** 言語選択モーダルの見出し。 */
    title: string
    /** 「端末の言語に合わせる（自動）」選択肢。 */
    autoOption: string
  }
  home: {
    /** TITLE_TEXT.lines相当。見出し自体は翻訳せず、gameDisplayName(locale)で日本語のみ「ドパガキゲーム」、他7言語は「DOPA GAME」を表示する(海外向け名称ラウンド、localeCodes.ts参照)。 */
    tagline: readonly [string, string]
    modeSub: Record<HomeModeId, string>
    bestScoreLine: (bestPercent: number) => string
    campaignBanner: (priceYen: number, daysLeft: number) => string
    friendsButtonLabel: (unreadCount: number) => string
  }
  ranking: RankingDict
  heart: HeartDict
  shareLanding: ShareLandingDict
  navChrome: NavChromeDict
  pass: PassDict
  profile: ProfileDict
  challengeGame: ChallengeGameDict
  achievementText: AchievementTextDict
  titleText: TitleTextDict
  passTitleText: PassTitleTextDict
  titleRarity: TitleRarityLabelDict
  challengeLetter: ChallengeLetterDict
  achievementScreen: AchievementScreenDict
  questionTextFinalB: QuestionTextFinalBDict
  questionTextFinalA: QuestionTextFinalADict
  questionTextTop: QuestionTextTopDict
  questionTextC500: QuestionTextC500Dict
  resultShare: ResultShareDict
  rushResult: RushResultDict
  endlessPlay: EndlessPlayDict
  battleHome: BattleHomeDict
  battleShared: BattleSharedDict
  privateRoom: PrivateRoomDict
  friendsHome: FriendsHomeDict
  signIn: SignInDict
  challengeInfoModal: ChallengeInfoModalDict
  roomInviteBanner: RoomInviteBannerDict
  titleChrome: TitleChromeDict
  achievementUnlockBanner: AchievementUnlockBannerDict
  playHud: PlayHudDict
  resultComment: ResultCommentDict
  crimeRecord: CrimeRecordDict
  challengeDecidedBy: ChallengeDecidedByDict
  mockAd: MockAdDict
  ogShare: OgShareDict
}
