import type { Dictionary } from '../dictionary'
import { rankingEs } from '../sections/ranking.es'
import { heartEs } from '../sections/heart.es'
import { shareLandingEs } from '../sections/shareLanding.es'
import { navChromeEs } from '../sections/navChrome.es'
import { passEs } from '../sections/pass.es'
import { profileEs } from '../sections/profile.es'
import { challengeGameEs } from '../sections/challengeGame.es'
import { achievementTextEs } from '../sections/achievementText.es'
import { titleTextEs } from '../sections/titleText.es'
import { passTitleTextEs } from '../sections/passTitleText.es'
import { titleRarityEs } from '../sections/titleRarity.es'
import { challengeLetterEs } from '../sections/challengeLetter.es'
import { achievementScreenEs } from '../sections/achievementScreen.es'
import { questionTextFinalBEs } from '../sections/questionTextFinalB.es'
import { questionTextFinalAEs } from '../sections/questionTextFinalA.es'
import { questionTextTopEs } from '../sections/questionTextTop.es'
import { questionTextC500Es } from '../sections/questionTextC500.es'
import { resultShareEs } from '../sections/resultShare.es'
import { rushResultEs } from '../sections/rushResult.es'
import { endlessPlayEs } from '../sections/endlessPlay.es'
import { battleHomeEs } from '../sections/battleHome.es'
import { battleSharedEs } from '../sections/battleShared.es'
import { privateRoomEs } from '../sections/privateRoom.es'
import { friendsHomeEs } from '../sections/friendsHome.es'
import { signInEs } from '../sections/signIn.es'
import { challengeInfoModalEs } from '../sections/challengeInfoModal.es'
import { roomInviteBannerEs } from '../sections/roomInviteBanner.es'
import { titleChromeEs } from '../sections/titleChrome.es'
import { achievementUnlockBannerEs } from '../sections/achievementUnlockBanner.es'
import { playHudEs } from '../sections/playHud.es'
import { resultCommentEs } from '../sections/resultComment.es'
import { crimeRecordEs } from '../sections/crimeRecord.es'
import { ogShareEs } from '../sections/ogShare.es'
import { challengeDecidedByEs } from '../sections/challengeDecidedBy.es'
import { mockAdEs } from '../sections/mockAd.es'

export const es: Dictionary = {
  common: {
    close: 'Cerrar',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    delete: 'Eliminar',
    back: 'Atrás',
    loading: 'Cargando…',
    retry: 'Recargar',
    errorGeneric: 'Error de conexión',
    loadFailed: 'Error al cargar',
  },
  languagePicker: {
    buttonLabel: 'Idioma',
    title: 'Selecciona un idioma',
    autoOption: 'Usar idioma del dispositivo (auto)',
  },
  home: {
    tagline: ['Evita la ráfaga de estímulos que se acerca.', 'Rápido y preciso.\nNo te pierdas ninguna instrucción.'],
    modeSub: {
      rush: 'Llega al 100%',
      endless: 'No se permite ningún error',
      battle: 'Duelos 1 contra 1 con todo el mundo',
    },
    bestScoreLine: (bestPercent) => `Mejor marca: puntuación DOPA ${bestPercent}%`,
    campaignBanner: (priceYen, daysLeft) => `Precio de lanzamiento ¥${priceYen.toLocaleString()} por DOPA PASS (quedan ${daysLeft} días)`,
    friendsButtonLabel: (unreadCount) => (unreadCount > 0 ? `FRIENDS (${unreadCount} sin leer)` : 'FRIENDS'),
  },
  ranking: rankingEs,
  heart: heartEs,
  shareLanding: shareLandingEs,
  navChrome: navChromeEs,
  pass: passEs,
  profile: profileEs,
  challengeGame: challengeGameEs,
  achievementText: achievementTextEs,
  titleText: titleTextEs,
  passTitleText: passTitleTextEs,
  titleRarity: titleRarityEs,
  challengeLetter: challengeLetterEs,
  achievementScreen: achievementScreenEs,
  questionTextFinalB: questionTextFinalBEs,
  questionTextFinalA: questionTextFinalAEs,
  questionTextTop: questionTextTopEs,
  questionTextC500: questionTextC500Es,
  resultShare: resultShareEs,
  rushResult: rushResultEs,
  endlessPlay: endlessPlayEs,
  battleHome: battleHomeEs,
  battleShared: battleSharedEs,
  privateRoom: privateRoomEs,
  friendsHome: friendsHomeEs,
  signIn: signInEs,
  challengeInfoModal: challengeInfoModalEs,
  roomInviteBanner: roomInviteBannerEs,
  titleChrome: titleChromeEs,
  achievementUnlockBanner: achievementUnlockBannerEs,
  playHud: playHudEs,
  resultComment: resultCommentEs,
  crimeRecord: crimeRecordEs,
  ogShare: ogShareEs,
  challengeDecidedBy: challengeDecidedByEs,
  mockAd: mockAdEs,
}
