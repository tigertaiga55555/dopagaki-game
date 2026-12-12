import type { Dictionary } from '../dictionary'
import { rankingEn } from '../sections/ranking.en'

export const en: Dictionary = {
  common: {
    close: 'Close',
    cancel: 'Cancel',
    confirm: 'Confirm',
    delete: 'Delete',
    back: 'Back',
    loading: 'Loading…',
    retry: 'Reload',
    errorGeneric: 'Connection failed',
    loadFailed: 'Failed to load',
  },
  languagePicker: {
    buttonLabel: 'Language settings',
    title: 'Select language',
    autoOption: 'Match device language (auto)',
  },
  home: {
    tagline: ['Dodge the rush of stimuli coming at you.', "Be fast. Be precise.\nDon't miss the cues."],
    modeSub: {
      rush: 'Aim for 100%',
      endless: 'No mistakes allowed',
      battle: '1-on-1 battles worldwide',
    },
    bestScoreLine: (bestPercent) => `Personal best: DOPA score ${bestPercent}%`,
    campaignBanner: (priceYen, daysLeft) => `Launch price ¥${priceYen.toLocaleString()} for DOPA PASS (${daysLeft} days left)`,
    friendsButtonLabel: (unreadCount) => (unreadCount > 0 ? `FRIENDS (${unreadCount} unread)` : 'FRIENDS'),
  },
  ranking: rankingEn,
}
