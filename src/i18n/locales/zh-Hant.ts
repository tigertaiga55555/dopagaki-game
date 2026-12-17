import type { Dictionary } from '../dictionary'
import { rankingZhHant } from '../sections/ranking.zh-Hant'
import { heartZhHant } from '../sections/heart.zh-Hant'
import { shareLandingZhHant } from '../sections/shareLanding.zh-Hant'
import { navChromeZhHant } from '../sections/navChrome.zh-Hant'
import { passZhHant } from '../sections/pass.zh-Hant'
import { profileZhHant } from '../sections/profile.zh-Hant'
import { challengeGameZhHant } from '../sections/challengeGame.zh-Hant'
import { achievementTextZhHant } from '../sections/achievementText.zh-Hant'
import { titleTextZhHant } from '../sections/titleText.zh-Hant'
import { passTitleTextZhHant } from '../sections/passTitleText.zh-Hant'
import { titleRarityZhHant } from '../sections/titleRarity.zh-Hant'
import { challengeLetterZhHant } from '../sections/challengeLetter.zh-Hant'
import { achievementScreenZhHant } from '../sections/achievementScreen.zh-Hant'
import { questionTextFinalBZhHant } from '../sections/questionTextFinalB.zh-Hant'
import { questionTextFinalAZhHant } from '../sections/questionTextFinalA.zh-Hant'
import { questionTextTopZhHant } from '../sections/questionTextTop.zh-Hant'
import { questionTextC500ZhHant } from '../sections/questionTextC500.zh-Hant'
import { resultShareZhHant } from '../sections/resultShare.zh-Hant'
import { rushResultZhHant } from '../sections/rushResult.zh-Hant'
import { endlessPlayZhHant } from '../sections/endlessPlay.zh-Hant'
import { battleHomeZhHant } from '../sections/battleHome.zh-Hant'
import { battleSharedZhHant } from '../sections/battleShared.zh-Hant'
import { privateRoomZhHant } from '../sections/privateRoom.zh-Hant'
import { friendsHomeZhHant } from '../sections/friendsHome.zh-Hant'
import { signInZhHant } from '../sections/signIn.zh-Hant'
import { challengeInfoModalZhHant } from '../sections/challengeInfoModal.zh-Hant'
import { roomInviteBannerZhHant } from '../sections/roomInviteBanner.zh-Hant'
import { titleChromeZhHant } from '../sections/titleChrome.zh-Hant'
import { achievementUnlockBannerZhHant } from '../sections/achievementUnlockBanner.zh-Hant'
import { playHudZhHant } from '../sections/playHud.zh-Hant'
import { resultCommentZhHant } from '../sections/resultComment.zh-Hant'
import { crimeRecordZhHant } from '../sections/crimeRecord.zh-Hant'
import { ogShareZhHant } from '../sections/ogShare.zh-Hant'
import { challengeDecidedByZhHant } from '../sections/challengeDecidedBy.zh-Hant'
import { mockAdZhHant } from '../sections/mockAd.zh-Hant'

export const zhHant: Dictionary = {
  common: {
    close: '關閉',
    cancel: '取消',
    confirm: '確認',
    delete: '刪除',
    back: '返回',
    loading: '載入中…',
    retry: '重新載入',
    errorGeneric: '通訊失敗',
    loadFailed: '載入失敗',
  },
  languagePicker: {
    buttonLabel: '語言設定',
    title: '選擇語言',
    autoOption: '跟隨裝置語言（自動）',
  },
  home: {
    tagline: ['躲開接連襲來的刺激。', '快速、精準。\n別錯過提示。'],
    modeSub: {
      rush: '衝擊100%',
      endless: '不允許任何失誤',
      battle: '與全世界玩家一對一對戰',
    },
    bestScoreLine: (bestPercent) => `個人最佳：DOPA分數 ${bestPercent}%`,
    campaignBanner: (priceYen, daysLeft) => `上市紀念價 ¥${priceYen.toLocaleString()} 購買DOPA PASS（剩餘${daysLeft}天）`,
    friendsButtonLabel: (unreadCount) => (unreadCount > 0 ? `FRIENDS（${unreadCount}則未讀）` : 'FRIENDS'),
  },
  ranking: rankingZhHant,
  heart: heartZhHant,
  shareLanding: shareLandingZhHant,
  navChrome: navChromeZhHant,
  pass: passZhHant,
  profile: profileZhHant,
  challengeGame: challengeGameZhHant,
  achievementText: achievementTextZhHant,
  titleText: titleTextZhHant,
  passTitleText: passTitleTextZhHant,
  titleRarity: titleRarityZhHant,
  challengeLetter: challengeLetterZhHant,
  achievementScreen: achievementScreenZhHant,
  questionTextFinalB: questionTextFinalBZhHant,
  questionTextFinalA: questionTextFinalAZhHant,
  questionTextTop: questionTextTopZhHant,
  questionTextC500: questionTextC500ZhHant,
  resultShare: resultShareZhHant,
  rushResult: rushResultZhHant,
  endlessPlay: endlessPlayZhHant,
  battleHome: battleHomeZhHant,
  battleShared: battleSharedZhHant,
  privateRoom: privateRoomZhHant,
  friendsHome: friendsHomeZhHant,
  signIn: signInZhHant,
  challengeInfoModal: challengeInfoModalZhHant,
  roomInviteBanner: roomInviteBannerZhHant,
  titleChrome: titleChromeZhHant,
  achievementUnlockBanner: achievementUnlockBannerZhHant,
  playHud: playHudZhHant,
  resultComment: resultCommentZhHant,
  crimeRecord: crimeRecordZhHant,
  ogShare: ogShareZhHant,
  challengeDecidedBy: challengeDecidedByZhHant,
  mockAd: mockAdZhHant,
}
