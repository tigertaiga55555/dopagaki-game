import type { PassDict } from './pass'

export const passId: PassDict = {
  paywall: {
    campaignBadge: (daysLeft) => `Harga peluncuran · Berlaku 1 bulan pertama saja (${daysLeft} hari lagi)`,
    oneTimePriceSuffix: 'bayar sekali',
    standardPriceStrike: (standardPriceText) => `Harga normal ${standardPriceText}`,
    campaignDiscountLine: (standardPriceText, discountAmountText) =>
      `Promo peluncuran: diskon ${discountAmountText} dari harga normal ${standardPriceText}`,
    notSubscriptionNotice: 'Ini bukan langganan. Bayar sekali, pakai selamanya.',
    priceShownAtPurchaseNotice: 'Harga akan ditampilkan dalam mata uang lokal Anda di App Store.',
    foundersTitleNotice: 'Beli sekarang dan dapatkan Title "Dopagaki Original" untuk selamanya',
    benefits: [
      {
        title: 'Buat ruang "Battle with Friends" untuk hingga 8 pemain',
        description:
          'Buat sebanyak mungkin ruang privat untuk bermain hanya bersama teman-temanmu. Tautan battle teman sekali pakai sudah tidak ada lagi — bermain dengan teman sekarang jadi pengalaman spesial yang hanya ada di mode ini.',
      },
      { title: 'Teman selalu gratis untuk ikut', description: 'Siapa pun temanmu bisa ikut dan bermain di ruang yang kamu buat, gratis dan sesering yang mereka mau.' },
      { title: 'HEART tanpa batas', description: 'Main DOPA RUSH dan ENDLESS sepuasnya, tanpa perlu khawatir soal jumlah kesempatan.' },
      { title: 'Tanpa iklan', description: 'Iklan banner dan iklan layar penuh tidak akan muncul lagi sama sekali.' },
      { title: 'Riwayat tersimpan lengkap', description: 'Lihat seluruh riwayat Challenge dan World Battle tanpa batasan jumlah.' },
      { title: 'Analisis detail', description: 'Buka layar analisis khusus PASS, termasuk performa rata-rata World Battle dan lainnya.' },
      { title: 'Simpan di cloud / sinkronisasi Web-iPhone', description: 'Segera hadir: bagikan datamu di berbagai perangkat.' },
      { title: 'Profil makin keren', description: 'Layar profilmu akan tampil dengan gaya khusus PASS.' },
      { title: 'Tampilkan beberapa Title', description: 'Tampilkan hingga 3 Title favorit selain Title yang sedang kamu pakai.' },
      { title: 'Badge & dekorasi eksklusif PASS', description: 'Dapatkan tampilan spesial yang hanya dimiliki pengguna DOPA PASS.' },
    ],
    purchaseErrorQaFallback: 'Pembelian tidak dapat diselesaikan (QA)',
    purchaseFailureMessage: (reason) => {
      const suffix = ` (kode: ${reason})`
      switch (reason) {
        case 'account_token_unavailable':
          return `Gagal menyiapkan pembelian. Periksa koneksi internetmu dan coba lagi${suffix}`
        case 'native_purchase_failed':
          return `Pembelian gagal diproses. Coba lagi${suffix}`
        case 'sign_in_required':
          return `Untuk memverifikasi pembelian sebelumnya, kamu perlu masuk (sign in) dulu. Masuk dari layar Profil, lalu coba "Pulihkan Pembelian" di bawah${suffix}`
        case 'network_error':
        case 'apple_lookup_failed':
        case 'not_configured':
        case 'identity_deleted':
        case 'token_mismatch':
          return `Terjadi error koneksi saat memverifikasi pembelianmu. Tunggu sebentar lalu coba "Pulihkan Pembelian" di bawah${suffix}`
        case 'sandbox_not_allowed':
          return `Pembelian ini terdeteksi berasal dari lingkungan Apple Sandbox dan tidak dapat diverifikasi dengan pengaturan saat ini. Perlu pengecekan konfigurasi dari tim pengembang${suffix}`
        case 'internal_error':
          return `Terjadi masalah di server saat memverifikasi pembelianmu. Perlu pengecekan konfigurasi dari tim pengembang. Tunggu sebentar dan coba juga "Pulihkan Pembelian" di bawah${suffix}`
        default:
          return `Pembelian tidak dapat diselesaikan. Tunggu sebentar lalu coba "Pulihkan Pembelian"${suffix}`
      }
    },
    restoreFailureMessage: (reason) => `Gagal memulihkan. Coba lagi (kode: ${reason})`,
    restoreSuccess: 'Pembelianmu telah dipulihkan',
    restoreNotFound: 'Tidak ditemukan pembelian yang dapat dipulihkan',
    purchaseButtonBusy: 'Memproses…',
    purchaseButtonReal: (priceText) => `Beli seharga ${priceText}`,
    purchaseButtonQa: (priceText) => `Beli seharga ${priceText} (QA)`,
    restoreButtonLabel: 'Pulihkan Pembelian',
    qaPurchaseNotice: '* Ini adalah pembelian uji coba (QA) khusus Preview. Tidak ada pembayaran sungguhan yang terjadi (aplikasi iOS menggunakan pembayaran App Store yang sesungguhnya).',
    iosOnlyNotice: 'Saat ini DOPA PASS hanya bisa dibeli melalui aplikasi iOS',
    openAppStoreButton: 'Buka Dopagaki di App Store',
  },
  analytics: {
    screenTitle: 'Analisis DOPA PASS',
    scopeNotice: '* Saat ini hanya data World Battle yang dihitung',
    battleRecordHeading: 'Rekor World Battle',
    wins: 'Menang',
    losses: 'Kalah',
    draws: 'Seri',
    currentStreak: 'Kemenangan beruntun saat ini',
    maxStreak: 'Kemenangan beruntun terbanyak',
    avgPerformanceHeading: (sampleSize) => `Performa rata-rata (${sampleSize} pertandingan terakhir)`,
    avgFinalDopaPercent: 'Rata-rata DOPA% akhir',
    avgBaseDopaPercent: 'Rata-rata DOPA% dasar',
    avgAccuracy: 'Rata-rata akurasi',
    avgMaxCombo: 'Rata-rata COMBO maksimum',
    avgReactionSpeed: 'Rata-rata kecepatan reaksi',
    decidedByHeading: 'Kemenangan berdasarkan penentu hasil',
    decidedByLabels: {
      finalDopaPercent: 'DOPA% akhir',
      baseDopaPercent: 'DOPA% dasar',
      accuracy: 'Akurasi',
      maxCombo: 'COMBO maksimum',
      medianCorrectReactionMs: 'Kecepatan reaksi',
      exactTie: 'Seri sempurna (DRAW)',
    },
    winsCountLine: (value) => `${value} kemenangan`,
    noRecordsYet: 'Belum ada rekor World Battle yang bisa dianalisis',
    upcomingDataHeading: 'Data yang akan ditambahkan (belum tercatat saat ini)',
    upcomingDataBody: 'Riwayat per pertandingan untuk DOPA RUSH/ENDLESS, dan riwayat per lawan untuk World Battle, belum tercatat saat ini.',
  },
}
