import type { ChallengeGameDict } from './challengeGame'

export const challengeGameId: ChallengeGameDict = {
  play: {
    topLabel: 'Tantangan Lewati Batas',
    checkpointSecured: (percent) => `CHECKPOINT ${percent}% aman`,
    checkpoint300Hint: 'Pembalikan garis bawah, maks 2 titik—',
    checkpoint400Hint: 'Dari sini, 1 MISS langsung tamat. Tersisa 100%—',
    finalQuestionHint: 'Tersisa 1 soal',
  },
  intro: {
    nextButton: 'Lanjut',
    startButton: 'Tantang 500%',
    page1: {
      beyondTagline: 'Melampaui 200%',
      coreRuleLine1: 'Kata yang digarisbawahi',
      coreRuleLine2: 'dibaca sebagai kebalikannya',
      exampleLabel: 'Contoh soal',
      exampleBefore: 'Tekan angka paling ',
      exampleHighlighted: 'besar',
      exampleAfter: '',
      exampleAnswer: `Sebenarnya, jawaban yang benar adalah "angka paling kecil"`,
      noUnderlineRule: 'Kata tanpa garis bawah dibaca sesuai tulisannya.',
      judgeEachTime: 'Setiap kali, mengenali ada garis bawah atau tidak adalah inti dari challenge ini.',
    },
    page2: {
      heading: 'Aturan per tingkat',
      tier1: {
        range: '200–299%',
        title: '1 pembalikan garis bawah',
        detail: 'Hanya 1 titik dalam soal yang dibalik (kadang tidak ada sama sekali)',
      },
      tier2: {
        range: '300–399%',
        title: 'Maks 2 pembalikan garis bawah',
        detail: 'CHECKPOINT 300% — tidak akan pernah turun di bawah 300% lagi',
      },
      tier3: {
        range: '400–499%',
        title: 'Beberapa kondisi + pembalikan garis bawah',
        detail: 'CHECKPOINT 400% — tidak akan pernah turun di bawah 400% lagi',
      },
      tier4: {
        range: '500%',
        title: 'ABSOLUTE CLEAR',
        detail: 'Clear sempurna. Titik tertinggi dalam game.',
      },
    },
    page3: {
      heading: 'Aturan MISS',
      missPenalty: (percent) => `MISS −${percent}%`,
      tier3Rule: '1 MISS langsung tamat — turun ke 400%',
      footer: (gainPercent) => `Setiap jawaban benar menambah +${gainPercent}%. Begitu checkpoint diamankan, kamu tidak akan pernah turun di bawahnya.`,
    },
  },
}
