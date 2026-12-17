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
import { resultShareId } from '../sections/resultShare.id'
import { rushResultId } from '../sections/rushResult.id'
import { endlessPlayId } from '../sections/endlessPlay.id'
import { battleHomeId } from '../sections/battleHome.id'
import { battleSharedId } from '../sections/battleShared.id'
import { privateRoomId } from '../sections/privateRoom.id'
import { friendsHomeId } from '../sections/friendsHome.id'
import { signInId } from '../sections/signIn.id'
import { challengeInfoModalId } from '../sections/challengeInfoModal.id'
import { roomInviteBannerId } from '../sections/roomInviteBanner.id'
import { titleChromeId } from '../sections/titleChrome.id'
import { achievementUnlockBannerId } from '../sections/achievementUnlockBanner.id'
import { playHudId } from '../sections/playHud.id'
import { resultCommentId } from '../sections/resultComment.id'
import { crimeRecordId } from '../sections/crimeRecord.id'
import { ogShareId } from '../sections/ogShare.id'
import { challengeDecidedById } from '../sections/challengeDecidedBy.id'
import { mockAdId } from '../sections/mockAd.id'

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
  resultShare: resultShareId,
  rushResult: rushResultId,
  endlessPlay: endlessPlayId,
  battleHome: battleHomeId,
  battleShared: battleSharedId,
  privateRoom: privateRoomId,
  friendsHome: friendsHomeId,
  signIn: signInId,
  challengeInfoModal: challengeInfoModalId,
  roomInviteBanner: roomInviteBannerId,
  titleChrome: titleChromeId,
  achievementUnlockBanner: achievementUnlockBannerId,
  playHud: playHudId,
  resultComment: resultCommentId,
  crimeRecord: crimeRecordId,
  ogShare: ogShareId,
  challengeDecidedBy: challengeDecidedById,
  mockAd: mockAdId,
}
