import type { AchievementTextEntry } from './achievementText'

export const achievementTextEndlessPt: Record<string, AchievementTextEntry> = {
  endlessBeginner10: { name: 'Aquecimento completo', description: 'Acerte 10 respostas consecutivas no ENDLESS iniciante' },
  endlessBeginner25: { name: 'Dedos imparáveis', description: 'Acerte 25 respostas consecutivas no ENDLESS iniciante' },
  endlessBeginner50: { name: 'Entrou no ritmo', description: 'Acerte 50 respostas consecutivas no ENDLESS iniciante' },
  endlessBeginner100: { name: 'Movimento perpétuo', description: 'Acerte 100 respostas consecutivas no ENDLESS iniciante' },
  endlessBeginner150: { name: 'Como terminar o nível iniciante', description: 'Acerte 150 respostas consecutivas no ENDLESS iniciante' },
  endlessIntermediate5: { name: 'Concentração iniciada', description: 'Acerte 5 respostas consecutivas no ENDLESS intermediário' },
  endlessIntermediate15: { name: 'Afiado ao extremo', description: 'Acerte 15 respostas consecutivas no ENDLESS intermediário' },
  endlessIntermediate30: { name: 'Apneia', description: 'Acerte 30 respostas consecutivas no ENDLESS intermediário' },
  endlessIntermediate50: { name: 'Dominador do intermediário', description: 'Acerte 50 respostas consecutivas no ENDLESS intermediário' },
  endlessIntermediate75: { name: 'Encarnação da concentração', description: 'Acerte 75 respostas consecutivas no ENDLESS intermediário' },
  endlessIntermediate100: { name: 'Estado de fluxo total', description: 'Acerte 100 respostas consecutivas no ENDLESS intermediário' },
  endlessAdvanced3: { name: 'Bem-vindo à zona de perigo', description: 'Acerte 3 respostas consecutivas no ENDLESS avançado' },
  endlessAdvanced10: { name: 'Cérebro da virada', description: 'Acerte 10 respostas consecutivas no ENDLESS avançado' },
  endlessAdvanced20: { name: 'Furando o sinal vermelho', description: 'Acerte 20 respostas consecutivas no ENDLESS avançado' },
  endlessAdvanced30: { name: 'DANGER SURVIVOR', description: 'Acerte 30 respostas consecutivas no ENDLESS avançado' },
  endlessAdvanced50: { name: 'Graduou-se da humanidade', description: 'Acerte 50 respostas consecutivas no ENDLESS avançado' },
  endlessTripleCrown: {
    name: 'Tríplice coroa',
    description:
      'Alcance suas três melhores marcas pessoais ao mesmo tempo: 150 seguidas no ENDLESS iniciante, 100 no intermediário e 50 no avançado',
    hint: 'Três dificuldades. Só quem viu todos os picos pode reivindicar este título.',
  },
  endlessAdvanced100: {
    name: 'Certificado inumano',
    description: 'Acerte 100 respostas consecutivas no ENDLESS avançado',
    hint: 'Parece que, além da graduação, ainda há mais pela frente.',
  },
}
