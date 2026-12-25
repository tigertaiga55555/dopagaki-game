import type { ChallengeGameDict } from './challengeGame'

export const challengeGameEs: ChallengeGameDict = {
  play: {
    topLabel: 'Desafío Rompe Límites',
    checkpointSecured: (percent) => `CHECKPOINT ${percent}% asegurado`,
    checkpoint300Hint: 'Inversión de subrayado, hasta 2 puntos—',
    checkpoint400Hint: 'Desde aquí, 1 MISS termina todo. Quedan 100%—',
    finalQuestionHint: 'Queda 1 pregunta',
  },
  intro: {
    nextButton: 'Siguiente',
    startButton: 'Desafiar el 500%',
    page1: {
      beyondTagline: 'Más allá del 200%',
      coreRuleLine1: 'Las palabras subrayadas',
      coreRuleLine2: 'se leen al revés',
      exampleLabel: 'Ejemplo de pregunta',
      exampleBefore: 'Pulsa el número más ',
      exampleHighlighted: 'grande',
      exampleAfter: '',
      exampleAnswer: `En realidad, lo correcto es el "número más pequeño"`,
      noUnderlineRule: 'Las palabras sin subrayar se leen tal cual están escritas.',
      judgeEachTime: 'Cada vez, detectar si hay subrayado es el corazón de este desafío.',
    },
    page2: {
      heading: 'Reglas por nivel',
      tier1: {
        range: '200–299%',
        title: '1 inversión de subrayado',
        detail: 'Solo un punto de la pregunta se invierte (a veces ninguno)',
      },
      tier2: {
        range: '300–399%',
        title: 'Hasta 2 inversiones de subrayado',
        detail: 'CHECKPOINT 300% — nunca volverás a bajar de 300%',
      },
      tier3: {
        range: '400–499%',
        title: 'Condiciones múltiples + inversión de subrayado',
        detail: 'CHECKPOINT 400% — nunca volverás a bajar de 400%',
      },
      tier4: {
        range: '500%',
        title: 'ABSOLUTE CLEAR',
        detail: 'Clear perfecto. El punto más alto del juego.',
      },
    },
    page3: {
      heading: 'Reglas de MISS',
      missPenalty: (percent) => `MISS −${percent}%`,
      tier3Rule: '1 MISS y se acaba — bajas a 400%',
      footer: (gainPercent) => `Cada respuesta correcta suma +${gainPercent}%. Una vez asegurado un checkpoint, nunca bajarás de él.`,
    },
  },
}
