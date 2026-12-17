import type { Dictionary } from '../dictionary'
import { rankingZhHans } from '../sections/ranking.zh-Hans'
import { heartZhHans } from '../sections/heart.zh-Hans'
import { shareLandingZhHans } from '../sections/shareLanding.zh-Hans'
import { navChromeZhHans } from '../sections/navChrome.zh-Hans'
import { passZhHans } from '../sections/pass.zh-Hans'
import { profileZhHans } from '../sections/profile.zh-Hans'
import { challengeGameZhHans } from '../sections/challengeGame.zh-Hans'
import { achievementTextZhHans } from '../sections/achievementText.zh-Hans'
import { titleTextZhHans } from '../sections/titleText.zh-Hans'
import { passTitleTextZhHans } from '../sections/passTitleText.zh-Hans'
import { titleRarityZhHans } from '../sections/titleRarity.zh-Hans'
import { challengeLetterZhHans } from '../sections/challengeLetter.zh-Hans'
import { achievementScreenZhHans } from '../sections/achievementScreen.zh-Hans'
import { questionTextFinalBZhHans } from '../sections/questionTextFinalB.zh-Hans'
import { questionTextFinalAZhHans } from '../sections/questionTextFinalA.zh-Hans'
import { questionTextTopZhHans } from '../sections/questionTextTop.zh-Hans'
import { questionTextC500ZhHans } from '../sections/questionTextC500.zh-Hans'
import { resultShareZhHans } from '../sections/resultShare.zh-Hans'
import { rushResultZhHans } from '../sections/rushResult.zh-Hans'
import { endlessPlayZhHans } from '../sections/endlessPlay.zh-Hans'
import { battleHomeZhHans } from '../sections/battleHome.zh-Hans'
import { battleSharedZhHans } from '../sections/battleShared.zh-Hans'
import { privateRoomZhHans } from '../sections/privateRoom.zh-Hans'
import { friendsHomeZhHans } from '../sections/friendsHome.zh-Hans'
import { signInZhHans } from '../sections/signIn.zh-Hans'
import { challengeInfoModalZhHans } from '../sections/challengeInfoModal.zh-Hans'
import { roomInviteBannerZhHans } from '../sections/roomInviteBanner.zh-Hans'
import { titleChromeZhHans } from '../sections/titleChrome.zh-Hans'
import { achievementUnlockBannerZhHans } from '../sections/achievementUnlockBanner.zh-Hans'
import { playHudZhHans } from '../sections/playHud.zh-Hans'
import { resultCommentZhHans } from '../sections/resultComment.zh-Hans'
import { crimeRecordZhHans } from '../sections/crimeRecord.zh-Hans'
import { ogShareZhHans } from '../sections/ogShare.zh-Hans'
import { challengeDecidedByZhHans } from '../sections/challengeDecidedBy.zh-Hans'
import { mockAdZhHans } from '../sections/mockAd.zh-Hans'

export const zhHans: Dictionary = {
  common: {
    close: '关闭',
    cancel: '取消',
    confirm: '确认',
    delete: '删除',
    back: '返回',
    loading: '加载中…',
    retry: '重新加载',
    errorGeneric: '通信失败',
    loadFailed: '加载失败',
  },
  languagePicker: {
    buttonLabel: '语言设置',
    title: '选择语言',
    autoOption: '跟随设备语言（自动）',
  },
  home: {
    tagline: ['躲开接连袭来的刺激。', '快速、精准。\n不要错过提示。'],
    modeSub: {
      rush: '冲击100%',
      endless: '不允许任何失误',
      battle: '与全世界玩家一对一对战',
    },
    bestScoreLine: (bestPercent) => `个人最佳：DOPA分数 ${bestPercent}%`,
    campaignBanner: (priceYen, daysLeft) => `发售纪念价 ¥${priceYen.toLocaleString()} 购买DOPA PASS（剩余${daysLeft}天）`,
    friendsButtonLabel: (unreadCount) => (unreadCount > 0 ? `FRIENDS（${unreadCount}条未读）` : 'FRIENDS'),
  },
  ranking: rankingZhHans,
  heart: heartZhHans,
  shareLanding: shareLandingZhHans,
  navChrome: navChromeZhHans,
  pass: passZhHans,
  profile: profileZhHans,
  challengeGame: challengeGameZhHans,
  achievementText: achievementTextZhHans,
  titleText: titleTextZhHans,
  passTitleText: passTitleTextZhHans,
  titleRarity: titleRarityZhHans,
  challengeLetter: challengeLetterZhHans,
  achievementScreen: achievementScreenZhHans,
  questionTextFinalB: questionTextFinalBZhHans,
  questionTextFinalA: questionTextFinalAZhHans,
  questionTextTop: questionTextTopZhHans,
  questionTextC500: questionTextC500ZhHans,
  resultShare: resultShareZhHans,
  rushResult: rushResultZhHans,
  endlessPlay: endlessPlayZhHans,
  battleHome: battleHomeZhHans,
  battleShared: battleSharedZhHans,
  privateRoom: privateRoomZhHans,
  friendsHome: friendsHomeZhHans,
  signIn: signInZhHans,
  challengeInfoModal: challengeInfoModalZhHans,
  roomInviteBanner: roomInviteBannerZhHans,
  titleChrome: titleChromeZhHans,
  achievementUnlockBanner: achievementUnlockBannerZhHans,
  playHud: playHudZhHans,
  resultComment: resultCommentZhHans,
  crimeRecord: crimeRecordZhHans,
  ogShare: ogShareZhHans,
  challengeDecidedBy: challengeDecidedByZhHans,
  mockAd: mockAdZhHans,
}
