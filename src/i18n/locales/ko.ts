import type { Dictionary } from '../dictionary'
import { rankingKo } from '../sections/ranking.ko'
import { heartKo } from '../sections/heart.ko'
import { shareLandingKo } from '../sections/shareLanding.ko'
import { navChromeKo } from '../sections/navChrome.ko'
import { passKo } from '../sections/pass.ko'
import { profileKo } from '../sections/profile.ko'
import { challengeGameKo } from '../sections/challengeGame.ko'
import { achievementTextKo } from '../sections/achievementText.ko'
import { titleTextKo } from '../sections/titleText.ko'
import { passTitleTextKo } from '../sections/passTitleText.ko'
import { titleRarityKo } from '../sections/titleRarity.ko'
import { challengeLetterKo } from '../sections/challengeLetter.ko'
import { achievementScreenKo } from '../sections/achievementScreen.ko'
import { questionTextFinalBKo } from '../sections/questionTextFinalB.ko'
import { questionTextFinalAKo } from '../sections/questionTextFinalA.ko'
import { questionTextTopKo } from '../sections/questionTextTop.ko'
import { questionTextC500Ko } from '../sections/questionTextC500.ko'
import { resultShareKo } from '../sections/resultShare.ko'
import { rushResultKo } from '../sections/rushResult.ko'
import { endlessPlayKo } from '../sections/endlessPlay.ko'
import { battleHomeKo } from '../sections/battleHome.ko'
import { battleSharedKo } from '../sections/battleShared.ko'
import { privateRoomKo } from '../sections/privateRoom.ko'
import { friendsHomeKo } from '../sections/friendsHome.ko'
import { signInKo } from '../sections/signIn.ko'
import { challengeInfoModalKo } from '../sections/challengeInfoModal.ko'
import { roomInviteBannerKo } from '../sections/roomInviteBanner.ko'
import { titleChromeKo } from '../sections/titleChrome.ko'
import { achievementUnlockBannerKo } from '../sections/achievementUnlockBanner.ko'
import { playHudKo } from '../sections/playHud.ko'
import { resultCommentKo } from '../sections/resultComment.ko'
import { crimeRecordKo } from '../sections/crimeRecord.ko'
import { ogShareKo } from '../sections/ogShare.ko'
import { challengeDecidedByKo } from '../sections/challengeDecidedBy.ko'
import { mockAdKo } from '../sections/mockAd.ko'

export const ko: Dictionary = {
  common: {
    close: '닫기',
    cancel: '취소',
    confirm: '확인',
    delete: '삭제',
    back: '뒤로',
    loading: '불러오는 중…',
    retry: '다시 불러오기',
    errorGeneric: '통신에 실패했습니다',
    loadFailed: '불러오기에 실패했습니다',
  },
  languagePicker: {
    buttonLabel: '언어 설정',
    title: '언어 선택',
    autoOption: '기기 언어에 맞춤 (자동)',
  },
  home: {
    tagline: ['끊임없이 몰려오는 자극을 처리하라.', '빠르고 정확하게.\n지시를 놓치지 마라.'],
    modeSub: {
      rush: '100%를 노려라',
      endless: '단 한 번의 실수도 용납되지 않는다',
      battle: '전 세계 플레이어와 1대1',
    },
    bestScoreLine: (bestPercent) => `최고 기록: DOPA 점수 ${bestPercent}%`,
    campaignBanner: (priceYen, daysLeft) => `출시 기념가 ¥${priceYen.toLocaleString()}로 DOPA PASS (남은 ${daysLeft}일)`,
    friendsButtonLabel: (unreadCount) => (unreadCount > 0 ? `FRIENDS (읽지 않음 ${unreadCount}건)` : 'FRIENDS'),
  },
  ranking: rankingKo,
  heart: heartKo,
  shareLanding: shareLandingKo,
  navChrome: navChromeKo,
  pass: passKo,
  profile: profileKo,
  challengeGame: challengeGameKo,
  achievementText: achievementTextKo,
  titleText: titleTextKo,
  passTitleText: passTitleTextKo,
  titleRarity: titleRarityKo,
  challengeLetter: challengeLetterKo,
  achievementScreen: achievementScreenKo,
  questionTextFinalB: questionTextFinalBKo,
  questionTextFinalA: questionTextFinalAKo,
  questionTextTop: questionTextTopKo,
  questionTextC500: questionTextC500Ko,
  resultShare: resultShareKo,
  rushResult: rushResultKo,
  endlessPlay: endlessPlayKo,
  battleHome: battleHomeKo,
  battleShared: battleSharedKo,
  privateRoom: privateRoomKo,
  friendsHome: friendsHomeKo,
  signIn: signInKo,
  challengeInfoModal: challengeInfoModalKo,
  roomInviteBanner: roomInviteBannerKo,
  titleChrome: titleChromeKo,
  achievementUnlockBanner: achievementUnlockBannerKo,
  playHud: playHudKo,
  resultComment: resultCommentKo,
  crimeRecord: crimeRecordKo,
  ogShare: ogShareKo,
  challengeDecidedBy: challengeDecidedByKo,
  mockAd: mockAdKo,
}
