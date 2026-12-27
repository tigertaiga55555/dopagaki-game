// Renders a page with window.renderAt(seconds) frame by frame and encodes the short, once per platform variant.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { FPS, TV709, VIDEO, ffmpeg } from './build.mjs'

export const WORKERS = 3 // browsers rendering side by side

// openPage(browser) gives a page that is ready to render. outputs: { variant: file }. variants: { variant: closing words } or none.
// Everything before "outro" is the same picture in every variant, so it is rendered once. Returns what window.readAt() saw per frame.
export async function renderShort({ browsers, openPage, dir, seconds, outro, variants = {}, thumbnail, sound, outputs }) {
  const total = Math.round(seconds * FPS)
  mkdirSync(dir)
  const shown = []
  const png = (frame) => `${String(frame).padStart(4, '0')}.png`
  const names = Object.keys(variants)
  const shared = names.length ? Math.round(outro * FPS) : total
  const work = Array.from({ length: shared }, (_, frame) => ({ frame, dir }))
  for (const variant of names) {
    mkdirSync(join(dir, variant))
    for (let f = 0; f < shared; f++) symlinkSync(join(dir, png(f)), join(dir, variant, png(f)))
    for (let frame = shared; frame < total; frame++) work.push({ frame, dir: join(dir, variant), variant })
  }
  let next = 0
  await Promise.all(browsers.map(async (browser) => {
    const page = await openPage(browser)
    while (next < work.length) {
      const { frame, dir: folder, variant } = work[next++]
      if (variant) await page.evaluate((lines) => window.setVariant(lines), variants[variant])
      shown[frame] = await page.evaluate(async (t) => { await window.renderAt(t); return window.readAt(t) }, frame / FPS)
      await page.screenshot({ path: join(folder, png(frame)) })
    }
    await page.close()
  }))

  const finish = async () => {
    copyFileSync(join(dir, png(0)), thumbnail)
    const wav = join(dir, 'sound.wav')
    writeFileSync(wav, sound)
    await Promise.all(Object.entries(outputs).map(async ([variant, output]) => {
      await ffmpeg('-framerate', String(FPS), '-i', join(dir, names.length ? variant : '', '%04d.png'), '-i', wav, '-vf', `scale=${TV709},format=yuv420p,setsar=1`,
        ...VIDEO, '-crf', '14', '-c:a', 'aac', '-b:a', '192k', '-t', String(seconds), '-movflags', '+faststart', output)
      const frames = Number(execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', output]))
      if (frames !== total) throw new Error(`${frames} frames instead of ${total}`)
      console.log(output)
    }))
  }
  return { shown, finish }
}
