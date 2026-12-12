import type { ChallengeGameDict } from './challengeGame'

export const challengeGamePt: ChallengeGameDict = {
  play: {
    topLabel: 'Desafio Quebra-Limites',
    checkpointSecured: (percent) => `CHECKPOINT ${percent}% garantido`,
    checkpoint300Hint: 'Inversão de sublinhado, até 2 pontos—',
    checkpoint400Hint: 'A partir daqui, 1 MISS encerra tudo. Faltam 100%—',
    finalQuestionHint: 'Falta 1 pergunta',
  },
  intro: {
    nextButton: 'Próximo',
    startButton: 'Desafiar os 500%',
    page1: {
      beyondTagline: 'Além dos 200%',
      coreRuleLine1: 'As palavras sublinhadas',
      coreRuleLine2: 'têm o sentido invertido',
      exampleLabel: 'Exemplo de pergunta',
      exampleBefore: 'Aperte o ',
      exampleHighlighted: 'maior',
      exampleAfter: ' número',
      exampleAnswer: `Na verdade, o certo é o "menor número"`,
      noUnderlineRule: 'Palavras sem sublinhado são lidas exatamente como estão escritas.',
      judgeEachTime: 'A cada rodada, identificar se há sublinhado é o coração deste desafio.',
    },
    page2: {
      heading: 'Regras por nível',
      tier1: {
        range: '200–299%',
        title: '1 inversão de sublinhado',
        detail: 'Só um ponto da pergunta se inverte (às vezes nenhum)',
      },
      tier2: {
        range: '300–399%',
        title: 'Até 2 inversões de sublinhado',
        detail: 'CHECKPOINT 300% — você nunca mais cai abaixo de 300%',
      },
      tier3: {
        range: '400–499%',
        title: 'Condições múltiplas + inversão de sublinhado',
        detail: 'CHECKPOINT 400% — você nunca mais cai abaixo de 400%',
      },
      tier4: {
        range: '500%',
        title: 'ABSOLUTE CLEAR',
        detail: 'Clear perfeito. O ponto mais alto do jogo.',
      },
    },
    page3: {
      heading: 'Regras de MISS',
      missPenalty: (percent) => `MISS −${percent}%`,
      tier3Rule: '1 MISS encerra tudo — cai para 400%',
      footer: (gainPercent) => `Cada resposta certa soma +${gainPercent}%. Depois de garantir um checkpoint, você nunca cai abaixo dele.`,
    },
  },
}
