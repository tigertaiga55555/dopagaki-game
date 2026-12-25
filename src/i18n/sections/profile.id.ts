import type { ProfileDict } from './profile'

export const profileId: ProfileDict = {
  noTitleEquipped: 'Belum ada title yang dipakai',
  cancelButton: 'Batal',
  iconCategoryLabels: {
    neon: 'Neon',
    face: 'Wajah',
    animal: 'Hewan',
    game: 'Game',
    fx: 'Efek',
  },

  stats: {
    heading: 'Statistik Pemain',
    maxDopaPercent: 'DOPA% Terbaik',
    endlessBeginnerBest: 'Endless Pemula BEST',
    endlessIntermediateBest: 'Endless Menengah BEST',
    endlessAdvancedBest: 'Endless Mahir BEST',
    achievementCount: 'Achievement Terbuka',
    worldBattleWins: 'Total Kemenangan World Battle',
    worldBattleWinsCount: (count) => `${count} kemenangan`,
    worldBattleMaxStreak: 'Rentetan Menang Terbaik World Battle',
    worldBattleMaxStreakCount: (count) => `${count} menang berturut-turut`,
  },

  screen: {
    equipPassTitleButton: 'Pakai title eksklusif PASS',
    subSlotLabel1: 'Sub 1',
    subSlotLabel2: 'Sub 2',
    editProfileButton: 'Edit Profil',
    accountLinkButton: 'Hubungkan Akun',
    passAnalyticsButton: 'Analitik Detail DOPA PASS',
    passPaywallButton: 'Lihat Info DOPA PASS',
    sentChallengesButton: 'Challenge yang Dibuat',
    participatedChallengesButton: 'Challenge yang Diikuti',
    termsLink: 'Ketentuan Layanan',
    privacyLink: 'Kebijakan Privasi',
    supportLink: 'Hubungi Kami',
  },

  edit: {
    heading: 'Edit Profil',
    nicknameLabel: 'Nama Panggilan',
    nicknamePlaceholder: 'Nama Panggilan',
    chooseIconLabel: 'Pilih Ikon',
    saveButton: 'Simpan',
  },

  country: {
    label: 'Negara / Wilayah',
    notSet: 'Belum diatur',
    pickerTitle: 'Pilih Negara / Wilayah',
    searchPlaceholder: 'Cari nama negara atau wilayah',
    noResults: 'Negara/wilayah yang cocok tidak ditemukan',
    clearOption: 'Jangan diatur',
  },

  friendProfile: {
    loading: 'Memuat…',
    loadFailed: 'Profil gagal dimuat',
    friendBadge: '✓ Teman',
    requestSentBadge: 'Sudah dikirim',
    incomingRequestBadge: 'Mengirimimu permintaan teman',
    sendRequestButton: '+ Tambah Teman',
    lastUpdatedLabel: (dateText) => `Terakhir diperbarui: ${dateText}`,
    removeFriendButton: 'Hapus Teman',
    removedMessage: 'Teman telah dihapus',
  },

  account: {
    heading: 'Akun',
    linkedProvidersHeading: 'Metode masuk yang terhubung',
    linkedStatusFallback: 'Terhubung',
    guestExplanation:
      'Kamu sedang bermain sebagai tamu. Masuk (sign in) agar datamu tetap tersimpan saat ganti perangkat (sebagai tamu, semua fitur tetap bisa kamu pakai).',
    signInComingSoon: 'Fitur masuk akan segera tersedia',
    signInFailedWithProvider: (providerLabel) => `Gagal masuk dengan ${providerLabel}. Coba lagi.`,
    signInFailedGeneric: 'Gagal masuk. Coba lagi.',
    deletionCompleteMessage: 'Penghapusan selesai. Kembali ke Home.',
    deletionFailedMessage: 'Gagal menghapus. Periksa koneksimu dan coba lagi.',
    linkedMessage: (providerLabel) => `Akun ${providerLabel} kamu telah terhubung.`,
    alreadyLinkedElsewhereMessage: 'Akun ini sudah digunakan oleh pemain lain.',
    linkFailedMessage: 'Gagal menghubungkan. Coba lagi.',
    signedInMessage: (providerLabel) => `Berhasil masuk dengan ${providerLabel}.`,
    dataDeletionHeading: 'Penghapusan Data',
    deleteDeviceButton: 'Hapus Data Perangkat Ini',
    deleteAccountButton: 'Hapus Akun Secara Permanen',
    deleteAccountConfirmTitle: 'Hapus akunmu secara permanen?',
    deleteAccountConfirmBody:
      'Catatan permainan, achievement, Heart, daftar teman, dan tautan informasi pembelian dari semua perangkat yang terhubung akan dihapus dari server maupun perangkat ini, dan perangkat ini akan keluar (sign out). Tindakan ini tidak dapat dibatalkan. (*Catatan: riwayat pembelian di Apple/Google sendiri tidak dapat dihapus karena ketentuan mereka. Hak seperti DOPA PASS akan hilang.)',
    deleteDeviceConfirmTitle: 'Hapus data perangkat ini?',
    deleteDeviceConfirmBody:
      'Catatan permainan, achievement, Heart, dan daftar teman dari perangkat ini akan dihapus dari server maupun perangkat ini. Tidak memengaruhi perangkat lain atau akun itu sendiri. Tindakan ini tidak dapat dibatalkan.',
  },

  deletionModal: {
    confirmButton: 'Hapus',
    deletingButton: 'Menghapus…',
  },

  removeFriendModal: {
    confirmTitle: (nickname) => `Hapus ${nickname} dari daftar teman?`,
    confirmButton: 'Hapus',
  },
}
