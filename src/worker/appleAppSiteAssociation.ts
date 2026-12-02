/**
 * 次フェーズ（iOS化ラウンド、作業B-3）: Universal Links（Apple App Site Association）の
 * サーバー側定義。/challenge/:id・/s/:idの2つの既存共有URLパス（challenge/url.ts・
 * share/resultShareUrl.tsのPATH_PREFIXとそれぞれ一致）だけをiOSアプリへディープリンクさせる。
 *
 * [post-QA統合ラウンド P3-13] 以前はappIDのTeam ID部分をソースコードへ直接
 * TEAMID_PLACEHOLDERとハードコードしていた（＝CEOが実際のTeam IDに差し替えるには
 * このファイルをコード変更する必要があった）。AUTH_SECRET/GOOGLE_CLIENT_IDS等と同じ
 * 既存パターン（env.d.ts参照）に合わせ、env.APPLE_TEAM_ID（Workerシークレット、
 * `wrangler secret put APPLE_TEAM_ID`——fastlane/GitHub Secretsの同名の値と同じ10桁を
 * そのまま設定すればよい）から読む。未設定の間はこれまで通りTEAMID_PLACEHOLDERのまま
 * （＝Universal Linksはまだ有効にならないだけで、既存の静的サイト配信・他のエンドポイントには
 * 一切影響しない）。
 *
 * Xcode側のAssociated Domainsケイパビリティ・entitlements（ios/App/App/App.entitlements、
 * ios/fastlane/Fastfile ensure_associated_domains_capability）と両方が揃って初めて
 * Universal Linksが有効になる——このファイルはサーバー側の半分だけ。
 */
const TEAM_ID_PLACEHOLDER = 'TEAMID_PLACEHOLDER'
const BUNDLE_ID = 'com.yugonakai.dopagakigame'

export function buildAppleAppSiteAssociation(teamId?: string): string {
  const resolvedTeamId = teamId && teamId.trim().length > 0 ? teamId.trim() : TEAM_ID_PLACEHOLDER
  return JSON.stringify({
    applinks: {
      apps: [],
      details: [
        {
          appID: `${resolvedTeamId}.${BUNDLE_ID}`,
          paths: ['/challenge/*', '/s/*'],
        },
      ],
    },
  })
}
