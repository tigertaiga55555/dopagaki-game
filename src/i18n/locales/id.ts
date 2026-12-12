import type { Dictionary } from '../dictionary'
import { rankingId } from '../sections/ranking.id'
import { heartId } from '../sections/heart.id'
import { shareLandingId } from '../sections/shareLanding.id'
import { navChromeId } from '../sections/navChrome.id'
import { passId } from '../sections/pass.id'
import { profileId } from '../sections/profile.id'
import { challengeGameId } from '../sections/challengeGame.id'
import { achievementTextId } from '../sections/achievementText.id'
import { titleTextId } from '../sections/titleText.id'
import { passTitleTextId } from '../sections/passTitleText.id'
import { titleRarityId } from '../sections/titleRarity.id'
import { challengeLetterId } from '../sections/challengeLetter.id'
import { achievementScreenId } from '../sections/achievementScreen.id'
import { questionTextFinalBId } from '../sections/questionTextFinalB.id'
import { questionTextFinalAId } from '../sections/questionTextFinalA.id'
import { questionTextTopId } from '../sections/questionTextTop.id'
import { questionTextC500Id } from '../sections/questionTextC500.id'

export const id: Dictionary = {
  common: {
    close: 'Tutup',
    cancel: 'Batal',
    confirm: 'Konfirmasi',
    delete: 'Hapus',
    back: 'Kembali',
    loading: 'Memuat…',
    retry: 'Muat ulang',
    errorGeneric: 'Koneksi gagal',
    loadFailed: 'Gagal memuat',
  },
  languagePicker: {
    buttonLabel: 'Pengaturan bahasa',
    title: 'Pilih bahasa',
    autoOption: 'Ikuti bahasa perangkat (otomatis)',
  },
  home: {
    tagline: ['Hindari gelombang rangsangan yang datang bertubi-tubi.', 'Cepat dan tepat.\nJangan sampai lewatkan instruksinya.'],
    modeSub: {
      rush: 'Raih 100%',
      endless: 'Tidak boleh ada kesalahan sedikit pun',
      battle: 'Duel 1 lawan 1 dengan pemain seluruh dunia',
    },
    bestScoreLine: (bestPercent) => `Skor terbaik: skor DOPA ${bestPercent}%`,
    campaignBanner: (priceYen, daysLeft) => `Harga peluncuran ¥${priceYen.toLocaleString()} untuk DOPA PASS (sisa ${daysLeft} hari)`,
    friendsButtonLabel: (unreadCount) => (unreadCount > 0 ? `FRIENDS (${unreadCount} belum dibaca)` : 'FRIENDS'),
  },
  ranking: rankingId,
  heart: heartId,
  shareLanding: shareLandingId,
  navChrome: navChromeId,
  pass: passId,
  profile: profileId,
  challengeGame: challengeGameId,
  achievementText: achievementTextId,
  titleText: titleTextId,
  passTitleText: passTitleTextId,
  titleRarity: titleRarityId,
  challengeLetter: challengeLetterId,
  achievementScreen: achievementScreenId,
  questionTextFinalB: questionTextFinalBId,
  questionTextFinalA: questionTextFinalAId,
  questionTextTop: questionTextTopId,
  questionTextC500: questionTextC500Id,
}
