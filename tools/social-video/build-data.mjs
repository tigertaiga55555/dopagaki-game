// Builds a short from real daily figures: an animated line chart instead of gameplay. Same look and encoder as build.mjs.
//
//   node tools/social-video/build-data.mjs tools/social-video/jobs/<number>.json [--stills <folder> <seconds>...]
//
// Job file, one entry per language:
//   points      the measured figures: { day, date, users, at, count }. "at" is the second at which the figure starts
//               running and "count" how long it runs. Points that are not on consecutive days are joined with a dashed line
//   drop, summary   which days the percentages compare; the percentages themselves are calculated from the points
//   screens     clip and 30 fps frame numbers of the game screens in the opening
//   headline    screenshot and the [x, y, width, height] of each headline row cut out of it
//   scenes      start of each scene in seconds
// Optional, for an advertising version (jobs/05-v2.json):
//   captions    [{ at, to, top, lines: [[[text, font size, colour]]] }] in seconds and pixels
//   game        gameplay cuts in playing order: clip, first 30 fps frame, number of frames, and the clip frames at which the
//               game reacts to a tap ("taps") with the touched place in clip pixels ("at")
//   outro       closing screen; "cards" are the frames of the gameplay scene shown on it
//   variants    closing words per platform; one video each, dopagaki-short-<number>-<variant>.mp4
// Before rendering, the days are checked against the dates; afterwards, every figure on screen against the points.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { DIR, FPS, GAME_WIDTH, TV709, VIDEO, ffmpeg, layoutFilter, probe } from './build.mjs'
import { synth } from './data-sound.mjs'

const WORKERS = 3 // browsers rendering side by side

const [jobFile, flag, stillDir, ...stillTimes] = process.argv.slice(2)
if (!jobFile) {
  console.error('Usage: node tools/social-video/build-data.mjs tools/social-video/jobs/<name>.json')
  process.exit(1)
}
const name = basename(jobFile, '.json')
const outDir = join(DIR, 'out', name)
const { chromium } = createRequire(import.meta.url)('playwright')
const browsers = await Promise.all(Array.from({ length: flag === '--stills' ? 1 : WORKERS }, () => chromium.launch()))
const tmp = mkdtempSync(join(tmpdir(), 'social-video-'))
const dataUrl = (file) => `data:image/png;base64,${readFileSync(file, 'base64')}`

async function prepare(job) {
  for (const { day, date } of job.points) {
    const d = new Date(Date.parse(job.firstDate) + (day - 1) * 864e5)
    if (`${d.getUTCMonth() + 1}月${d.getUTCDate()}日` !== date) throw new Error(`Day ${day} is not ${date}`)
  }
  const { clip, ...frames } = job.screens
  const source = resolve(DIR, clip)
  const screens = {}
  await Promise.all(Object.entries(frames).map(async ([side, frame]) => {
    const path = join(tmp, `${side}.png`)
    await ffmpeg('-ss', String(frame / FPS), '-i', source, '-frames:v', '1', '-vf', `${layoutFilter(source, { margins: 'game', marginSample: 120 })},crop=${GAME_WIDTH}:1920,scale=in_range=tv:in_color_matrix=bt709,format=rgb24`, path)
    screens[side] = dataUrl(path)
  }))
  const RGB = 'scale=in_range=tv:in_color_matrix=bt709,format=rgb24'
  const game = await Promise.all((job.game ?? []).map(async ({ clip: file, from, frames: count, ...rest }, i) => {
    const path = resolve(DIR, file), dir = join(tmp, `game${i}`)
    mkdirSync(dir)
    await ffmpeg('-i', path, '-an', '-vf', `fps=${FPS},trim=start_frame=${from}:end_frame=${from + count},setpts=PTS-STARTPTS,${layoutFilter(path)},crop=${GAME_WIDTH}:1480:(iw-ow)/2:100,${RGB}`, join(dir, '%04d.png'))
    const images = readdirSync(dir).sort().map((f) => pathToFileURL(join(dir, f)).href)
    if (images.length !== count) throw new Error(`${file}: ${images.length} frames instead of ${count}`)
    const [w, h] = probe(path, '-select_streams', 'v:0', '-show_entries', 'stream=width,height').map(Number)
    const scale = GAME_WIDTH / w
    return { ...rest, clip: file, from, frames: count, images, scale, top: 1920 - Math.round((h * scale) / 2) * 2 }
  }))
  const seconds = job.scenes.outro - job.scenes.game
  if (game.length && Math.abs(game.reduce((n, g) => n + g.frames, 0) - seconds * FPS) > 0.01) throw new Error(`The gameplay cuts do not add up to ${seconds} s`)
  return { ...job, fps: FPS, game, gameFrames: game.flatMap((g) => g.images), screens, icon: dataUrl(resolve(DIR, job.icon)), headline: { ...job.headline, image: dataUrl(resolve(DIR, job.headline.image)) } }
}

async function openPage(props, browser = browsers[0]) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
  page.on('pageerror', (e) => { throw e })
  await page.goto(pathToFileURL(join(DIR, 'data.html')).href)
  const percentages = await page.evaluate((p) => window.setup(p), props)
  if (browser === browsers[0]) console.log(percentages.join(' / '))
  return page
}

async function build(locale, job) {
  const props = await prepare(job)
  if (flag === '--stills') {
    const page = await openPage(props)
    for (const t of stillTimes) {
      if (process.env.VARIANT) await page.evaluate((lines) => window.setVariant(lines), job.variants[process.env.VARIANT])
      await page.evaluate((s) => window.renderAt(s), Number(t))
      await page.screenshot({ path: join(stillDir, `${t}.png`) })
    }
    return
  }
  const total = Math.round(job.scenes.end * FPS)
  const dir = join(tmp, locale)
  mkdirSync(dir)
  const shown = []
  const png = (frame) => `${String(frame).padStart(4, '0')}.png`
  // Everything up to the closing screen is the same picture in every variant, so it is rendered once.
  const variants = Object.keys(job.variants ?? {})
  const shared = variants.length ? Math.round(job.scenes.outro * FPS) : total
  const work = Array.from({ length: shared }, (_, frame) => ({ frame, dir }))
  for (const variant of variants) {
    mkdirSync(join(dir, variant))
    for (let f = 0; f < shared; f++) symlinkSync(join(dir, png(f)), join(dir, variant, png(f)))
    for (let frame = shared; frame < total; frame++) work.push({ frame, dir: join(dir, variant), variant })
  }
  let next = 0
  await Promise.all(browsers.map(async (browser) => {
    const page = await openPage(props, browser)
    while (next < work.length) {
      const { frame, dir: folder, variant } = work[next++]
      if (variant) await page.evaluate((lines) => window.setVariant(lines), job.variants[variant])
      shown[frame] = await page.evaluate(async (t) => { await window.renderAt(t); return window.readAt(t) }, frame / FPS)
      await page.screenshot({ path: join(folder, png(frame)) })
    }
    await page.close()
  }))

  // Every frame of a finished count shows exactly the measured figure, and the chart's tip sits on it.
  job.points.forEach((p, i) => {
    const from = Math.ceil((p.at + p.count) * FPS - 1e-6)
    const to = Math.round((job.points[i + 1]?.at ?? job.scenes.summary) * FPS)
    for (let f = from; f < to; f++) {
      const s = shown[f]
      if (s.day !== `${p.day}日目` || s.date !== p.date || s.users !== p.users.toLocaleString('en-US') || s.tip.users !== p.users || s.tip.day !== p.day) {
        throw new Error(`Frame ${f}: ${JSON.stringify(s)} instead of day ${p.day}, ${p.users}`)
      }
    }
    console.log(`${String(p.day).padStart(2)}日目 ${p.date} ${p.users.toLocaleString('en-US')}人: ${((to - from) / FPS).toFixed(2)}s still`)
  })

  const suffix = variants.length ? '' : `-${locale}`
  copyFileSync(join(dir, '0000.png'), join(outDir, `dopagaki-thumbnail-${name}${suffix}.png`))
  const sound = join(tmp, `${locale}.wav`)
  writeFileSync(sound, synth(job))
  await Promise.all((variants.length ? variants : ['']).map((variant) => encode(join(dir, variant), sound, `${name}-${variant || locale}`, total, job)))
}

async function encode(dir, sound, title, total, job) {
  const output = join(outDir, `dopagaki-short-${title}.mp4`)
  await ffmpeg('-framerate', String(FPS), '-i', join(dir, '%04d.png'), '-i', sound, '-vf', `scale=${TV709},format=yuv420p,setsar=1`,
    ...VIDEO, '-crf', '14', '-c:a', 'aac', '-b:a', '192k', '-t', String(job.scenes.end), '-movflags', '+faststart', output)
  const frames = Number(execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', output]))
  if (frames !== total) throw new Error(`${frames} frames instead of ${total}`)
  console.log(output)
}

try {
  mkdirSync(flag === '--stills' ? stillDir : outDir, { recursive: true })
  for (const [locale, job] of Object.entries(JSON.parse(readFileSync(jobFile, 'utf8')))) await build(locale, job)
} finally {
  await Promise.all(browsers.map((b) => b.close()))
  rmSync(tmp, { recursive: true, force: true })
}
