import type { CrimeRecordDict } from './crimeRecord'

export const crimeRecordEs: CrimeRecordDict = {
  comboLostToNoPress: (combo) => `Perdiste un combo de ${combo} por una trampa`,
  noPressFails: (total, fails) => `Presionaste "No presionar" ${fails} de ${total} veces`,
  maxTapsInOneSecond: (taps) => `${taps} toques en 1 segundo`,
  fastestReaction: (sec) => `Reacción más rápida: ${sec}s`,
  maxCombo: (combo) => `Combo máximo: ${combo}`,
  earlyPress: (count) => `Te adelantaste a GO/SKIP ${count} veces`,
  overPress: (count) => `Superaste el número indicado de pulsaciones ${count} veces`,
  stopAt100: (stopped) => `Detente en 100 → te detuviste en ${stopped}`,
  notificationClearRed: (count, sec) => `Eliminaste ${count} notificaciones rojas en ${sec}s`,
  sequenceTap: (sec) => `Resolviste 1→4 en ${sec}s`,
  findTarget: (icon, sec) => `Encontraste ${icon} en ${sec}s`,
  releaseZoneOver: (ms) => `Te pasaste de la zona verde por ${ms}ms`,
  shortVideoSkip: (sec) => `Te saltaste 3 vídeos cortos en ${sec}s`,
  colorWordFooled: (count) => `Te engañó el color del texto ${count} veces`,
  notifRush: (count, sec) => `Eliminaste ${count} notificaciones en ${sec}s`,
  rapidStopRedTaps: (count) => `Presionaste ${count} veces durante STOP`,
}
