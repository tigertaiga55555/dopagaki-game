// Builds a short of 「だれかとデュエット」 from a screen recording.
//
//   node products/darekato-duet/build.mjs products/darekato-duet/jobs/<number>.json [--stills <folder> <seconds>...]   (from tools/social-video)
//
// Job file. Frame numbers count the 30 fps frames of the recording, areas are its pixels [x, y, width, height]:
//   scenes      in playing order; "id" is a function of SCENES in duet.html, "at" its first second, "lines" [text, largest size, colour, second it appears]
//   shots       moving pieces of the recording: first frame, number of frames, playing speed in frames per second, areas that are shown
//   stills      single pictures: a frame of the recording, or a file ("duet" is made by stitch.py)
//   hidden      what must never be seen: [first frame, last frame, area, reason]; the build stops if a shown area touches one
//   variants    closing words per platform, the only difference between the files; "outro" is the second from which the pictures differ
// The sound of the recording is never used: it holds the voices of real people.
// Output (30 fps): out/<number>/darekato-duet-short-<number>-<variant>.mp4 and -thumbnail.png
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { WORKERS, renderShort } from '../../shared/render.mjs'
import { TV709, clipPictures, ffmpeg, refuseAds } from '../../shared/video.mjs'
import { synth } from './sound.mjs'

const DIR = dirname(fileURLToPath(import.meta.url))
const [jobFile, flag, stillDir, ...stillTimes] = process.argv.slice(2)
if (!jobFile) {
  console.error('Usage: node products/darekato-duet/build.mjs products/darekato-duet/jobs/<number>.json')
  process.exit(1)
}
const name = basename(jobFile, '.json'), outDir = join(DIR, 'out', name)
// Areas of the still frames, as cut out in duet.html.
const STILL_AREAS = { home: [[0, 131, 444, 298], [0, 846, 444, 90]], finish: [[0, 245, 72, 231], [0, 479, 444, 48], [8, 578, 428, 68]] }

async function prepare(job, tmp) {
  const range = ({ from, count }) => Array.from({ length: count }, (_, i) => from + i)
  const stills = Object.entries(job.stills), frames = stills.filter(([, s]) => s.frame !== undefined)
  refuseAds([
    ...Object.values(job.shots).flatMap((s) => range(s).flatMap((frame) => [...s.areas, ...(s.panel ? [s.panel] : [])].map((area) => ({ frame, area })))),
    ...frames.flatMap(([id, { frame }]) => STILL_AREAS[id].map((area) => ({ frame, area }))),
  ], job.hidden)
  // The recording is small, so a light sharpening goes with the enlargement.
  const larger = `scale=1110:-2:flags=lanczos:${TV709},unsharp=5:5:0.6:5:5:0`
  const wanted = [...Object.values(job.shots).flatMap(range), ...frames.map(([, s]) => s.frame)]
  const files = await clipPictures(resolve(DIR, job.clip), wanted, join(tmp, 'clip'), larger)
  let i = 0
  const shots = Object.fromEntries(Object.entries(job.shots).map(([id, s]) => [id, { ...s, images: files.slice(i, i += s.count) }]))
  const pictures = Object.fromEntries(frames.map(([id]) => [id, files[i++]]))
  for (const [id, { file }] of stills) if (file) pictures[id] = pathToFileURL(resolve(DIR, file)).href
  const duet = join(tmp, 'duet.png')
  await ffmpeg('-i', resolve(DIR, job.stills.duet.file), '-vf', 'scale=iw*2.5:-2:flags=lanczos,unsharp=5:5:0.6:5:5:0', duet)
  return { ...job, shots, stills: { ...pictures, duet: pathToFileURL(duet).href } }
}

async function openPage(props, browser) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
  page.on('pageerror', (e) => { throw e })
  await page.goto(pathToFileURL(join(DIR, 'duet.html')).href)
  await page.evaluate((p) => window.setup(p), props)
  return page
}

const { chromium } = createRequire(import.meta.url)('playwright')
const browsers = await Promise.all(Array.from({ length: flag === '--stills' ? 1 : WORKERS }, () => chromium.launch()))
const tmp = mkdtempSync(join(tmpdir(), 'social-video-'))
try {
  mkdirSync(flag === '--stills' ? stillDir : outDir, { recursive: true })
  const job = JSON.parse(readFileSync(jobFile, 'utf8')), props = await prepare(job, tmp)
  if (flag === '--stills') {
    const page = await openPage(props, browsers[0])
    if (process.env.VARIANT) await page.evaluate((lines) => window.setVariant(lines), job.variants[process.env.VARIANT])
    for (const t of stillTimes) {
      await page.evaluate((s) => window.renderAt(s), Number(t))
      await page.screenshot({ path: join(stillDir, `${t}.png`) })
    }
  } else {
    const { finish } = await renderShort({
      browsers, openPage: (browser) => openPage(props, browser), dir: join(tmp, 'frames'), seconds: job.seconds, outro: job.outro, variants: job.variants, sound: synth(job),
      thumbnail: join(outDir, `darekato-duet-short-${name}-thumbnail.png`),
      outputs: Object.fromEntries(Object.keys(job.variants).map((v) => [v, join(outDir, `darekato-duet-short-${name}-${v}.mp4`)])),
    })
    await finish()
  }
} finally {
  await Promise.all(browsers.map((b) => b.close()))
  rmSync(tmp, { recursive: true, force: true })
}
