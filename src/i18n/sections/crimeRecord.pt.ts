import type { CrimeRecordDict } from './crimeRecord'

export const crimeRecordPt: CrimeRecordDict = {
  comboLostToNoPress: (combo) => `Perdeu um combo de ${combo} para uma pegadinha`,
  noPressFails: (total, fails) => `Apertou "Não aperte" ${fails} de ${total} vezes`,
  maxTapsInOneSecond: (taps) => `${taps} toques em 1 segundo`,
  fastestReaction: (sec) => `Reação mais rápida: ${sec}s`,
  maxCombo: (combo) => `Combo máximo: ${combo}`,
  earlyPress: (count) => `Se antecipou ao GO/SKIP ${count} vezes`,
  overPress: (count) => `Ultrapassou o número indicado de toques ${count} vezes`,
  stopAt100: (stopped) => `Pare em 100 → parou em ${stopped}`,
  notificationClearRed: (count, sec) => `Eliminou ${count} notificações vermelhas em ${sec}s`,
  sequenceTap: (sec) => `Resolveu 1→4 em ${sec}s`,
  findTarget: (icon, sec) => `Encontrou ${icon} em ${sec}s`,
  releaseZoneOver: (ms) => `Ultrapassou a zona verde em ${ms}ms`,
  shortVideoSkip: (sec) => `Pulou 3 vídeos curtos em ${sec}s`,
  colorWordFooled: (count) => `Foi enganado pela cor do texto ${count} vezes`,
  notifRush: (count, sec) => `Eliminou ${count} notificações em ${sec}s`,
  rapidStopRedTaps: (count) => `Apertou ${count} vezes durante o STOP`,
}
