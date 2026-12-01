/**
 * 次フェーズ（iOS化ラウンド、作業B-3）: Universal Links（Apple App Site Association）の
 * サーバー側定義。/challenge/:id・/s/:idの2つの既存共有URLパス（challenge/url.ts・
 * share/resultShareUrl.tsのPATH_PREFIXとそれぞれ一致）だけをiOSアプリへディープリンクさせる。
 *
 * appIDのTeam ID部分（TEAMID_PLACEHOLDER）はCEOがApple Developer Portalで確認する実際の
 * 10桁のTeam IDに差し替える必要がある（このWorker単体では確認できない値、CEO確認事項）。
 * Xcode側のAssociated Domainsケイパビリティ設定（ios/README.md・capacitor.config.ts参照）と
 * 両方が揃って初めてUniversal Linksが有効になる——このファイルはサーバー側の半分だけ。
 */
const TEAM_ID_PLACEHOLDER = 'TEAMID_PLACEHOLDER'
const BUNDLE_ID = 'com.yugonakai.dopagakigame'

export function buildAppleAppSiteAssociation(): string {
  return JSON.stringify({
    applinks: {
      apps: [],
      details: [
        {
          appID: `${TEAM_ID_PLACEHOLDER}.${BUNDLE_ID}`,
          paths: ['/challenge/*', '/s/*'],
        },
      ],
    },
  })
}
