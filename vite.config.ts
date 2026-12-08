import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Vercelは全ビルドにVERCEL_ENV（'production' | 'preview' | 'development'）を自動設定するが、
// Cloudflare Workers Buildsはこれを設定せず、代わりにビルド対象ブランチ名をWORKERS_CI_BRANCHへ
// 入れる（Production環境として設定したブランチかどうかはWORKERS_CI_BRANCH側で判定する必要が
// ある）。どちらの変数も存在しない場合（ローカルのvite dev/vite preview）は、既存どおり
// 「Production外」として扱う（確認用画面を到達可能にする）。
//
// [最終ビルド準備ラウンド] 上記2つはどちらもWeb（Vercel/Cloudflare Workers Builds）専用の
// CI変数で、iOS TestFlightビルド（.github/workflows/ios-testflight.ymlのmacOS runner）は
// どちらも設定しないため、isProductionBuild()は常にfalseへfall throughしていた——結果、
// TestFlightの実機ビルド（CEOへ配布される審査提出用・一般公開用ビルドそのもの）でも
// __DOPAGAKI_PREVIEW_ENABLED__が常にtrueのままとなり、QAボタン・各QAパネルが実機画面に
// 残り続けていた（CEOのTestFlight 1.0(4)実機確認で発覚）。ios-testflight.ymlのビルドステップで
// 明示的にIOS_TESTFLIGHT_BUILD=trueを渡すことで、この一系統もProduction相当として扱う。
// [本番公開ラウンド] 実際にdopagakigame.comへデプロイされるブランチは`main`ではなく
// `cloudflare/ver5-migration`（.github/workflows/cloudflare-deploy.ymlがWORKERS_CI_BRANCHへ
// そのブランチ名を渡す）。このブランチも明示的にProduction扱いにしないと、QAパネル・
// デバッグ機能・QA決済（本物の決済は発生せず無料でDOPA PASSが付与される）が一般公開ビルドに
// そのまま残ってしまう。
function isProductionBuild(): boolean {
  if (process.env.VERCEL_ENV) return process.env.VERCEL_ENV === 'production'
  if (process.env.WORKERS_CI_BRANCH) return process.env.WORKERS_CI_BRANCH === 'main' || process.env.WORKERS_CI_BRANCH === 'cloudflare/ver5-migration'
  if (process.env.IOS_TESTFLIGHT_BUILD) return process.env.IOS_TESTFLIGHT_BUILD === 'true'
  return false
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    // Production以外（Preview・ローカル開発）でのみ、OVERDRIVE演出確認用画面を到達可能にする。
    // Productionビルドではこの定数がリテラルfalseとしてインライン化され、
    // 確認用画面のコードパスは実行時に到達し得ない。
    __DOPAGAKI_PREVIEW_ENABLED__: JSON.stringify(!isProductionBuild()),
  },
})
