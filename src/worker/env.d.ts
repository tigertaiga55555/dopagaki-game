/**
 * Ver.6 Phase 5.1（Challengeバックエンド基盤）: Workerのbindings型。
 *
 * CHALLENGE_DBはoptional——wrangler.tomlにはまだ[[d1_databases]]ブロックを追加して
 * いない（実際のCloudflareアカウント上でのD1作成には認証情報が必要で、このセッションからは
 * 実行できないため。最終報告で詳細を説明する）。バインディングが存在しない現状でも、
 * Workerのfetchハンドラ（index.ts）がenv.CHALLENGE_DBの有無を必ずチェックし、未設定なら
 * 静的サイト配信には一切影響を与えずAPIだけが「not_configured」を返す設計にしてある。
 */
declare global {
  interface Env {
    CHALLENGE_DB?: D1Database
    /** Ver.6 Phase 6（1対1リアルタイム対戦）: 世界対戦の待機列を管理する単一のDurable Object。 */
    MATCHMAKER?: DurableObjectNamespace
    /** Ver.6 Phase 6: 1試合ぶんのリアルタイム状態を管理するDurable Object（世界対戦・フレンド対戦共通）。 */
    BATTLE_ROOM?: DurableObjectNamespace
    /** 次フェーズ（DOPA PASS基盤ラウンド、item 15）: PRIVATE ROOM（ロビー）を管理するDurable Object。 */
    PRIVATE_ROOM?: DurableObjectNamespace
    /** 次フェーズ（FRIENDS/ナビ刷新ラウンド、item 28）: プレゼンス（ONLINE/PLAYING）を管理する単一グローバルDurable Object。 */
    PRESENCE_HUB?: DurableObjectNamespace
    /**
     * 次フェーズ（ゲーム機能クローズラウンド、item 82）: 静的アセット（dist/、SPA本体）への
     * 明示的なfetch用バインディング。/s/:idをrun_worker_firstへ加えた分、Workerが自分で
     * 「クローラーでなければ普段通りSPAを返す」判断をしなければならなくなったため必要。
     */
    ASSETS?: Fetcher
    /**
     * iOS化・認証基盤ラウンド（設計書§2,4）: デバイス/アカウントトークンの
     * HMAC-SHA256署名鍵。このプロジェクト初のWorker secret（`wrangler secret put AUTH_SECRET`）。
     * 未設定の間はauthenticateRequest()が常にnullを返す＝認証系エンドポイントは
     * 503 not_configuredとなるが、既存の未認証エンドポイント・静的サイト配信には影響しない。
     */
    AUTH_SECRET?: string
    /** iOS化ラウンド（設計書§6）: メールOTP送信用のResend APIキー。未設定ならOTP送信だけが失敗する。 */
    RESEND_API_KEY?: string
    /** 同上: 送信元アドレス（Resendで検証済みの独自ドメインをCEOが設定する想定）。未設定時はResendのテスト用送信元を使う。 */
    RESEND_FROM_ADDRESS?: string
    /** iOS化・認証基盤ラウンド（設計書§9）: wrangler.tomlの[vars]由来。"preview"の時だけQA専用エンドポイントが動作する。 */
    ENVIRONMENT?: string
    /**
     * iOS化・認証基盤ラウンド（設計書§11）: Apple IAP検証用。App Store Connect API Keyとは
     * 別物の「In-App Purchase Key」（App Store Connect > ユーザーとアクセス > 統合 >
     * In-App Purchaseのキー、で発行）。KEY_CONTENTは.p8ファイルの中身をBase64エンコード
     * した文字列（既存のAPP_STORE_CONNECT_KEY_CONTENTと同じ流儀）。
     */
    APPLE_IAP_KEY_ID?: string
    APPLE_IAP_ISSUER_ID?: string
    APPLE_IAP_KEY_CONTENT?: string
    /** 既存のBundle ID（com.yugonakai.dopagakigame）。App Store Server APIレスポンスのbundleId照合に使う。 */
    APPLE_BUNDLE_ID?: string
  }
}

export {}
