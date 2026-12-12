/**
 * [多言語対応ラウンド] 「Web版アプリ誘導」領域: 常設の「アプリで遊ぶ」CTA(AppDownloadCta.tsx)、
 * 共有リンク（結果シェア/挑戦状）をiPhoneで開いた際に見せるアプリ/Web選択ダイアログ
 * (AppOrWebChoice.tsx)、および結果シェア着地画面(ResultShareLandingScreen.tsx)が持つ文言。
 *
 * ResultShareLandingScreen.tsx自体はShareLandingGateとAutoRedirectToHomeの組み合わせのみで、
 * 自前のユーザー向け文字列を持たない（画面としての役割は「ホームへ誘導するだけ」）ため、
 * このinterfaceにはAppDownloadCta/AppOrWebChoiceの文言だけが含まれる。
 */
export interface ShareLandingDict {
  /**
   * ゲームのブランド名表記「ドパガキゲーム」。dictionary.tsのhome.taglineの見出しと同様、
   * ブランド名自体としてどの言語でも翻訳しない（全ロケールで同じ日本語表記を保つ）。
   */
  brandName: string
  /** 常設の「アプリで遊ぶ」CTAボタン(AppDownloadCta.tsx)のラベル。 */
  downloadCtaButtonLabel: string
  /**
   * 共有リンク（結果シェア/s/:id・挑戦状/challenge/:id）をiPhoneで開いた際、Universal Linksが
   * その場で発火しなかった場合に見せる、アプリ/Web選択ダイアログ(AppOrWebChoice.tsx)。
   */
  appOrWebChoice: {
    /** 問いかけの1行目。questionLine2と合わせて1つの問いを構成する（元実装では<br/>で2行表示）。 */
    questionLine1: string
    /** 問いかけの2行目。 */
    questionLine2: string
    openAppButton: string
    continueOnWebButton: string
  }
}
