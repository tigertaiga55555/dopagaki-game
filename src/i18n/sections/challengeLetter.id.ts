import type { ChallengeLetterDict } from './challengeLetter'

export const challengeLetterId: ChallengeLetterDict = {
  modeLabel: {
    normal: 'Mode Normal',
    finalTrial: 'FINAL DOPA TRIAL',
    challenge500: 'LIMIT BREAK',
    endless: 'ENDLESS',
  },
  modeLabelWithRange: {
    normal: 'Mode Normal (0–120%)',
    finalTrial: 'FINAL DOPA TRIAL (120–200%)',
    challenge500: 'LIMIT BREAK (200–500%)',
    endless: 'ENDLESS',
  },

  shared: {
    backToHomeButton: 'Kembali ke Beranda',
    viewHistoryButton: 'Lihat Riwayat Tantangan',
    streakCount: (count) => `${count} STREAK`,
    percentValue: (value) => `${value}%`,
    freeUserHistoryLimitNotice: 'Pengguna gratis hanya bisa melihat 5 percobaan terakhir. Dapatkan DOPA PASS untuk melihat riwayat lengkap.',
    listLoading: 'Memuat…',
    listLoadFailed: 'Gagal memuat daftar.',
    filterEmpty: 'Tidak ada Tantangan yang cocok dengan filter ini',
    latestResultLabel: (resultLabel) => `Terbaru: ${resultLabel}`,
  },

  receive: {
    loadingLetter: 'Memuat Tantangan…',
    errorNotFound: 'Tantangan ini tidak ditemukan. Periksa apakah URL-nya benar.',
    errorNotConfigured: 'Fitur Tantangan belum tersedia di lingkungan ini untuk saat ini.',
    errorGeneric: 'Gagal memuat Tantangan. Periksa koneksi internetmu dan coba lagi.',
    heading: 'Tantangan Telah Tiba',
    subheading: 'Ini adalah mode untuk menaklukkan rekor ini.',
    acceptButton: 'Terima Tantangan',
    targetLineEndless: (nickname, difficultyLabel, score) =>
      nickname
        ? `Kalahkan rentetan ENDLESS ${difficultyLabel} milik ${nickname} — ${score} STREAK!`
        : `Kalahkan rentetan ENDLESS ${difficultyLabel} — ${score} STREAK!`,
    targetLinePercent: (nickname, score) => (nickname ? `Kalahkan ${score}% milik ${nickname}!` : `Kalahkan ${score}%!`),
    beatRuleNote: 'Main dengan kondisi yang sama — kalahkan rekor lawan untuk menang.',
    endlessWinDrawRule: (score) => `${score + 1} jawaban benar beruntun = WIN. ${score} beruntun = DRAW.`,
    tiebreakNote:
      'Jika DOPA% akhir sama, penentuannya berurutan: DOPA% dasar yang diperoleh → akurasi → COMBO maksimum (jika benar-benar sama, hasilnya DRAW)',
  },

  result: {
    submitting: 'Mengirim hasil…',
    submitFailed: 'Gagal mengirim hasil. Periksa koneksi internetmu dan coba lagi.',
    retryButton: 'Coba Lagi',
    heading: 'CHALLENGE RESULT',
    attemptCountLabel: (attemptNumber) => `Percobaan ke-${attemptNumber}`,
    hostWithNickname: (nickname) => `Host (${nickname})`,
    youLabel: 'Kamu',
    yourRecordLabel: 'Rekormu',
    creatorRecordLabel: (nickname) => `Rekor ${nickname}`,
  },

  sent: {
    heading: '⚔️ Tantangan Siap!',
    performanceCaption: 'Rekor ini akan jadi acuan perbandingan untuk para penantang',
    perfLabelFinalDopaPercent: 'DOPA% Akhir',
    perfLabelBaseDopaPercent: 'DOPA% Dasar yang Diperoleh',
    perfLabelAccuracy: 'Akurasi',
    perfLabelMaxCombo: 'COMBO Maksimum',
    shareButton: 'Bagikan',
    copyButton: 'Salin URL',
    copiedButton: 'Tersalin!',
    shareDialogTitle: 'DOPA GAME Tantangan',
    shareTextPercent: (nickname, modeLabel, score) => `Tantangan dari ${nickname}! Mencetak ${score}% di ${modeLabel}. Berani mengalahkannya?`,
    shareTextEndless: (nickname, difficultyLabel, score) =>
      `Tantangan dari ${nickname}! Mencatat rentetan ${score} di ENDLESS ${difficultyLabel}. Bisa kamu tembus?`,
  },

  history: {
    headerTitle: 'Riwayat Tantangan',
    backButton: '← Kembali',
    plainBackButton: 'Kembali',
    loadingHistory: 'Memuat riwayat…',
    loadFailed: 'Gagal memuat riwayat.',
    emptyHistory: 'Belum ada percobaan',
    targetLabel: 'TARGET',
    baselineTitleYou: 'Rekor Acuanmu',
    baselineTitleHost: 'Rekor Acuan Host',
    baselineLabelFinalPercent: '% Akhir',
    baselineLabelBasePercent: '% Dasar',
    baselineLabelAccuracy: 'Akurasi',
    baselineLabelCombo: 'COMBO',
    attemptChainSummary: (count, chain) => `${count}x percobaan ・ ${chain}`,
    attemptIndexLabel: (index) => `Ke-${index}`,
    attemptDetailLine: (finalPercent, basePercent, accuracyText, combo) =>
      `Akhir ${finalPercent}% ・ Dasar ${basePercent}% ・ ${accuracyText} ・ COMBO ${combo}`,
    truncatedNoticeButton: 'Hanya menampilkan 5 percobaan terakhir (buka riwayat lengkap dengan DOPA PASS)',
    truncatedNoticeText: 'Hanya menampilkan 5 percobaan terakhir (riwayat lengkap akan hadir dengan DOPA PASS)',
  },

  sentList: {
    title: 'Tantangan yang Dibuat',
    empty: 'Belum ada Tantangan yang kamu buat',
    rowTitle: (scoreText) => `Tantangan: Kalahkan ${scoreText}`,
    rowStatsLine: (challengerCount, attemptCount, clearedCount) =>
      `${challengerCount} penantang ・ ${attemptCount}x percobaan ・ ${clearedCount} berhasil`,
  },

  participatedList: {
    title: 'Tantangan yang Diikuti',
    empty: 'Belum ada Tantangan yang kamu ikuti',
    rowTitle: (nickname) => `Tantangan melawan ${nickname}`,
    rowStatsLine: (attemptCount) => `${attemptCount}x percobaan`,
  },
}
