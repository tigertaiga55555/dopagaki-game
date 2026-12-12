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
}
