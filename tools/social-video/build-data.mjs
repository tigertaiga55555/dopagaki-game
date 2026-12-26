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
// Before rendering, the days are checked against the dates; afterwards, every figure on screen against the points.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { DIR, FPS, GAME_WIDTH, TV709, VIDEO, ffmpeg, layoutFilter } from './build.mjs'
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
  return { ...job, screens, icon: dataUrl(resolve(DIR, job.icon)), headline: { ...job.headline, image: dataUrl(resolve(DIR, job.headline.image)) } }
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
      await page.evaluate((s) => window.renderAt(s), Number(t))
      await page.screenshot({ path: join(stillDir, `${t}.png`) })
    }
    return
  }
  const total = Math.round(job.scenes.end * FPS)
  const dir = join(tmp, locale)
  mkdirSync(dir)
  const shown = []
  let next = 0
  await Promise.all(browsers.map(async (browser) => {
    const page = await openPage(props, browser)
    while (next < total) {
      const frame = next++
      shown[frame] = await page.evaluate((t) => { window.renderAt(t); return window.readAt(t) }, frame / FPS)
      await page.screenshot({ path: join(dir, `${String(frame).padStart(4, '0')}.png`) })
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

  copyFileSync(join(dir, '0000.png'), join(outDir, `dopagaki-thumbnail-${name}-${locale}.png`))
  const sound = join(tmp, `${locale}.wav`)
  writeFileSync(sound, synth(job))
  const output = join(outDir, `dopagaki-short-${name}-${locale}.mp4`)
  await ffmpeg('-framerate', String(FPS), '-i', join(dir, '%04d.png'), '-i', sound, '-vf', `scale=${TV709},format=yuv420p,setsar=1`,
    ...VIDEO, '-crf', '14', '-c:a', 'aac', '-b:a', '192k', '-t', String(job.scenes.end), '-movflags', '+faststart', output)
  const frames = Number(execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', output]))
  if (frames !== total) throw new Error(`${frames} frames instead of ${total}`)
  console.log(`${locale}: ${output}`)
}

try {
  mkdirSync(flag === '--stills' ? stillDir : outDir, { recursive: true })
  for (const [locale, job] of Object.entries(JSON.parse(readFileSync(jobFile, 'utf8')))) await build(locale, job)
} finally {
  await Promise.all(browsers.map((b) => b.close()))
  rmSync(tmp, { recursive: true, force: true })
}
