import type { CapacitorConfig } from '@capacitor/cli';

// Universal Links（Associated Domains）: 実際の紐付けはXcodeの「Signing & Capabilities」で
// Associated Domainsケイパビリティを追加し、applinks:ver6-dopagaki-game.tiger-taiga-55555.workers.dev
// （本番移行後はproductionドメインへ差し替え）を登録する作業であり、capacitor.config.ts側の設定では
// 完結しない（Macで実機/シミュレータを開いて行う。ios/README.md参照）。
// サーバー側のapple-app-site-association（/.well-known/apple-app-site-association、
// src/worker/index.ts）は既に用意済みだが、appIDのTeam ID部分はプレースホルダーのまま
// （Apple Developer PortalのTeam IDが必要、CEO確認事項）。

const config: CapacitorConfig = {
  appId: 'com.yugonakai.dopagakigame',
  appName: 'ドパガキゲーム',
  webDir: 'dist'
};

export default config;
