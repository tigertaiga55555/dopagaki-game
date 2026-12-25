/**
 * Ver.5.0追加: Google Analytics 4（測定ID G-1BRJXLJ9P7、index.htmlのgtag snippet参照）への
 * カスタムイベント送信をこの1箇所に集約する。
 *
 * gtag関数はindex.htmlの同期スクリプトでwindow上に必ず定義される（GA4本体スクリプトの
 * 読み込み自体は非同期だが、gtag()はdataLayer.pushの薄いラッパーとして即座に使える）ため、
 * 通常はここでwindow.gtagが存在しないことはない。ただし広告ブロッカー等でGA4スクリプトの
 * 読み込み自体がブロックされるとdataLayer.pushが実質的な何もしない操作になるだけで、
 * ゲーム側の処理には一切影響しない（trackEvent自体もtypeof window.gtagのチェックで
 * 存在しない場合は静かに何もしない安全な実装にしている）。
 *
 * 送信するのは標準の自動収集パラメータとイベント名・final_percentのみで、
 * 個人を特定できる情報は一切含めない。
 */

type GtagFn = (...args: unknown[]) => void

declare global {
  interface Window {
    gtag?: GtagFn
    dataLayer?: unknown[]
  }
}

function trackEvent(name: string, params?: Record<string, string | number | boolean>) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return
  window.gtag('event', name, params)
}

/** ゲーム開始（タイトルからのSTART・結果画面からのリトライの両方で発火）。 */
export function trackGameStart(): void {
  trackEvent('game_start')
}

/** 100％到達・DOPA OVERDRIVE突入。 */
export function trackOverdriveReached(): void {
  trackEvent('overdrive_reached')
}

/** 120％到達・FINAL DOPA TRIAL突入。 */
export function trackFinalReached(): void {
  trackEvent('final_reached')
}

/** ULTIMATE QUESTION（FINAL DOPA TRIAL Q16）到達。 */
export function trackUltimateReached(): void {
  trackEvent('ultimate_reached')
}

/** 200％ PERFECT CLEAR。 */
export function trackPerfectClear(): void {
  trackEvent('perfect_clear')
}

/** 結果画面表示。最終ドパガキ度をfinal_percentとして送信する。 */
export function trackResultView(finalPercent: number): void {
  trackEvent('result_view', { final_percent: finalPercent })
}

/** 結果シェアボタン（「画像付きでシェア」）押下。 */
export function trackShareClick(): void {
  trackEvent('share_click')
}

/** 次フェーズ（ゲーム機能クローズラウンド、item 61-66）: 「𝕏 結果をシェア」押下（mode: 'rush'|'endless'）。 */
export function trackXShareClick(mode: string): void {
  trackEvent('x_share_click', { mode })
}

/** 同上: そのシェアで実際にHeart報酬が付与された場合だけ送る（PASS所有者・日次上限超過時は送らない）。 */
export function trackXShareRewardGranted(mode: string): void {
  trackEvent('x_share_reward_granted', { mode })
}

/** 結果画面からの再プレイ。 */
export function trackReplayStart(): void {
  trackEvent('replay_start')
}

/**
 * Ver.6 Phase 1追加: 各マイルストーン到達を、既存のoverdrive_reached/final_reached/
 * perfect_clearとは別名の指標としても送信する（既存イベントの置き換えではなく追加）。
 * 呼び出し元は既存イベントと同じガード条件（1プレイにつき1回だけ）を利用する。
 */
export function trackReach100(): void {
  trackEvent('reach_100')
}

export function trackReach120(): void {
  trackEvent('reach_120')
}

export function trackReach200(): void {
  trackEvent('reach_200')
}

/** 500％チャレンジ開始（説明画面の「500％に挑戦する」ボタン押下）。 */
export function trackChallenge500Start(): void {
  trackEvent('challenge_500_start')
}

export function trackReach300(): void {
  trackEvent('reach_300')
}

export function trackReach400(): void {
  trackEvent('reach_400')
}

export function trackReach500(): void {
  trackEvent('reach_500')
}

/**
 * Ver.6 Phase 4: Endlessモード開始（難易度選択画面でのボタン押下）。
 * QA/Previewモードでは送信しない既存方針（engine/useChallenge500.tsのqaModeガードと同様）を
 * 呼び出し元（engine/useEndlessGame.ts）側で維持する——この関数自体は常に送信する薄いラッパー
 * のままにし、送信抑制の判断はhook側に一本化する既存設計を踏襲する。
 */
export function trackEndlessStart(difficulty: string): void {
  trackEvent('endless_start', { difficulty })
}

/** Endlessモード終了（1 MISS・時間切れのいずれでも1回だけ）。 */
export function trackEndlessEnd(difficulty: string, score: number, isNewBest: boolean): void {
  trackEvent('endless_end', { difficulty, score, is_new_best: isNewBest })
}

/**
 * Ver.6 Phase 5（Profile/Achievement/Ranking基盤）: Profile画面を開いた回数。
 * QA/Previewでは送信しない既存方針を呼び出し元（画面側）が維持する。
 */
export function trackProfileView(): void {
  trackEvent('profile_view')
}

/** プロフィール編集（ニックネーム・アイコン）を保存した回数。 */
export function trackProfileEdit(): void {
  trackEvent('profile_edit')
}

/** 実績を新規解除した瞬間（achievementIdのみ送信、個人情報は含まない）。 */
export function trackAchievementUnlock(achievementId: string): void {
  trackEvent('achievement_unlock', { achievement_id: achievementId })
}

/** 称号を装備した回数（titleId=nullの「未装備に戻す」も送信対象）。 */
export function trackTitleEquipped(titleId: string | null): void {
  trackEvent('title_equipped', { title_id: titleId ?? 'none' })
}

/** Ranking画面を開いた回数。 */
export function trackRankingView(): void {
  trackEvent('ranking_view')
}

/**
 * Ver.6 Phase 5.2（Challenge機能完成）: Challengeライフサイクルのイベント。
 * challengeIdやplayerIdなど個人・記録を特定できる識別情報は一切送信せず、modeだけを
 * 送る（既存のtrackEndlessStart等と同じ「個人を特定できる情報を含めない」方針）。
 * QA/Previewでは送信しない既存方針を呼び出し元（画面側）が維持する。
 */
export function trackChallengeCreated(mode: string): void {
  trackEvent('challenge_created', { mode })
}

/** Challenge受信画面を開いた回数（URLを開いた瞬間。本人が自分のChallengeを開いた場合も含む）。 */
export function trackChallengeOpened(mode: string): void {
  trackEvent('challenge_opened', { mode })
}

/** 「挑戦する」を押してChallengeのプレイを開始した回数。 */
export function trackChallengePlayed(mode: string): void {
  trackEvent('challenge_played', { mode })
}

/** Challengeの挑戦結果がWINだった回数。 */
export function trackChallengeWin(mode: string): void {
  trackEvent('challenge_win', { mode })
}

/**
 * Ver.6 Phase 5.3（Challenge勝敗判定強化）: Challenge履歴画面（作成者・挑戦者どちらが
 * 開いた場合も含む）を表示した回数。Challenge ID・playerId等の識別情報は送信しない。
 */
export function trackChallengeHistoryView(mode: string): void {
  trackEvent('challenge_history_view', { mode })
}

/** 「送った挑戦状」一覧画面を表示した回数。識別情報は送信しない。 */
export function trackChallengeSentListView(): void {
  trackEvent('challenge_sent_list_view')
}

/** Ver.6 Phase 5.4（実機QA最終修正）: 「参加したChallenge」一覧画面を表示した回数。識別情報は送信しない。 */
export function trackChallengeParticipatedListView(): void {
  trackEvent('challenge_participated_list_view')
}

/**
 * Ver.6 Phase 6（1対1リアルタイム対戦）: Battle機能のイベント。playerId・matchId・
 * roomCode・nicknameは一切送信しない（個人を特定できる情報を含めない既存方針）。
 */
export function trackBattleMatchmakingStart(): void {
  trackEvent('battle_matchmaking_start')
}

export function trackBattleMatchmakingTimeout(): void {
  trackEvent('battle_matchmaking_timeout')
}

export function trackBattleMatchmakingCancel(): void {
  trackEvent('battle_matchmaking_cancel')
}

export function trackBattleFriendRoomCreated(): void {
  trackEvent('battle_friend_room_created')
}

export function trackBattleFriendRoomJoined(): void {
  trackEvent('battle_friend_room_joined')
}

export function trackBattleMatchStart(mode: string): void {
  trackEvent('battle_match_start', { mode })
}

export function trackBattleMatchEnd(mode: string, finishReason: string): void {
  trackEvent('battle_match_end', { mode, finish_reason: finishReason })
}

export function trackBattleDisconnect(): void {
  trackEvent('battle_disconnect')
}

export function trackBattleForfeit(): void {
  trackEvent('battle_forfeit')
}

/**
 * 次フェーズ（DOPA PASS基盤ラウンド）: 購入ファネル・PRIVATE ROOM関連のイベント。
 * playerId・roomCode・matchId等の識別情報は一切送信しない既存方針を踏襲する。
 *
 * 重要（ユーザー指示）: 今回まだ実決済プロバイダを一切接続していないため、QA操作による
 * 「成功」を正式なpurchase_successとして絶対に送らない——将来の実購入ファネル指標を
 * 汚染してしまう。QA専用の別名イベント（qa_purchase_success）に分離し、本物の
 * trackPassPurchaseSuccess（purchase_success）は定義するだけで、今回のラウンドでは
 * どこからも呼ばない（実プロバイダ統合時に初めて呼ばれる）。
 */
export type PassPaywallSource =
  | 'profile'
  | 'private_room_create'
  | 'heart_empty'
  | 'ad_interstitial'
  | 'history_limit'
  | 'other'

export function trackPassPaywallView(source: PassPaywallSource): void {
  trackEvent('pass_paywall_view', { source })
}

export function trackPassPurchaseStart(): void {
  trackEvent('purchase_start')
}

/** 実決済プロバイダ未接続のため、今回のラウンドではどこからも呼ばない（将来の実装用）。 */
export function trackPassPurchaseSuccess(): void {
  trackEvent('purchase_success')
}

/** QA購入（qaPaymentAdapter）専用。本物のpurchase_successとは別名で送る。 */
export function trackQaPassPurchaseSuccess(): void {
  trackEvent('qa_purchase_success')
}

export function trackPassPurchaseCancel(): void {
  trackEvent('purchase_cancel')
}

/**
 * [post-QA統合ラウンド P0-1] reasonは常にPurchaseFailureReasonの定数文字列のみ（payment/paymentAdapter.ts）
 * ——transactionId・レシート・トークン等の秘密情報・個人情報は絶対に渡さない・渡せない型。
 * 実機での購入失敗を、ライブログを見なくても集計できるようにするため。
 */
export function trackPassPurchaseError(reason: string): void {
  trackEvent('purchase_error', { reason })
}

export function trackPrivateRoomCreated(): void {
  trackEvent('private_room_created')
}

export function trackPrivateRoomJoined(): void {
  trackEvent('private_room_joined')
}

/**
 * [post-QA統合ラウンド P5] ErrorBoundary.tsxから呼ぶ。messageはError.messageのみ
 * （スタックトレース・propsの値は一切含めない——他のtrackEvent同様、個人を特定できる
 * 情報を含めない方針を、予期しないエラーの中身についても一貫させるため）。
 */
export function trackAppCrash(message: string): void {
  trackEvent('app_crash', { message })
}

/**
 * [公開後アップデートラウンド] Web版の常設「アプリで遊ぶ」ボタン押下。どの画面から
 * 押されたかをscreenパラメータとして送る（App.tsxのScreenNameをそのまま渡すだけ）。
 */
export function trackAppDownloadClick(screen: string): void {
  trackEvent('app_download_click', { screen })
}

/**
 * [シェアリンクのアプリ誘導導線 完成ラウンド] 共有リンク（/s/:id・/challenge/:id）を
 * iOS Safari等（アプリ未導入、またはUniversal Linksが発火しなかった文脈）で開いた際の
 * 「アプリで開く／このままWebで見る」2択（components/AppOrWebChoice.tsx）の利用状況。
 * kindは'result'（結果シェア）か'challenge'（挑戦状）のどちらか——identityや記録の内容は
 * 一切含まない既存方針を踏襲する。
 */
export type ShareLandingKind = 'result' | 'challenge'

/** 2択画面自体が表示された回数。 */
export function trackShareLandingChoiceShown(kind: ShareLandingKind): void {
  trackEvent('share_landing_choice_shown', { kind })
}

/** 「アプリで開く」（App Store）ボタン押下。 */
export function trackShareLandingAppClick(kind: ShareLandingKind): void {
  trackEvent('share_landing_app_click', { kind })
}

/** 「このままWebで見る」ボタン押下。 */
export function trackShareLandingWebClick(kind: ShareLandingKind): void {
  trackEvent('share_landing_web_click', { kind })
}
