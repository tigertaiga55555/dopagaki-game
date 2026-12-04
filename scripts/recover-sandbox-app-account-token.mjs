#!/usr/bin/env node
/**
 * [token_mismatch復旧、CEO承認済み・一時的なスクリプト] Apple公式のSet App Account Token
 * （PUT /inApps/v1/transactions/{originalTransactionId}/appAccountToken、
 * https://developer.apple.com/documentation/appstoreserverapi/set-app-account-token）を使い、
 * Sandbox環境で過去に未記録のまま残ってしまった特定の1件の取引のappAccountTokenだけを
 * 正しい値に書き換えて復旧する。
 *
 * このスクリプトはWorkerのデプロイ済みコードとは完全に独立している——verifyAndGrantPurchase・
 * handleRestoreOnTokenMismatchの購入者照合・不正購入防止ロジックには一切触れず、Appleの
 * サーバーに保存されている取引データだけを修正する。復旧作業完了後、このファイルは削除する。
 *
 * 安全確認（実行前に必ず全て確認すること。1つでも満たさない場合は実行しない）:
 *   1. iap_recovery_pendingから取得したbundle_idがAPPLE_BUNDLE_IDの値と一致する
 *   2. product_idがcom.yugonakai.dopagakigame.dopapassと一致する
 *   3. environmentが'Sandbox'である（'Production'なら絶対に実行しない）
 *   4. account_idが、以前のiap_verify_diagnostics記録のexpected_token_hashと
 *      diagnosticHash(deriveAppAccountToken('account:<account_id>'))が一致することで
 *      本人（CEO自身のテスト用アカウント）であることを確認済み
 *
 * 使い方:
 *   node scripts/recover-sandbox-app-account-token.mjs \
 *     --original-transaction-id "<iap_recovery_pendingから取得した生のoriginalTransactionId>" \
 *     --account-id "<確認済みのaccount_id>"
 *
 * 必要な環境変数（既存のApple Developer鍵をそのまま使う。新しい権限は一切不要）:
 *   APPLE_IAP_KEY_ID, APPLE_IAP_ISSUER_ID, APPLE_IAP_KEY_CONTENT, APPLE_BUNDLE_ID
 *
 * 秘密鍵・appAccountTokenの生値は標準出力へ一切出さない（ハッシュの先頭16文字のみ）。
 */
import { deriveAppAccountToken, diagnosticHash, expectedAppAccountTokenIdentity, signAppStoreServerJwt } from '../src/worker/appleIap.ts'

function parseArgs(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i]?.replace(/^--/, '')
    out[key] = argv[i + 1]
  }
  return out
}

async function decodeJwsPayload(jws) {
  const parts = jws.split('.')
  if (parts.length !== 3) return null
  const padded = parts[1].replace(/-/g, '+').replace(/_/g, '/')
  const binary = Buffer.from(padded + '='.repeat((4 - (padded.length % 4)) % 4), 'base64').toString('binary')
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return JSON.parse(new TextDecoder().decode(bytes))
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const originalTransactionId = args['original-transaction-id']
  const accountId = args['account-id']
  if (!originalTransactionId || !accountId) {
    console.error('Usage: node recover-sandbox-app-account-token.mjs --original-transaction-id <id> --account-id <id>')
    process.exit(1)
  }

  for (const key of ['APPLE_IAP_KEY_ID', 'APPLE_IAP_ISSUER_ID', 'APPLE_IAP_KEY_CONTENT', 'APPLE_BUNDLE_ID']) {
    if (!process.env[key]) {
      console.error(`Missing required env var: ${key}`)
      process.exit(1)
    }
  }
  const env = {
    APPLE_IAP_KEY_ID: process.env.APPLE_IAP_KEY_ID,
    APPLE_IAP_ISSUER_ID: process.env.APPLE_IAP_ISSUER_ID,
    // [修正] GitHub Secretの中身は生のPEMテキストそのもの（cloudflare-secrets-sync.ymlが
    // Cloudflare Worker Secretへ渡す時にも同じ変換をしている）。importIapPrivateKey()は
    // 「既にbase64エンコードされたPEM」を期待するため、ここで一度base64化してから渡す。
    APPLE_IAP_KEY_CONTENT: Buffer.from(process.env.APPLE_IAP_KEY_CONTENT, 'utf8').toString('base64'),
    APPLE_BUNDLE_ID: process.env.APPLE_BUNDLE_ID,
  }

  const expectedToken = await deriveAppAccountToken(expectedAppAccountTokenIdentity({ playerId: '', accountId }))
  console.log('expected appAccountToken hash (not the raw value):', await diagnosticHash(expectedToken))

  const nowMs = Date.now()
  const jwt = await signAppStoreServerJwt(env, nowMs)
  const base = 'https://api.storekit-sandbox.itunes.apple.com' // Sandboxのみ。Production base URLは絶対に使わない。

  console.log(`PUT ${base}/inApps/v1/transactions/${originalTransactionId}/appAccountToken`)
  const putRes = await fetch(`${base}/inApps/v1/transactions/${encodeURIComponent(originalTransactionId)}/appAccountToken`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${jwt}`, 'content-type': 'application/json' },
    body: JSON.stringify({ appAccountToken: expectedToken }),
  })
  console.log('PUT status:', putRes.status)
  if (!putRes.ok) {
    const body = await putRes.text().catch(() => '')
    console.error('PUT failed. Response body (no secrets expected in Apple error bodies):', body)
    process.exit(1)
  }

  // 実行後、Appleから取引情報を再取得して正常に更新されたことを確認する（CEO必須条件）。
  const jwtForGet = await signAppStoreServerJwt(env, Date.now())
  const getRes = await fetch(`${base}/inApps/v1/transactions/${encodeURIComponent(originalTransactionId)}`, {
    headers: { Authorization: `Bearer ${jwtForGet}` },
  })
  if (!getRes.ok) {
    console.error('Post-update GET failed with status', getRes.status)
    process.exit(1)
  }
  const getBody = await getRes.json()
  const payload = await decodeJwsPayload(getBody.signedTransactionInfo)
  const actualHash = payload?.appAccountToken ? await diagnosticHash(String(payload.appAccountToken).toLowerCase()) : null
  const expectedHash = await diagnosticHash(expectedToken)
  console.log('post-update actual token hash:', actualHash)
  console.log('expected token hash:         ', expectedHash)
  console.log('environment reported by Apple:', payload?.environment)
  console.log('MATCH:', actualHash === expectedHash)
  if (actualHash !== expectedHash) process.exit(1)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
