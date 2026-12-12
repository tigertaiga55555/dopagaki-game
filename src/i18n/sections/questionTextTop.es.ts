import type { QuestionTextTopDict } from './questionTextTop'

export const questionTextTopEs: QuestionTextTopDict = {
  arrowSwipe: {
    instruction: '¡Desliza en la\ndirección de la flecha!',
  },
  biggerShape: {
    instruction: '¡Toca el círculo más grande!',
  },
  bonusTime: {
    tapNow: '¡¡¡¡TOCA SIN PARAR!!!!',
  },
  clearNotifications: {
    onlyClear: (symbol) => `¡Borra solo los avisos de ${symbol}!`,
  },
  color: {
    pressSymbol: (symbol) => `¡Toca ${symbol}!`,
  },
  colorWord: {
    sub: 'Ignora lo que dice la palabra',
    instruction: '¡Toca la\nforma que ves!',
    shapeWord: (shape) => ({ circle: 'círculo', triangle: 'triángulo', square: 'cuadrado', cross: 'aspa' })[shape],
  },
  differentOne: {
    instruction: '¡Toca la forma diferente!',
  },
  dragGoal: {
    instruction: '¡Arrastra la bola\nhasta la meta!',
  },
  evenNumber: {
    instruction: '¡Toca el número par!',
  },
  fewerSide: {
    instruction: '¡Toca el lado con menos puntos!',
  },
  flashSpot: {
    instruction: '¡Toca el círculo que brilló!',
  },
  findTarget: {
    findEmoji: (emoji) => `¡Encuentra ${emoji}!`,
  },
  foodSort: {
    foodHint: 'Comida → desliza a la izquierda',
    otherHint: 'Otros → desliza a la derecha',
    nudge: '¡Desliza ← o →!',
  },
  goWait: {
    pressWhenAppears: (symbol) => `¡Toca cuando aparezca ${symbol}!`,
  },
  holdPress: {
    sub: 'Soltar es fallar',
    instruction: '¡Mantén presionado\nsin soltar!',
  },
  math: {
    sub: 'Toca el resultado correcto',
    equation: (a, b) => `${a} + ${b} = ?`,
  },
  moreSide: {
    instruction: '¡Toca el lado con más puntos!',
  },
  noPress: {
    instruction: '¡No toques!',
  },
  notifRush: {
    onlySymbol: (symbol) => `¡Borra solo ${symbol}!`,
  },
  numberExtreme: {
    pressMax: '¡Toca el número más grande!',
    pressMin: '¡Toca el número más pequeño!',
  },
  oddNumber: {
    instruction: '¡Toca el número impar!',
  },
  oddOneOut: {
    instruction: '¡Toca el que no pertenece!',
  },
  popTarget: {
    instruction: '¡Toca el círculo\nque aparece!',
  },
  rapidStop: {
    tapBadge: '🟢 Toca',
    bigTap: '¡Toca!',
  },
  releaseZone: {
    instruction: '¡Suelta dentro de la zona!',
  },
  repeatTap: {
    countingSub: 'Detente en el número exacto',
    confirmStopSub: 'Espera sin tocar',
    stopNow: '¡Detente!',
    tapCount: (required) => `¡Toca ${required} veces!`,
  },
  reverseArrowSwipe: {
    sub: 'Desliza hacia el lado contrario',
    instruction: '¡Desliza al contrario\nde la flecha!',
  },
  rps: {
    sub: 'Responde correctamente a su mano',
    instructionLabel: {
      win: '¡Gana!',
      lose: '¡Pierde!',
      tie: '¡Empata!',
    },
  },
  sameOne: {
    instruction: '¡Toca el que aparece dos veces!',
  },
  selectionProgress: {
    progress: (done, total) => `Seleccionado ${done} / ${total}`,
  },
  sequenceTap: {
    instruction: '¡Toca en orden:\n1 → 2 → 3 → 4!',
  },
  shortVideoSwipe: {
    instruction: '¡Desliza hacia arriba 3 veces!',
    remainingCount: (remaining) => `Quedan ${remaining}`,
    done: '¡Listo!',
  },
  skipWait: {
    instruction: '¡Toca cuando aparezca SKIP!',
    countdown: (count) => `SKIP en ${count}`,
  },
  spotChange: {
    beforeChange: '¡Toca cuando cambie la imagen!',
    afterChange: '¡Toca la imagen que cambió!',
  },
  stopAt100: {
    stopRange: (low, high) => `¡Para entre ${low} y ${high}!`,
  },
  swipe: {
    direction: (id) =>
      ({
        up: '¡Desliza hacia arriba!',
        down: '¡Desliza hacia abajo!',
        left: '¡Desliza hacia la izquierda!',
        right: '¡Desliza hacia la derecha!',
      })[id],
  },
}
