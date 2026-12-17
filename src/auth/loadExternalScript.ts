/**
 * Google Identity Services / Sign in with Apple JSの両方とも、ベンダー配布の
 * <script>タグを動的に1回だけ読み込む方式（index.htmlのgtag.jsと同じ既存パターン）。
 * 同じURLへの重複呼び出しは同じPromiseを返す（複数のサインインボタンが同時に
 * マウントされても、スクリプトタグを2つ追加しない）。
 */
const loadedScripts = new Map<string, Promise<void>>()

export function loadExternalScript(src: string): Promise<void> {
  const existing = loadedScripts.get(src)
  if (existing) return existing

  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error(`failed to load script: ${src}`))
    document.head.appendChild(script)
  })
  loadedScripts.set(src, promise)
  return promise
}
