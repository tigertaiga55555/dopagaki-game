/**
 * 次フェーズ（iOS化ラウンド、作業B-6）: プライバシーポリシー・利用規約・サポートページ。
 * App Store Connectのプライバシーポリシー/サポートURL欄に使える、安定した実URLが必要
 * なため、SPA（React）ではなくWorkerから直接返す素のHTML（JS不要、クローラー・審査
 * ツールからも確実に読める）にする。
 *
 * プライバシーポリシー・利用規約の内容は「この文書はドラフトです。公開前に法務確認が
 * 必要です。」を明示し、実装済みの機能だけを記載する（未実装の機能を記載しない）。
 */
function wrapHtml(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}｜ドパガキゲーム</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", sans-serif; background:#0a0a0f; color:#eee; line-height:1.8; padding: max(24px, env(safe-area-inset-top)) max(20px, env(safe-area-inset-right)) max(40px, env(safe-area-inset-bottom)) max(20px, env(safe-area-inset-left)); max-width: 720px; margin: 0 auto; }
  h1 { font-size: 1.4rem; margin-bottom: 0.5rem; }
  h2 { font-size: 1.1rem; margin-top: 2rem; color:#f9a8d4; }
  .draft-notice { background:#422006; color:#fde68a; padding:12px 16px; border-radius:8px; font-size:0.9rem; margin-bottom:1.5rem; }
  a { color:#f9a8d4; }
</style>
</head>
<body>
${bodyHtml}
</body>
</html>`
}

const DRAFT_NOTICE = '<p class="draft-notice">この文書はドラフトです。公開前に法務確認が必要です。</p>'

export function buildPrivacyPolicyHtml(): string {
  return wrapHtml(
    'プライバシーポリシー',
    `<h1>プライバシーポリシー</h1>
${DRAFT_NOTICE}
<p>「ドパガキゲーム」（以下「本アプリ」）における、利用者情報の取り扱いについて説明します。</p>
<h2>収集する情報</h2>
<ul>
<li>端末ごとに自動生成される匿名の識別子（アカウント登録・ログインは不要です）</li>
<li>ニックネーム・アバター選択（利用者が入力・選択した内容）</li>
<li>実績・称号・対戦記録・挑戦状（Challenge）の内容（ゲームプレイに伴い生成されるデータ）</li>
<li>フレンド関係・オンライン状態（フレンド機能利用時のみ）</li>
</ul>
<p>上記の多くは端末内（ローカルストレージ）に保存され、対戦の正式な記録や挑戦状データの一部のみサーバー（Cloudflare）に保存されます。</p>
<h2>今後追加予定の情報収集（未実装・実装時に本文書を更新します）</h2>
<ul>
<li>アプリ内課金（DOPA PASS）に伴う購入記録</li>
<li>広告配信（AdMob）に伴う広告識別子等</li>
<li>アカウント連携機能導入時の、連携に必要な最小限の情報</li>
</ul>
<h2>第三者への提供</h2>
<p>現時点で、収集した情報を外部の第三者へ提供することはありません。広告配信機能の導入後は、Google AdMob等の第三者SDKの利用に伴うデータ取り扱いについて、本文書を更新のうえ明記します。</p>
<h2>お問い合わせ</h2>
<p><a href="/support">サポートページ</a>をご覧ください。</p>`,
  )
}

export function buildTermsOfServiceHtml(): string {
  return wrapHtml(
    '利用規約',
    `<h1>利用規約</h1>
${DRAFT_NOTICE}
<p>本規約は、「ドパガキゲーム」（以下「本アプリ」）の利用条件を定めるものです。</p>
<h2>禁止事項</h2>
<ul>
<li>不正な手段によるゲームデータの改ざん・不正取得</li>
<li>他の利用者になりすます行為</li>
<li>他の利用者への迷惑行為・誹謗中傷</li>
<li>本アプリの運営を妨害する行為</li>
</ul>
<h2>DOPA PASS（アプリ内課金）について</h2>
<p>DOPA PASSは買い切り型の有料機能解放です。返金についてはApple社の利用規約・ポリシーに従います。</p>
<h2>免責事項</h2>
<p>本アプリの利用により生じたいかなる損害についても、運営者は故意または重過失がある場合を除き責任を負いません。</p>
<h2>サービスの変更・終了</h2>
<p>運営者は、利用者への事前の告知をもって、本アプリの内容を変更し、または提供を終了することがあります。</p>
<h2>準拠法</h2>
<p>本規約の解釈にあたっては、日本法を準拠法とします。</p>`,
  )
}

export function buildSupportPageHtml(): string {
  return wrapHtml(
    'サポート',
    `<h1>サポート</h1>
<h2>お問い合わせ</h2>
<p>ドパガキゲームに関するお問い合わせ先は、CEOによる設定が必要です（現時点ではプレースホルダーです）。</p>
<h2>よくある質問</h2>
<p><strong>Q. データは引き継げますか？</strong><br>A. 現在、端末・OS間（Web／iOS）でのデータ引き継ぎ機能は準備中です。</p>
<p><strong>Q. DOPA PASSの購入を復元したい</strong><br>A. iOS版リリース後、App内の購入復元機能からお試しください。</p>`,
  )
}
