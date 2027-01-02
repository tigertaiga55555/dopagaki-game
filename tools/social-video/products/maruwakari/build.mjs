// Builds a short about 丸わかり物件見学 from screen recordings of the real site.
//
//   node products/maruwakari/build.mjs products/maruwakari/jobs/<name>.json [--stills <folder> <seconds>...]   (from tools/social-video)
//
// Job file. Frame numbers count the 30 fps frames of a recording, areas are its pixels [x, y, width, height]:
//   clips       recordings, their width, the first row below the status bar ("top"), and "hidden": what must never be seen [first frame, last frame, area, reason]
//   shots       moving pieces: clip, cuts [first, last, every n-th frame], pictures per second
//   strips      a scrolled page as one tall picture: clip, cuts, the scrolling area, and the shot whose header and tab bar frame it
//   scenes      first second of every scene; "features" describes the scenes with the big phone (see page.html)
//   variants    closing words per platform, the only difference between the files; "outro" is the second from which the pictures differ
// The sound of the recordings is never used. VARIANT=<name> picks the closing words for stills.
// Output (30 fps): out/<name>/<file>-<variant>.mp4 and <file>-thumbnail.png
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { WORKERS, renderShort } from '../../shared/render.mjs'
import { TV709, clipPictures, refuseAds } from '../../shared/video.mjs'
import { strip } from './strip.mjs'

const DIR = dirname(fileURLToPath(import.meta.url)), SCREEN = 824 // width of the big phone's screen: pictures are made for it
const [jobFile, flag, stillDir, ...stillTimes] = process.argv.slice(2)
if (!jobFile) {
  console.error('Usage: node products/maruwakari/build.mjs products/maruwakari/jobs/<name>.json')
  process.exit(1)
}

async function prepare(job, tmp) {
  const shots = {}, strips = {}
  const list = (shot) => shot.cuts.flatMap(([from, to, step = 1]) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step))
  const allowed = (name, frames, clip, area) => { try { refuseAds(frames.map((frame) => ({ frame, area })), clip.hidden) } catch (e) { throw new Error(`${name}: ${e.message}`) } }
  await Promise.all([
    ...Object.entries(job.clips).map(async ([id, clip]) => {
      const own = Object.entries(job.shots).filter(([, s]) => s.clip === id).map(([name, s]) => [name, s, list(s)]), [w, h] = clip.size, rows = h - clip.top
      for (const [name, s, frames] of own) allowed(name, frames, clip, s.area ?? [0, clip.top, w, rows])
      const files = await clipPictures(resolve(DIR, clip.file), own.flatMap(([, , f]) => f), join(tmp, id), `crop=${w}:${rows}:0:${clip.top},scale=${SCREEN}:-2:flags=lanczos:${TV709},unsharp=5:5:0.5:5:5:0`)
      let i = 0
      for (const [name, s, frames] of own) shots[name] = { fps: s.fps, width: w, top: clip.top, images: files.slice(i, i += frames.length) }
    }),
    ...Object.entries(job.strips).map(async ([name, s]) => {
      const clip = job.clips[s.clip], output = join(tmp, `strip-${name}.png`)
      allowed(name, list(s), clip, s.area)
      strips[name] = { ...s, width: clip.size[0], top: clip.top, height: await strip({ file: resolve(DIR, clip.file), cuts: s.cuts, area: s.area, width: SCREEN, output }), image: pathToFileURL(output).href }
    }),
  ])
  return { ...job, clips: undefined, shots, strips }
}

async function openPage(props, browser) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
  page.on('pageerror', (e) => { throw e })
  await page.goto(pathToFileURL(join(DIR, 'page.html')).href)
  await page.evaluate((p) => window.setup(p), props)
  return page
}

const { chromium } = createRequire(import.meta.url)('playwright')
const browsers = await Promise.all(Array.from({ length: flag === '--stills' ? 1 : WORKERS }, () => chromium.launch()))
const tmp = mkdtempSync(join(tmpdir(), 'social-video-'))
try {
  const job = JSON.parse(readFileSync(jobFile, 'utf8')), outDir = join(DIR, 'out', basename(jobFile, '.json')), props = await prepare(job, tmp)
  mkdirSync(flag === '--stills' ? stillDir : outDir, { recursive: true })
  if (flag === '--stills') {
    const page = await openPage(props, browsers[0])
    await page.evaluate((v) => window.setVariant(v), job.variants[process.env.VARIANT ?? Object.keys(job.variants)[0]])
    for (const t of stillTimes) {
      await page.evaluate((s) => window.renderAt(s), Number(t))
      await page.screenshot({ path: join(stillDir, `${t}.png`) })
    }
  } else {
    const { synth } = await import('./sound.mjs')
    const { finish } = await renderShort({
      browsers, openPage: (browser) => openPage(props, browser), dir: join(tmp, 'frames'), seconds: job.seconds, outro: job.outro, variants: job.variants, sound: synth(job),
      thumbnail: join(outDir, `${job.file}-thumbnail.png`),
      outputs: Object.fromEntries(Object.keys(job.variants).map((v) => [v, join(outDir, `${job.file}-${v}.mp4`)])),
    })
    await finish()
  }
} finally {
  await Promise.all(browsers.map((b) => b.close()))
  rmSync(tmp, { recursive: true, force: true })
}
