/**
 * [第2回post-QA統合ラウンド P0-4] 実機QAで「アカウント/端末削除をタップした後も、実績や
 * Heart消費状況が残っている」と報告された。調査の結論: worker/accountDeletion.ts側の
 * サーバーDELETE処理自体は元々正しく全テーブルを消していた——しかしクライアント側は
 * 削除成功後、auth/providerSignIn.ts の clearDeviceCredential()/clearAccountDisplayState()
 * （認証トークンとサインイン表示状態の2キーだけ）しか消していなかった。実績
 * (utils/achievementStorage.ts)・Heart残高(utils/heartRepository.ts)・プロフィール
 * (utils/profileStorage.ts)・DOPA PASS状態(payment/entitlementRepository.ts)・各種統計・
 * Challenge履歴キャッシュ等は全てlocalStorageに個別キーで保存されており、どれも
 * サーバー側の削除とは無関係に端末側へ残り続けていた——これが「見た目は消えていない」
 * というCEO報告の実体(サーバーは正しく消えていたが、クライアントのローカルキャッシュだけ
 * 残留していたサーバー/クライアント不整合)。
 *
 * このアプリの全てのlocalStorageキーは例外なく'dopagaki:'で始まる(utils/storage.ts・
 * utils/achievementStorage.ts・utils/heartRepository.ts・payment/entitlementRepository.ts等、
 * 全モジュールでこの接頭辞規約が徹底されている——grep -roP "dopagaki:[a-zA-Z0-9_.-]*"で
 * 確認済み)。IndexedDBやCapacitor Preferencesは一切使われていない(localStorageのみが
 * クライアント永続化層)。そのため、個々のキーを手で列挙してリストを保守するのではなく、
 * 'dopagaki:'で始まる全キーを一括で消す——将来新しい機能がキーを追加しても、この接頭辞
 * 規約を守っている限り自動的に対象になる(手動リストの更新漏れによる再発を防ぐ)。
 */
const DOPAGAKI_LOCAL_STORAGE_PREFIX = 'dopagaki:'

/** アカウント削除/端末削除の成功後に呼ぶ。この端末のdopagaki関連localStorageを全て消す。 */
export function clearAllDopagakiLocalState(): void {
  try {
    const keysToRemove: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith(DOPAGAKI_LOCAL_STORAGE_PREFIX)) keysToRemove.push(key)
    }
    for (const key of keysToRemove) localStorage.removeItem(key)
  } catch {
    // localStorage不可の環境(プライベートモード等)では単に何もしない。致命的ではない。
  }
}
