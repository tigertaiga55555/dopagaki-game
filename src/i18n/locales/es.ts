import type { Dictionary } from '../dictionary'
import { rankingEs } from '../sections/ranking.es'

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
}
