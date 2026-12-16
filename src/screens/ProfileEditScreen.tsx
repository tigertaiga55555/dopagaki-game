import { useState } from 'react'
import { getBannerAdBottomSpace } from '../ads/bannerAdSpace'
import { BackButton } from '../components/BackButton'
import { CountryPickerModal } from '../components/CountryPickerModal'
import { ICON_CATEGORIES, NICKNAME_MAX_LENGTH, PRESET_ICON_EMOJI, resolveAvatarEmoji } from '../config/profileConfig'
import { countryFlagEmoji, getCountryDisplayName, type CountryCode } from '../i18n/countryCodes'
import { useLocale } from '../i18n/LocaleContext'
import { trackProfileEdit } from '../utils/analytics'
import { getProfile, updateCountryCode, updateIcon, updateNickname } from '../utils/profileStorage'
import { sfx } from '../utils/sound'
import type { PresetIconId } from '../types'

interface Props {
  onDone: () => void
}

/**
 * Ver.6 Phase 5.1（icon拡充）: ニックネーム編集＋プリセットアイコン選択（24種、5カテゴリ）。
 * ユーザー画像アップロードは今回実装しない（既存emojiのプリセットから選ぶだけ。
 * 将来の自分の写真設定は、サーバーProfile基盤＋画像ストレージ実装時にavatar.kind=
 * 'remoteCustom'として追加する想定——types.ts AvatarRef参照）。
 */
export function ProfileEditScreen({ onDone }: Props) {
  const { t, locale } = useLocale()
  const initial = getProfile()
  const [nickname, setNickname] = useState(initial.nickname)
  const [iconId, setIconId] = useState<PresetIconId>(initial.avatar.kind === 'preset' ? initial.avatar.iconId : 'bolt')
  const [countryCode, setCountryCode] = useState<CountryCode | null>(initial.countryCode)
  const [showCountryPicker, setShowCountryPicker] = useState(false)

  function handleSave() {
    updateNickname(nickname)
    updateIcon(iconId)
    updateCountryCode(countryCode)
    trackProfileEdit()
    onDone()
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-black">
      <BackButton onBack={onDone} label={t.profile.cancelButton} />

      {/* [第2回post-QA統合ラウンド P0-3] この画面はApp.tsxのAD_SAFE_SCREENSに含まれ、
          iOSで広告非表示(AD_FREE)を持たない間は常設バナーが表示される。保存ボタン等が
          バナーの裏に隠れないよう、バナー分の余白を確保する(ads/bannerAdSpace.ts参照)。 */}
      <div className="flex flex-1 flex-col items-center gap-6 px-6 py-4 pb-10" style={{ paddingBottom: `calc(2.5rem + ${getBannerAdBottomSpace()})` }}>
        <h1 className="text-lg font-black tracking-widest text-white">{t.profile.edit.heading}</h1>

        <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-fuchsia-400/50 bg-fuchsia-500/10 text-4xl shadow-[0_0_20px_rgba(217,70,239,0.3)]">
          {resolveAvatarEmoji({ kind: 'preset', iconId })}
        </div>

        <div className="w-full max-w-xs">
          <label className="mb-1 flex items-center justify-between text-xs font-bold text-white/50">
            <span>{t.profile.edit.nicknameLabel}</span>
            <span className="tabular-nums">
              {Array.from(nickname).length} / {NICKNAME_MAX_LENGTH}
            </span>
          </label>
          <input
            value={nickname}
            onChange={(e) => {
              const next = Array.from(e.target.value).slice(0, NICKNAME_MAX_LENGTH).join('')
              setNickname(next)
            }}
            maxLength={NICKNAME_MAX_LENGTH * 2}
            placeholder={t.profile.edit.nicknamePlaceholder}
            className="w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-base font-bold text-white outline-none focus:border-fuchsia-400/60"
          />
        </div>

        <div className="w-full max-w-xs">
          <label className="mb-1 block text-xs font-bold text-white/50">{t.profile.country.label}</label>
          <button
            onClick={() => {
              sfx.uiTap()
              setShowCountryPicker(true)
            }}
            className="flex w-full items-center gap-2.5 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-left text-base font-bold text-white active:scale-[0.99]"
          >
            {countryCode ? (
              <>
                <span className="text-xl leading-none">{countryFlagEmoji(countryCode)}</span>
                <span className="min-w-0 flex-1 truncate">{getCountryDisplayName(countryCode, locale)}</span>
              </>
            ) : (
              <span className="flex-1 text-white/40">{t.profile.country.notSet}</span>
            )}
          </button>
        </div>

        <div className="w-full max-w-xs space-y-4">
          <p className="text-xs font-bold text-white/50">{t.profile.edit.chooseIconLabel}</p>
          {ICON_CATEGORIES.map((category) => (
            <div key={category.id}>
              <p className="mb-1.5 text-[10px] font-black tracking-widest text-white/35">
                {t.profile.iconCategoryLabels[category.id as 'neon' | 'face' | 'animal' | 'game' | 'fx']}
              </p>
              <div className="grid grid-cols-5 gap-2.5">
                {category.icons.map((id) => {
                  const selected = id === iconId
                  return (
                    <button
                      key={id}
                      onClick={() => {
                        sfx.uiTap()
                        setIconId(id)
                      }}
                      aria-pressed={selected}
                      className={`flex aspect-square items-center justify-center rounded-2xl text-xl transition-transform active:scale-90 ${
                        selected
                          ? 'border-2 border-fuchsia-400 bg-fuchsia-500/20 shadow-[0_0_14px_rgba(217,70,239,0.4)]'
                          : 'border border-white/10 bg-white/5'
                      }`}
                    >
                      {PRESET_ICON_EMOJI[id]}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={() => {
            sfx.uiTap()
            handleSave()
          }}
          className="mt-2 w-full max-w-xs rounded-2xl bg-gradient-to-b from-fuchsia-500 to-purple-600 py-4 text-base font-black tracking-widest text-white shadow-[0_6px_0_0_rgba(126,34,206,0.8)] transition-transform active:translate-y-1 active:shadow-[0_2px_0_0_rgba(126,34,206,0.8)]"
        >
          {t.profile.edit.saveButton}
        </button>
      </div>

      {showCountryPicker && (
        <CountryPickerModal value={countryCode} onSelect={setCountryCode} onClose={() => setShowCountryPicker(false)} />
      )}
    </div>
  )
}
