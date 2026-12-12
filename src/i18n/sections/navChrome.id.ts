import type { NavChromeDict } from './navChrome'

export const navChromeId: NavChromeDict = {
  homeLabel: 'Beranda',
  homeAriaLabel: 'Kembali ke beranda',
  backAriaLabel: (label) => `Kembali ke ${label}`,
  crashTitle: 'Terjadi masalah',
  crashMessage: 'Terjadi error yang tidak terduga saat menampilkan aplikasi. Maaf atas ketidaknyamanannya, mohon mulai lagi dari awal.',
}
