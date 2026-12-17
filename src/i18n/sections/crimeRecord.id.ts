import type { CrimeRecordDict } from './crimeRecord'

export const crimeRecordId: CrimeRecordDict = {
  comboLostToNoPress: (combo) => `Kehilangan combo ${combo} karena jebakan`,
  noPressFails: (total, fails) => `Menekan "Jangan Tekan" ${fails} dari ${total} kali`,
  maxTapsInOneSecond: (taps) => `${taps} ketukan dalam 1 detik`,
  fastestReaction: (sec) => `Reaksi tercepat: ${sec} detik`,
  maxCombo: (combo) => `Combo maksimum: ${combo}`,
  earlyPress: (count) => `Menekan GO/SKIP lebih cepat sebanyak ${count} kali`,
  overPress: (count) => `Melebihi jumlah tekanan yang ditentukan sebanyak ${count} kali`,
  stopAt100: (stopped) => `Berhenti di 100 → malah berhenti di ${stopped}`,
  notificationClearRed: (count, sec) => `Membersihkan ${count} notifikasi merah dalam ${sec} detik`,
  sequenceTap: (sec) => `Menyelesaikan 1→4 dalam ${sec} detik`,
  findTarget: (icon, sec) => `Menemukan ${icon} dalam ${sec} detik`,
  releaseZoneOver: (ms) => `Melewati zona hijau sebesar ${ms}ms`,
  shortVideoSkip: (sec) => `Melewati 3 video pendek dalam ${sec} detik`,
  colorWordFooled: (count) => `Tertipu warna teks sebanyak ${count} kali`,
  notifRush: (count, sec) => `Membersihkan ${count} notifikasi dalam ${sec} detik`,
  rapidStopRedTaps: (count) => `Menekan ${count} kali saat STOP`,
}
