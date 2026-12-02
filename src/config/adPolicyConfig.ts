/**
 * 次フェーズ（DOPA PASS基盤ラウンド）: 広告ポリシー（インタースティシャル・リワード広告）の
 * 定数。ユーザー指示: DOPA RUSH＋ENDLESS＋World Battleの合算で3回に1回、強制インタース
 * ティシャルを挟む（Challenge・ENDLESS Challenge・PRIVATE ROOMは対象外＝カウントしない・
 * 発火もしない）。直前の表示から5分未満ならしきい値に達していても見送る（カウンターは
 * リセットしない——クールダウンが明けた次のアクションで即発火する）。リワード広告は
 * 無料ユーザーのみ、1回視聴で即+1 Heart、1日3回まで。
 *
 * [Phase11] このしきい値・クールダウン・日次キャップ自体は今回変更していないが、
 * 実際の広告表示先は実AdMob SDK（iOS、ads/adMobClient.ts）へ接続済み。なお
 * config/ads.ts（ADS_ENABLED_V6）はTitleScreen/ResultScreenの静的ad-tag枠という
 * 完全に別系統の仕組みで、今回も変更していない（後日別途再設計予定、現状どおり無効）。
 */
export const ELIGIBLE_PLAYS_PER_INTERSTITIAL = 3
export const INTERSTITIAL_COOLDOWN_MS = 5 * 60 * 1000
export const REWARDED_AD_DAILY_CAP = 3
export const REWARDED_AD_HEART_GRANT = 1
