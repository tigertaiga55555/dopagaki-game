import type { Dictionary } from '../dictionary'
import { rankingJa } from '../sections/ranking.ja'
import { heartJa } from '../sections/heart.ja'
import { shareLandingJa } from '../sections/shareLanding.ja'
import { navChromeJa } from '../sections/navChrome.ja'
import { passJa } from '../sections/pass.ja'
import { profileJa } from '../sections/profile.ja'
import { challengeGameJa } from '../sections/challengeGame.ja'
import { achievementTextJa } from '../sections/achievementText.ja'
import { titleTextJa } from '../sections/titleText.ja'
import { passTitleTextJa } from '../sections/passTitleText.ja'
import { titleRarityJa } from '../sections/titleRarity.ja'
import { challengeLetterJa } from '../sections/challengeLetter.ja'
import { achievementScreenJa } from '../sections/achievementScreen.ja'
import { questionTextFinalBJa } from '../sections/questionTextFinalB.ja'
import { questionTextFinalAJa } from '../sections/questionTextFinalA.ja'
import { questionTextTopJa } from '../sections/questionTextTop.ja'
import { questionTextC500Ja } from '../sections/questionTextC500.ja'
import { resultShareJa } from '../sections/resultShare.ja'
import { rushResultJa } from '../sections/rushResult.ja'
import { endlessPlayJa } from '../sections/endlessPlay.ja'
import { battleHomeJa } from '../sections/battleHome.ja'
import { battleSharedJa } from '../sections/battleShared.ja'
import { privateRoomJa } from '../sections/privateRoom.ja'
import { friendsHomeJa } from '../sections/friendsHome.ja'
import { signInJa } from '../sections/signIn.ja'
import { challengeInfoModalJa } from '../sections/challengeInfoModal.ja'
import { roomInviteBannerJa } from '../sections/roomInviteBanner.ja'
import { titleChromeJa } from '../sections/titleChrome.ja'
import { achievementUnlockBannerJa } from '../sections/achievementUnlockBanner.ja'
import { playHudJa } from '../sections/playHud.ja'
import { resultCommentJa } from '../sections/resultComment.ja'
import { crimeRecordJa } from '../sections/crimeRecord.ja'
import { ogShareJa } from '../sections/ogShare.ja'
import { challengeDecidedByJa } from '../sections/challengeDecidedBy.ja'
import { mockAdJa } from '../sections/mockAd.ja'

/**
 * [多言語対応ラウンド] 日本語は基準言語(canonical locale)——既存ユーザーの表示を1文字も
 * 変えないよう、既存のUI文言をそのまま移植する(config/messagesV4.ts TITLE_TEXT.lines、
 * config/homeConfig.ts HOME_MODES[].subJa、TitleScreen.tsx内の各文言と全て一致させる)。
 */
export const ja: Dictionary = {
  common: {
    close: '閉じる',
    cancel: 'キャンセル',
    confirm: '確認',
    delete: '削除',
    back: '戻る',
    loading: '読み込み中…',
    retry: '再読み込み',
    errorGeneric: '通信に失敗しました',
    loadFailed: '読み込みに失敗しました',
  },
  languagePicker: {
    buttonLabel: '言語設定',
    title: '言語を選択',
    autoOption: '端末の言語に合わせる（自動）',
  },
  home: {
    tagline: ['次々と襲いかかる刺激をさばけ。', '素早く、正確に。\n指示を見逃すな。'],
    modeSub: {
      rush: '100%を目指せ',
      endless: '一度のミスも許されない',
      battle: '世界中のドパガキと1対1',
    },
    bestScoreLine: (bestPercent) => `自己ベスト：ドパガキ度 ${bestPercent}％`,
    campaignBanner: (priceYen, daysLeft) => `発売記念価格 ¥${priceYen.toLocaleString()}でDOPA PASS（残り${daysLeft}日）`,
    friendsButtonLabel: (unreadCount) => (unreadCount > 0 ? `FRIENDS（未読${unreadCount}件）` : 'FRIENDS'),
  },
  ranking: rankingJa,
  heart: heartJa,
  shareLanding: shareLandingJa,
  navChrome: navChromeJa,
  pass: passJa,
  profile: profileJa,
  challengeGame: challengeGameJa,
  achievementText: achievementTextJa,
  titleText: titleTextJa,
  passTitleText: passTitleTextJa,
  titleRarity: titleRarityJa,
  challengeLetter: challengeLetterJa,
  achievementScreen: achievementScreenJa,
  questionTextFinalB: questionTextFinalBJa,
  questionTextFinalA: questionTextFinalAJa,
  questionTextTop: questionTextTopJa,
  questionTextC500: questionTextC500Ja,
  resultShare: resultShareJa,
  rushResult: rushResultJa,
  endlessPlay: endlessPlayJa,
  battleHome: battleHomeJa,
  battleShared: battleSharedJa,
  privateRoom: privateRoomJa,
  friendsHome: friendsHomeJa,
  signIn: signInJa,
  challengeInfoModal: challengeInfoModalJa,
  roomInviteBanner: roomInviteBannerJa,
  titleChrome: titleChromeJa,
  achievementUnlockBanner: achievementUnlockBannerJa,
  playHud: playHudJa,
  resultComment: resultCommentJa,
  crimeRecord: crimeRecordJa,
  ogShare: ogShareJa,
  challengeDecidedBy: challengeDecidedByJa,
  mockAd: mockAdJa,
}
