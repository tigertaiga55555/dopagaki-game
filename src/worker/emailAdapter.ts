/**
 * iOS化・認証基盤ラウンド（設計書§6）: メールOTP送信アダプタ。Resend（https://resend.com）
 * のHTTP APIを直接fetchで呼ぶだけの薄い層——SDKは追加しない（Workerランタイムから
 * 素のfetchで十分、依存を増やさない）。
 *
 * env.RESEND_API_KEYが未設定の間は常に{ ok: false }を返す（例外を投げない）。
 * CEOがCloudflare secretを設定するまでOTPログインは機能しないが、それ以外の
 * 既存機能には一切影響しない。
 */
export interface SendOtpEmailResult {
  ok: boolean
}

const DEFAULT_FROM_ADDRESS = 'DOPAGAKI <onboarding@resend.dev>'

export async function sendOtpEmail(
  env: { RESEND_API_KEY?: string; RESEND_FROM_ADDRESS?: string },
  email: string,
  code: string,
): Promise<SendOtpEmailResult> {
  if (!env.RESEND_API_KEY) return { ok: false }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from: env.RESEND_FROM_ADDRESS || DEFAULT_FROM_ADDRESS,
        to: [email],
        subject: 'ドパガキゲーム 確認コード',
        text: `確認コード: ${code}\n\nこのコードは10分間有効です。心当たりがない場合は、このメールを無視してください。`,
      }),
    })
    return { ok: res.ok }
  } catch {
    return { ok: false }
  }
}
