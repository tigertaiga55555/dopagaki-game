import type { Dictionary } from '../dictionary'
import { rankingEn } from '../sections/ranking.en'
import { heartEn } from '../sections/heart.en'
import { shareLandingEn } from '../sections/shareLanding.en'
import { navChromeEn } from '../sections/navChrome.en'
import { passEn } from '../sections/pass.en'
import { profileEn } from '../sections/profile.en'
import { challengeGameEn } from '../sections/challengeGame.en'
import { achievementTextEn } from '../sections/achievementText.en'
import { titleTextEn } from '../sections/titleText.en'
import { passTitleTextEn } from '../sections/passTitleText.en'
import { titleRarityEn } from '../sections/titleRarity.en'
import { challengeLetterEn } from '../sections/challengeLetter.en'
import { achievementScreenEn } from '../sections/achievementScreen.en'
import { questionTextFinalBEn } from '../sections/questionTextFinalB.en'
import { questionTextFinalAEn } from '../sections/questionTextFinalA.en'
import { questionTextTopEn } from '../sections/questionTextTop.en'
import { questionTextC500En } from '../sections/questionTextC500.en'
import { resultShareEn } from '../sections/resultShare.en'
import { rushResultEn } from '../sections/rushResult.en'
import { endlessPlayEn } from '../sections/endlessPlay.en'
import { battleHomeEn } from '../sections/battleHome.en'
import { battleSharedEn } from '../sections/battleShared.en'
import { privateRoomEn } from '../sections/privateRoom.en'
import { friendsHomeEn } from '../sections/friendsHome.en'
import { signInEn } from '../sections/signIn.en'
import { challengeInfoModalEn } from '../sections/challengeInfoModal.en'
import { roomInviteBannerEn } from '../sections/roomInviteBanner.en'
import { titleChromeEn } from '../sections/titleChrome.en'
import { achievementUnlockBannerEn } from '../sections/achievementUnlockBanner.en'
import { playHudEn } from '../sections/playHud.en'
import { resultCommentEn } from '../sections/resultComment.en'
import { crimeRecordEn } from '../sections/crimeRecord.en'
import { ogShareEn } from '../sections/ogShare.en'
import { challengeDecidedByEn } from '../sections/challengeDecidedBy.en'
import { mockAdEn } from '../sections/mockAd.en'

export const en: Dictionary = {
  common: {
    close: 'Close',
    cancel: 'Cancel',
    confirm: 'Confirm',
    delete: 'Delete',
    back: 'Back',
    loading: 'Loading…',
    retry: 'Reload',
    errorGeneric: 'Connection failed',
    loadFailed: 'Failed to load',
  },
  languagePicker: {
    buttonLabel: 'Language settings',
    title: 'Select language',
    autoOption: 'Match device language (auto)',
  },
  home: {
    tagline: ['Dodge the rush of stimuli coming at you.', "Be fast. Be precise.\nDon't miss the cues."],
    modeSub: {
      rush: 'Aim for 100%',
      endless: 'No mistakes allowed',
      battle: '1-on-1 battles worldwide',
    },
    bestScoreLine: (bestPercent) => `Personal best: DOPA score ${bestPercent}%`,
    campaignBanner: (priceYen, daysLeft) => `Launch price ¥${priceYen.toLocaleString()} for DOPA PASS (${daysLeft} days left)`,
    friendsButtonLabel: (unreadCount) => (unreadCount > 0 ? `FRIENDS (${unreadCount} unread)` : 'FRIENDS'),
  },
  ranking: rankingEn,
  heart: heartEn,
  shareLanding: shareLandingEn,
  navChrome: navChromeEn,
  pass: passEn,
  profile: profileEn,
  challengeGame: challengeGameEn,
  achievementText: achievementTextEn,
  titleText: titleTextEn,
  passTitleText: passTitleTextEn,
  titleRarity: titleRarityEn,
  challengeLetter: challengeLetterEn,
  achievementScreen: achievementScreenEn,
  questionTextFinalB: questionTextFinalBEn,
  questionTextFinalA: questionTextFinalAEn,
  questionTextTop: questionTextTopEn,
  questionTextC500: questionTextC500En,
  resultShare: resultShareEn,
  rushResult: rushResultEn,
  endlessPlay: endlessPlayEn,
  battleHome: battleHomeEn,
  battleShared: battleSharedEn,
  privateRoom: privateRoomEn,
  friendsHome: friendsHomeEn,
  signIn: signInEn,
  challengeInfoModal: challengeInfoModalEn,
  roomInviteBanner: roomInviteBannerEn,
  titleChrome: titleChromeEn,
  achievementUnlockBanner: achievementUnlockBannerEn,
  playHud: playHudEn,
  resultComment: resultCommentEn,
  crimeRecord: crimeRecordEn,
  ogShare: ogShareEn,
  challengeDecidedBy: challengeDecidedByEn,
  mockAd: mockAdEn,
}
