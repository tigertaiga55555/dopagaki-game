import type { Dictionary } from '../dictionary'
import { rankingPt } from '../sections/ranking.pt'
import { heartPt } from '../sections/heart.pt'
import { shareLandingPt } from '../sections/shareLanding.pt'
import { navChromePt } from '../sections/navChrome.pt'
import { passPt } from '../sections/pass.pt'
import { profilePt } from '../sections/profile.pt'
import { challengeGamePt } from '../sections/challengeGame.pt'
import { achievementTextPt } from '../sections/achievementText.pt'
import { titleTextPt } from '../sections/titleText.pt'
import { passTitleTextPt } from '../sections/passTitleText.pt'
import { titleRarityPt } from '../sections/titleRarity.pt'
import { challengeLetterPt } from '../sections/challengeLetter.pt'
import { achievementScreenPt } from '../sections/achievementScreen.pt'
import { questionTextFinalBPt } from '../sections/questionTextFinalB.pt'
import { questionTextFinalAPt } from '../sections/questionTextFinalA.pt'
import { questionTextTopPt } from '../sections/questionTextTop.pt'
import { questionTextC500Pt } from '../sections/questionTextC500.pt'
import { resultSharePt } from '../sections/resultShare.pt'
import { rushResultPt } from '../sections/rushResult.pt'
import { endlessPlayPt } from '../sections/endlessPlay.pt'
import { battleHomePt } from '../sections/battleHome.pt'
import { battleSharedPt } from '../sections/battleShared.pt'
import { privateRoomPt } from '../sections/privateRoom.pt'
import { friendsHomePt } from '../sections/friendsHome.pt'
import { signInPt } from '../sections/signIn.pt'
import { challengeInfoModalPt } from '../sections/challengeInfoModal.pt'
import { roomInviteBannerPt } from '../sections/roomInviteBanner.pt'
import { titleChromePt } from '../sections/titleChrome.pt'
import { achievementUnlockBannerPt } from '../sections/achievementUnlockBanner.pt'
import { playHudPt } from '../sections/playHud.pt'
import { resultCommentPt } from '../sections/resultComment.pt'
import { crimeRecordPt } from '../sections/crimeRecord.pt'
import { ogSharePt } from '../sections/ogShare.pt'
import { challengeDecidedByPt } from '../sections/challengeDecidedBy.pt'
import { mockAdPt } from '../sections/mockAd.pt'

export const pt: Dictionary = {
  common: {
    close: 'Fechar',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    delete: 'Excluir',
    back: 'Voltar',
    loading: 'Carregando…',
    retry: 'Recarregar',
    errorGeneric: 'Falha na conexão',
    loadFailed: 'Falha ao carregar',
  },
  languagePicker: {
    buttonLabel: 'Idioma',
    title: 'Selecione o idioma',
    autoOption: 'Usar idioma do dispositivo (automático)',
  },
  home: {
    tagline: ['Esquive da avalanche de estímulos que vem em sua direção.', 'Seja rápido e preciso.\nNão perca nenhuma instrução.'],
    modeSub: {
      rush: 'Alcance 100%',
      endless: 'Nenhum erro é permitido',
      battle: 'Duelos 1 contra 1 com o mundo todo',
    },
    bestScoreLine: (bestPercent) => `Melhor marca: pontuação DOPA ${bestPercent}%`,
    campaignBanner: (priceYen, daysLeft) => `Preço de lançamento ¥${priceYen.toLocaleString()} pelo DOPA PASS (faltam ${daysLeft} dias)`,
    friendsButtonLabel: (unreadCount) => (unreadCount > 0 ? `FRIENDS (${unreadCount} não lidas)` : 'FRIENDS'),
  },
  ranking: rankingPt,
  heart: heartPt,
  shareLanding: shareLandingPt,
  navChrome: navChromePt,
  pass: passPt,
  profile: profilePt,
  challengeGame: challengeGamePt,
  achievementText: achievementTextPt,
  titleText: titleTextPt,
  passTitleText: passTitleTextPt,
  titleRarity: titleRarityPt,
  challengeLetter: challengeLetterPt,
  achievementScreen: achievementScreenPt,
  questionTextFinalB: questionTextFinalBPt,
  questionTextFinalA: questionTextFinalAPt,
  questionTextTop: questionTextTopPt,
  questionTextC500: questionTextC500Pt,
  resultShare: resultSharePt,
  rushResult: rushResultPt,
  endlessPlay: endlessPlayPt,
  battleHome: battleHomePt,
  battleShared: battleSharedPt,
  privateRoom: privateRoomPt,
  friendsHome: friendsHomePt,
  signIn: signInPt,
  challengeInfoModal: challengeInfoModalPt,
  roomInviteBanner: roomInviteBannerPt,
  titleChrome: titleChromePt,
  achievementUnlockBanner: achievementUnlockBannerPt,
  playHud: playHudPt,
  resultComment: resultCommentPt,
  crimeRecord: crimeRecordPt,
  ogShare: ogSharePt,
  challengeDecidedBy: challengeDecidedByPt,
  mockAd: mockAdPt,
}
