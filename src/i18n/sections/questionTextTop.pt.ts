import type { QuestionTextTopDict } from './questionTextTop'

export const questionTextTopPt: QuestionTextTopDict = {
  arrowSwipe: {
    instruction: 'Deslize na direção\nda seta!',
  },
  biggerShape: {
    instruction: 'Toque no círculo maior!',
  },
  bonusTime: {
    tapNow: 'TOQUE SEM PARAR!!!!',
  },
  clearNotifications: {
    onlyClear: (symbol) => `Limpe só as notificações de ${symbol}!`,
  },
  color: {
    pressSymbol: (symbol) => `Toque em ${symbol}!`,
  },
  colorWord: {
    sub: 'Ignore o que a palavra diz',
    instruction: 'Toque na forma\nque você vê!',
    shapeWord: (shape) => ({ circle: 'círculo', triangle: 'triângulo', square: 'quadrado', cross: 'xis' })[shape],
  },
  differentOne: {
    instruction: 'Toque na forma diferente!',
  },
  dragGoal: {
    instruction: 'Arraste a bola\naté a meta!',
  },
  evenNumber: {
    instruction: 'Toque no número par!',
  },
  fewerSide: {
    instruction: 'Toque no lado com menos pontos!',
  },
  flashSpot: {
    instruction: 'Toque no círculo que brilhou!',
  },
  findTarget: {
    findEmoji: (emoji) => `Encontre ${emoji}!`,
  },
  foodSort: {
    foodHint: 'Comida → deslize para a esquerda',
    otherHint: 'Outros → deslize para a direita',
    nudge: 'Deslize para ← ou →!',
  },
  goWait: {
    pressWhenAppears: (symbol) => `Toque quando ${symbol} aparecer!`,
  },
  holdPress: {
    sub: 'Soltar é falhar',
    instruction: 'Mantenha pressionado\nsem soltar!',
  },
  math: {
    sub: 'Toque na resposta certa',
    equation: (a, b) => `${a} + ${b} = ?`,
  },
  moreSide: {
    instruction: 'Toque no lado com mais pontos!',
  },
  noPress: {
    instruction: 'Não toque!',
  },
  notifRush: {
    onlySymbol: (symbol) => `Limpe só ${symbol}!`,
  },
  numberExtreme: {
    pressMax: 'Toque no maior número!',
    pressMin: 'Toque no menor número!',
  },
  oddNumber: {
    instruction: 'Toque no número ímpar!',
  },
  oddOneOut: {
    instruction: 'Toque no que não combina!',
  },
  popTarget: {
    instruction: 'Toque no círculo\nque aparecer!',
  },
  rapidStop: {
    tapBadge: '🟢 Toque',
    bigTap: 'Toque!',
  },
  releaseZone: {
    instruction: 'Solte dentro da zona!',
  },
  repeatTap: {
    countingSub: 'Pare no número certo',
    confirmStopSub: 'Espere sem tocar',
    stopNow: 'Pare!',
    tapCount: (required) => `Toque ${required} vezes!`,
  },
  reverseArrowSwipe: {
    sub: 'Deslize para o lado contrário',
    instruction: 'Deslize ao contrário\nda seta!',
  },
  rps: {
    sub: 'Responda corretamente à mão dele',
    instructionLabel: {
      win: 'Vença!',
      lose: 'Perca!',
      tie: 'Empate!',
    },
  },
  sameOne: {
    instruction: 'Toque no que aparece duas vezes!',
  },
  selectionProgress: {
    progress: (done, total) => `Selecionado ${done} / ${total}`,
  },
  sequenceTap: {
    instruction: 'Toque na ordem:\n1 → 2 → 3 → 4!',
  },
  shortVideoSwipe: {
    instruction: 'Deslize para cima 3 vezes!',
    remainingCount: (remaining) => `Faltam ${remaining}`,
    done: 'Concluído!',
  },
  skipWait: {
    instruction: 'Toque quando SKIP aparecer!',
    countdown: (count) => `SKIP em ${count}`,
  },
  spotChange: {
    beforeChange: 'Toque quando a imagem mudar!',
    afterChange: 'Toque na imagem que mudou!',
  },
  stopAt100: {
    stopRange: (low, high) => `Pare entre ${low} e ${high}!`,
  },
  swipe: {
    direction: (id) =>
      ({
        up: 'Deslize para cima!',
        down: 'Deslize para baixo!',
        left: 'Deslize para a esquerda!',
        right: 'Deslize para a direita!',
      })[id],
  },
}
