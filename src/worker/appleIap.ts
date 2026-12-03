import type { AuthContext } from './auth'
import { identityStillExists } from './auth'
import { grantPass } from './entitlementsRepository'

/**
 * iOS化・認証基盤ラウンド（設計書§11）: Apple IAP（DOPA PASS、product id
 * com.yugonakai.dopagakigame.dopapass、CEOが既にApp Store Connectへ登録済み）の
 * サーバー側検証。
 *
 * 設計上の重要な判断（検証方式）: StoreKit2のsignedTransactionInfo（JWS）をこのWorker内で
 * 自前で署名検証（Appleのx5c証明書チェーンをAppleのルートCAまで辿る、フルのX.509検証）
 * することは行わない——Cloudflare WorkersのWeb Crypto APIにX.509証明書パース機能が無く、
 * 自前実装は実質的に独自のPKI実装になってしまい、品質・保守性の両面で正しい選択ではない。
 * 代わりに、Appleの公式App Store Server API（サーバー間の認証済みHTTPSのpull）を
 * 使う——このWorker自身がES256署名済みJWTでAppleへ直接リクエストし、Apple自身が
 * 検証済みのトランザクション情報を返す。この「Appleへの直接のTLS接続」自体が信頼の
 * 境界であり、返ってきたJWSの中身（base64urlのJSON）をデコードするだけで安全に使える
 * （Appleから直接pullしたデータを、さらに自分で署名検証し直す必要はない）。
 *
 * 一方、/api/iap/notifications（Apple Server Notifications V2、Apple→このWorkerへの
 * 一方的なpush）は、届いたペイロードを信用の起点にしない——通知はあくまで
 * 「このtransactionIdを再確認せよ」という트리거として扱い、実際の判断は必ず
 * このモジュールのfetchTransactionInfo()でAppleへ直接問い合わせた結果を使う。
 */

export const DOPA_PASS_PRODUCT_ID = 'com.yugonakai.dopagakigame.dopapass'

/**
 * 独立レビューで発見された問題への対応（item 3）: handleRestoreOnTokenMismatch()は
 * 「このtransactionIdが過去に一度でも検証済みなら救済する」という判断だけで、救済先の
 * identityの数に一切上限を持たなかった。ゲスト登録は誰でも無制限に新規playerIdを
 * 作れるため、一度でも1つの正当なtransactionId（サポート問い合わせのスクリーンショット・
 * ログ漏洩・SNSでの晒し等、何らかの経路で漏れたもの）を知った第三者は、新しいゲスト
 * identityを何個でも作って同じtransactionIdでrestoreを呼び、全てにDOPA PASSを
 * 付与させることができた——正規の「機種変更後のrestore」は1人の利用者が一生の間に
 * 数回行う程度のはずで、この回数を大きく超えるfan-outは正当な利用から外れる。
 * 1つのoriginal_transaction_idあたりの救済先identity数をこの小さな値で上限する。
 */
const MAX_RESTORE_BENEFICIARIES_PER_TRANSACTION = 5

export interface AppStoreTransactionInfo {
  transactionId: string
  originalTransactionId: string
  bundleId: string
  productId: string
  appAccountToken: string | null
  purchaseDate: number
  revocationDate: number | null
  environment: 'Sandbox' | 'Production'
}

function base64UrlDecodeToUint8Array(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** JWSの中身（検証済みとしてAppleから直接pullした前提）をデコードするだけの関数。署名検証はしない。 */
function decodeJwsPayload<T>(jws: string): T | null {
  const parts = jws.split('.')
  if (parts.length !== 3) return null
  try {
    const json = new TextDecoder().decode(base64UrlDecodeToUint8Array(parts[1]))
    return JSON.parse(json) as T
  } catch {
    return null
  }
}

function standardBase64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/** .p8（PKCS8 PEM、CEOがBase64エンコードして保存した文字列）からCryptoKeyをimportする。 */
async function importIapPrivateKey(base64PemContent: string): Promise<CryptoKey> {
  const pem = atob(base64PemContent)
  const der = pem
    .replace(/-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----/, '')
    .replace(/\s+/g, '')
  const keyBytes = standardBase64ToBytes(der)
  return crypto.subtle.importKey('pkcs8', keyBytes, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
}

export interface AppleIapEnv {
  APPLE_IAP_KEY_ID?: string
  APPLE_IAP_ISSUER_ID?: string
  APPLE_IAP_KEY_CONTENT?: string
  APPLE_BUNDLE_ID?: string
  /**
   * Phase 9（セキュリティ強化ラウンド、item 6）: 本番では未設定（false扱い）、Preview/QAでは
   * 'true'。App Store SandboxのテストトランザクションはProduction環境のAppleアカウントでも
   * 作れてしまうため、本番でこれを許可したままだと「本物のApp Storeで一度も課金していない」
   * Sandboxトランザクションで本番のDOPA PASSが付与されてしまう。
   */
  APPLE_IAP_ALLOW_SANDBOX?: string
}

function isAppleIapConfigured(env: AppleIapEnv): env is Required<AppleIapEnv> {
  return !!(env.APPLE_IAP_KEY_ID && env.APPLE_IAP_ISSUER_ID && env.APPLE_IAP_KEY_CONTENT && env.APPLE_BUNDLE_ID)
}

/** App Store Server APIを呼ぶためのES256署名付きJWT（最大1時間有効、Appleの要件）。 */
async function signAppStoreServerJwt(env: Required<AppleIapEnv>, nowMs: number): Promise<string> {
  const header = { alg: 'ES256', kid: env.APPLE_IAP_KEY_ID, typ: 'JWT' }
  const nowSec = Math.floor(nowMs / 1000)
  const payload = { iss: env.APPLE_IAP_ISSUER_ID, iat: nowSec, exp: nowSec + 20 * 60, aud: 'appstoreconnect-v1', bid: env.APPLE_BUNDLE_ID }
  const encodedHeader = toBase64Url(new TextEncoder().encode(JSON.stringify(header)))
  const encodedPayload = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)))
  const signingInput = `${encodedHeader}.${encodedPayload}`
  const key = await importIapPrivateKey(env.APPLE_IAP_KEY_CONTENT)
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(signingInput))
  return `${signingInput}.${toBase64Url(new Uint8Array(signature))}`
}

interface RawTransactionResponse {
  signedTransactionInfo: string
}

interface RawTransactionPayload {
  transactionId: string
  originalTransactionId: string
  bundleId: string
  productId: string
  appAccountToken?: string
  purchaseDate: number
  revocationDate?: number
  environment: 'Sandbox' | 'Production'
}

/**
 * Appleへ直接pullする。どの環境（Sandbox/Production）のトランザクションかは呼び出し側には
 * わからないため、Appleの推奨どおりProduction→Sandboxの順に試す。
 */
/**
 * [第2回post-QA統合ラウンド P0-2] Appleの App Store Server API は、クライアントで
 * StoreKit2購入(purchaseProduct)が完了した直後の数百ms〜数秒間、同じtransactionIdを
 * Transaction Info エンドポイントへ問い合わせても一時的に404/見つからない状態になる
 * ことがある（Apple公式に「結果整合性(eventual consistency)」として知られる既知の挙動で、
 * ドキュメント上も即時の整合性を保証していない）。これまでは本番→Sandboxの各1回だけの
 * 単発fetchで、どちらも失敗した場合は即座にapple_lookup_failedとして購入全体を失敗扱い
 * していた——クライアント側は「StoreKitの購入シートは正常に完了したのに、サーバー検証だけ
 * 失敗する」という、今回のCEO報告（「購入を完了できませんでした」）と整合する症状になる。
 * 各エンドポイントに対して短い間隔を空けて複数回リトライし、一時的な遅延を吸収する。
 */
const TRANSACTION_INFO_RETRY_DELAYS_MS = [0, 400, 900]

async function sleep(ms: number): Promise<void> {
  if (ms <= 0) return
  await new Promise((resolve) => setTimeout(resolve, ms))
}

async function fetchTransactionInfoFromBase(base: string, transactionId: string, jwt: string): Promise<AppStoreTransactionInfo | null> {
  for (const delayMs of TRANSACTION_INFO_RETRY_DELAYS_MS) {
    await sleep(delayMs)
    try {
      const res = await fetch(`${base}/inApps/v1/transactions/${encodeURIComponent(transactionId)}`, {
        headers: { Authorization: `Bearer ${jwt}` },
      })
      if (!res.ok) {
        // [第2回post-QA統合ラウンド P0-2深掘り] これまでは404(結果整合性待ち)も401
        // (JWT署名鍵/kid/issuer不一致——Apple側の認証情報の設定ミス)も区別せず同じ
        // "apple_lookup_failed"へ握りつぶしていた。この2つは全く異なる対処が必要
        // (前者はリトライで自然に解消する、後者はCEOに登録してもらったApple API
        // キー自体を再確認する必要がある)。status（数値のみ、秘密情報を含まない）を
        // ログへ残すことで、次回実機再現時にどちらだったかを判別できるようにする。
        console.error('iap_apple_server_api_non_ok', { base, status: res.status })
        continue
      }
      const body = (await res.json()) as RawTransactionResponse
      const payload = decodeJwsPayload<RawTransactionPayload>(body.signedTransactionInfo)
      if (!payload) {
        console.error('iap_apple_server_api_jws_decode_failed', { base })
        continue
      }
      return {
        transactionId: payload.transactionId,
        originalTransactionId: payload.originalTransactionId,
        bundleId: payload.bundleId,
        productId: payload.productId,
        appAccountToken: payload.appAccountToken ?? null,
        purchaseDate: payload.purchaseDate,
        revocationDate: payload.revocationDate ?? null,
        environment: payload.environment,
      }
    } catch (error) {
      console.error('iap_apple_server_api_fetch_error', { base, message: error instanceof Error ? error.message : String(error) })
      continue
    }
  }
  return null
}

export async function fetchTransactionInfo(env: AppleIapEnv, transactionId: string, nowMs: number): Promise<AppStoreTransactionInfo | null> {
  if (!isAppleIapConfigured(env)) return null
  const jwt = await signAppStoreServerJwt(env, nowMs)

  for (const base of ['https://api.storekit.itunes.apple.com', 'https://api.storekit-sandbox.itunes.apple.com']) {
    const info = await fetchTransactionInfoFromBase(base, transactionId, jwt)
    if (info) return info
  }
  return null
}

const UUID_V5_NAMESPACE = 'c6b1a3a0-2f0e-4d5a-9f3d-6a1b7e2c8d4f' // このプロジェクト専用の固定namespace（RFC4122の意味での任意のUUID）

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return bytes
}

function uuidToBytes(uuid: string): Uint8Array {
  return hexToBytes(uuid.replace(/-/g, ''))
}

function bytesToUuid(bytes: Uint8Array): string {
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/**
 * RFC4122 UUID v5（namespace+nameのSHA-1ハッシュ）。同じidentity文字列からは常に
 * 同じUUIDが決定的に導出されるため、サーバー側に「このユーザーのappAccountTokenは何か」を
 * 別途保存する必要がない——購入検証時に、今の認証済みidentityから同じ計算をもう一度行う
 * だけで期待値が得られる（Capgo native-purchasesプラグインのドキュメントが推奨する方式）。
 */
export async function deriveAppAccountToken(identity: string): Promise<string> {
  const namespaceBytes = uuidToBytes(UUID_V5_NAMESPACE)
  const nameBytes = new TextEncoder().encode(identity)
  const data = new Uint8Array(namespaceBytes.length + nameBytes.length)
  data.set(namespaceBytes, 0)
  data.set(nameBytes, namespaceBytes.length)
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-1', data))
  const uuidBytes = digest.slice(0, 16)
  uuidBytes[6] = (uuidBytes[6] & 0x0f) | 0x50 // version 5
  uuidBytes[8] = (uuidBytes[8] & 0x3f) | 0x80 // variant RFC4122
  return bytesToUuid(uuidBytes)
}

/** 現在の認証済みidentityに対する、期待されるappAccountToken。accountId優先（連携済みなら常にそちら）。 */
export function expectedAppAccountTokenIdentity(auth: AuthContext): string {
  return auth.accountId ? `account:${auth.accountId}` : `device:${auth.playerId}`
}

export type VerifyPurchaseResult =
  | { ok: true; alreadyProcessed: boolean }
  | {
      ok: false
      reason:
        | 'apple_lookup_failed'
        | 'wrong_product'
        | 'wrong_bundle'
        | 'token_mismatch'
        | 'revoked'
        | 'not_configured'
        | 'identity_deleted'
        | 'restore_limit_reached'
        | 'sandbox_not_allowed'
        | 'sign_in_required'
    }

/**
 * 購入検証のエントリポイント。Apple直接pull→商品ID/バンドルID/リファンド状態の検証→
 * appAccountTokenが一致すれば通常の新規購入処理、一致しなければ
 * handleRestoreOnTokenMismatch()（デバイス変更後のrestore救済）へ。
 */
export async function verifyAndGrantPurchase(
  db: D1Database,
  env: AppleIapEnv,
  auth: AuthContext,
  transactionId: string,
  nowMs: number,
): Promise<VerifyPurchaseResult> {
  if (!isAppleIapConfigured(env)) return { ok: false, reason: 'not_configured' }

  const info = await fetchTransactionInfo(env, transactionId, nowMs)
  if (!info) return { ok: false, reason: 'apple_lookup_failed' }
  if (info.productId !== DOPA_PASS_PRODUCT_ID) return { ok: false, reason: 'wrong_product' }
  if (info.bundleId !== env.APPLE_BUNDLE_ID) return { ok: false, reason: 'wrong_bundle' }
  if (info.revocationDate !== null) return { ok: false, reason: 'revoked' }
  if (info.environment === 'Sandbox' && env.APPLE_IAP_ALLOW_SANDBOX !== 'true') return { ok: false, reason: 'sandbox_not_allowed' }

  const expectedIdentity = expectedAppAccountTokenIdentity(auth)
  const expectedToken = await deriveAppAccountToken(expectedIdentity)
  // [token_mismatch根本原因] StoreKit2のpurchaseOptions(.appAccountToken(UUID))へ渡す際、
  // @capgo/native-purchasesのiOS実装はUUID(uuidString:)でSwiftのUUID型に変換してから
  // 渡す。AppleのApp Store Server APIがこのJWS内のappAccountTokenを返す際、SwiftのUUID型を
  // 経由した値は大文字のuuidString表現で埋め込まれる——一方deriveAppAccountToken()が
  // サーバー側で決定的に導出する値は常に小文字。両者は値として同一のUUIDでも文字列としては
  // 一致せず、実機の本番トランザクションで初めてこの大文字小文字差が可視化された
  // （ユニットテストはこれまで両辺とも小文字のderiveAppAccountToken()の出力同士を比較していた
  // ため再現しなかった）。UUID自体の値の比較であることに変わりはなく、照合の厳格さは
  // 一切緩めていない——大文字小文字を無視しただけの正規化。
  if (info.appAccountToken?.toLowerCase() !== expectedToken.toLowerCase()) {
    return handleRestoreOnTokenMismatch(db, auth, info, nowMs)
  }

  const existing = await db.prepare(`SELECT transaction_id FROM iap_transactions WHERE transaction_id = ?`).bind(info.transactionId).first()
  if (existing) return { ok: true, alreadyProcessed: true }

  // fetchTransactionInfo()のApple App Store Server APIへのネットワーク往復中に、
  // 呼び出し元のidentity（device_credentials/accounts行）がDELETE /api/device・/api/account
  // により既に削除されている可能性がある。その場合ここでgrantPassすると、
  // 削除されたはずのidentityへ向けてaccount_entitlements/device_entitlementsの行が
  // 復活してしまう（削除直後のレースでのみ発生する既知の穴を閉じる）。
  if (!(await identityStillExists(db, auth))) return { ok: false, reason: 'identity_deleted' }

  await db
    .prepare(
      `INSERT INTO iap_transactions (transaction_id, original_transaction_id, product_id, player_id, account_id, app_account_token, environment, purchased_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(info.transactionId, info.originalTransactionId, info.productId, auth.accountId ? null : auth.playerId, auth.accountId, info.appAccountToken, info.environment, info.purchaseDate)
    .run()

  await grantPass(db, auth, nowMs, 'iap_apple', false)
  return { ok: true, alreadyProcessed: false }
}

/**
 * appAccountTokenが現在の呼び出し元と一致しない場合の救済パス（restore-after-device-change）。
 *
 * ゲスト（アカウント未連携）が別デバイスへ移った場合、新しいplayerIdのappAccountTokenは
 * 元の購入時のものと絶対に一致しない——これは詐欺の証拠ではなく、むしろ「ゲストのまま
 * デバイスを乗り換えた」という正当なケースそのもの（連携済みアカウントなら、次の
 * デバイスはOTPでそのアカウントへログインするだけで済み、IAPの再検証自体が発生しない）。
 *
 * ここで信頼の根拠にしているのは、「このtransactionIdを呼び出し元が知っている」という
 * 事実そのもの——StoreKitのrestore（Transaction.currentEntitlements / AppStore.sync()）は、
 * その端末に現在サインインしているApple IDが実際に購入した取引だけを返す。つまり
 * transactionIdを知っていることは、第三者には（ネットワーク盗聴やログ漏洩等の経路を
 * 除けば）実質的に得られない、本人であることの状況証拠になる。
 *
 * そのため、このtransactionId（またはoriginal_transaction_id）が過去に一度でも
 * 正規に検証済み（iap_transactionsに記録済み）であれば、今回の呼び出し元の
 * identityへも同じDOPA_PASSを付与する——promoteDeviceToAccountと同じ「コピー」
 * （元の記録は消さない）。後でこの購入がリファンドされた場合、
 * revokePassForOriginalTransaction()はoriginal_transaction_idで検索するため、
 * ここで追加した行も含めて全ての受益者から正しく剥奪できる。
 *
 * 一度も検証されたことのないtransactionId（＝本当に他人の取引を偽って名乗る詐欺）は、
 * 救済の対象にならずtoken_mismatchのまま拒否される。
 */
async function handleRestoreOnTokenMismatch(
  db: D1Database,
  auth: AuthContext,
  info: AppStoreTransactionInfo,
  nowMs: number,
): Promise<VerifyPurchaseResult> {
  // Phase9（セキュリティ強化ラウンド、item 5）: fan-out上限(MAX_RESTORE_BENEFICIARIES_PER_TRANSACTION)
  // だけでは「leaked transactionIdを知っているだけの第三者」が購入者である証明にならない
  // ——CEOの明示要求により、Phase8で実在のGoogle/Appleサインインが導入された今、
  // restore救済はサインイン済み(accountIdを持つ)identityのみに限定する。純粋な未連携ゲストは
  // ここで拒否し、まずサインインするよう案内する——正規の機種変更・再インストールは
  // サインインする意思がある購入者を一切妨げない（アカウント単位のPASSは全デバイスで共有される）。
  if (!auth.accountId) return { ok: false, reason: 'sign_in_required' }

  const existingForTransaction = await db
    .prepare(`SELECT transaction_id FROM iap_transactions WHERE transaction_id = ? OR original_transaction_id = ?`)
    .bind(info.transactionId, info.originalTransactionId)
    .first()
  if (!existingForTransaction) return { ok: false, reason: 'token_mismatch' }

  // こちらもverifyAndGrantPurchase本体と同じ理由で、Apple側へのネットワーク往復中に
  // 呼び出し元のidentityが削除されていないか、grantPassの直前に改めて確認する。
  if (!(await identityStillExists(db, auth))) return { ok: false, reason: 'identity_deleted' }

  const restoreRecordId = `${info.transactionId}:restored:${auth.accountId ?? auth.playerId}`
  const alreadyRestoredHere = await db.prepare(`SELECT transaction_id FROM iap_transactions WHERE transaction_id = ?`).bind(restoreRecordId).first()
  if (!alreadyRestoredHere) {
    // 同じidentityへの再restore（アプリ再起動時の毎回のrestore呼び出し等）は何度でも許すが、
    // ここから先は「新しいidentityへの救済」なので、1つのoriginal_transaction_idあたりの
    // 救済先の総数に上限を掛ける——leaked transactionIdによる無制限fan-outを防ぐため。
    const beneficiaryCount = await db
      .prepare(`SELECT COUNT(*) as cnt FROM iap_transactions WHERE original_transaction_id = ? AND transaction_id LIKE '%:restored:%'`)
      .bind(info.originalTransactionId)
      .first<{ cnt: number }>()
    if ((beneficiaryCount?.cnt ?? 0) >= MAX_RESTORE_BENEFICIARIES_PER_TRANSACTION) {
      return { ok: false, reason: 'restore_limit_reached' }
    }

    await db
      .prepare(
        `INSERT INTO iap_transactions (transaction_id, original_transaction_id, product_id, player_id, account_id, app_account_token, environment, purchased_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(restoreRecordId, info.originalTransactionId, info.productId, auth.accountId ? null : auth.playerId, auth.accountId, info.appAccountToken, info.environment, info.purchaseDate)
      .run()
  }

  await grantPass(db, auth, nowMs, 'iap_apple', false)
  return { ok: true, alreadyProcessed: !!alreadyRestoredHere }
}

/**
 * Apple Server Notifications V2（REFUND/REVOKE）対応。通知ペイロード自体は信用の起点に
 * しない——originalTransactionIdをヒントとして、該当する過去の検証済みトランザクションを
 * iap_transactionsから探し、見つかった側（player_id/account_id）のDOPA PASSを剥奪する。
 * このWorkerはAppleへ再問い合わせして裏取りまではしない（リファンド通知の目的上、Appleの
 * 通知自体がリファンド処理の起点として十分であり、むしろ即座に失効させることが優先される）。
 */
export async function revokePassForOriginalTransaction(db: D1Database, originalTransactionId: string, nowMs: number): Promise<void> {
  const rows = await db
    .prepare(`SELECT transaction_id, player_id, account_id FROM iap_transactions WHERE original_transaction_id = ? AND revoked_at IS NULL`)
    .bind(originalTransactionId)
    .all<{ transaction_id: string; player_id: string | null; account_id: string | null }>()

  for (const row of rows.results) {
    await db.prepare(`UPDATE iap_transactions SET revoked_at = ? WHERE transaction_id = ?`).bind(nowMs, row.transaction_id).run()
    if (row.account_id) {
      await db.prepare(`DELETE FROM account_entitlements WHERE account_id = ? AND entitlement_key = 'DOPA_PASS'`).bind(row.account_id).run()
    } else if (row.player_id) {
      await db.prepare(`DELETE FROM device_entitlements WHERE player_id = ? AND entitlement_key = 'DOPA_PASS'`).bind(row.player_id).run()
    }
  }
}
