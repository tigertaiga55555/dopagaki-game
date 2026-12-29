// Builds a short of 「じゃあお前が回してみろよ。」 from one screen recording of the 5-question mode.
//
//   node products/mawashitemiroyo/build-coach.mjs products/mawashitemiroyo/jobs/<number>.json [--stills <folder> <seconds>...]   (from tools/social-video)
//
// Job file, one entry per language. Frame numbers count the 30 fps frames of the recording, places and areas are its pixels:
//   page, sound the template: quiz.html with quiz-sound.mjs, or coach.html with coach-sound.mjs if omitted
//   clip        the recording, relative to this folder
//   areas       the only parts of the recording that are ever shown: [x, y, width, height]. They leave out the advertising slots
//   ads         where the recording shows advertising: [first frame, last frame, [x, y, width, height]]; the build stops if a shown area touches one
//   cuts        in playing order: scene, first frame ("from"), length ("count"), and "last" when the picture then stands still.
//               "taps"/"at" touch marks (see renderTap in shared/ad.js), "stamp" frame of OUT!/SAFE!, "close" frames between which the
//               picture moves in on home plate, "pop"/"popAt" frame of the answer and when it appears, "ball"/"throw" frames for the sound
//   captions    inside a cut, in frames from its start: "after", "for" (to the end of the cut if omitted); lines as in shared/ad.js
//   query       words typed into the search bar of the closing screen; or "address", a web address shown there instead
//   questions   quiz: what the scoreboard says, the hit, the answer and the fact shown with it; all of it as the recording gives it
//   variants    closing words per platform
// Output (30 fps): out/<number>/mawashitemiroyo-short-<number>-<variant>.mp4 and -thumbnail.png
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { WORKERS, renderShort } from '../../shared/render.mjs'
import { FPS, TV709, clipPictures, refuseAds } from '../../shared/video.mjs'

const DIR = dirname(fileURLToPath(import.meta.url))
const [jobFile, flag, stillDir, ...stillTimes] = process.argv.slice(2)
if (!jobFile) {
  console.error('Usage: node products/mawashitemiroyo/build-coach.mjs products/mawashitemiroyo/jobs/<number>.json')
  process.exit(1)
}
const name = basename(jobFile, '.json')
const outDir = join(DIR, 'out', name)

export function timeline(job) {
  let start = 0
  const captions = []
  const cuts = job.cuts.map(({ captions: texts = [], ...cut }) => {
    const placed = { ...cut, start }
    for (const { after, for: length = cut.count - after, ...text } of texts) captions.push({ ...text, at: (start + after) / FPS, to: (start + after + length) / FPS })
    if (cut.from !== undefined) placed.frames = Array.from({ length: cut.count }, (_, i) => Math.min(cut.from + i, cut.last ?? Infinity))
    start += cut.count
    return placed
  })
  return { ...job, fps: FPS, cuts, captions, seconds: start / FPS }
}

async function prepare(job, tmp) {
  const line = timeline(job)
  // The scene decides which areas are shown, see renderAt in coach.html; the quiz only ever shows the field.
  const areas = job.page === 'quiz.html' ? null : { title: ['title'], rank: ['rank'], play: ['field', 'strip'], plain: ['field'] }
  refuseAds(line.cuts.flatMap((c) => [...(c.frames ?? []).flatMap((frame) => (areas?.[c.scene] ?? ['field']).map((a) => ({ frame, area: job.areas[a] }))), ...(c.pop ? [{ frame: c.pop, area: job.areas.answer }] : [])]), job.ads)
  const wanted = line.cuts.flatMap((c) => [...(c.frames ?? []), ...(c.pop ? [c.pop] : [])])
  // The recording is small, so a light sharpening goes with the enlargement on the page.
  const files = await clipPictures(resolve(DIR, job.clip), wanted, join(tmp, 'clip'), `scale=1256:-2:flags=lanczos:${TV709},unsharp=5:5:0.5:5:5:0`)
  let i = 0
  for (const cut of line.cuts) {
    if (cut.frames) { cut.images = files.slice(i, i + cut.frames.length); i += cut.frames.length }
    if (cut.pop) cut.pop = files[i++]
  }
  return line
}

async function openPage(props, browser) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
  page.on('pageerror', (e) => { throw e })
  await page.goto(pathToFileURL(join(DIR, props.page ?? 'coach.html')).href)
  await page.evaluate((p) => window.setup(p), props)
  return page
}

const { chromium } = createRequire(import.meta.url)('playwright')
const browsers = await Promise.all(Array.from({ length: flag === '--stills' ? 1 : WORKERS }, () => chromium.launch()))
const tmp = mkdtempSync(join(tmpdir(), 'social-video-'))
try {
  mkdirSync(flag === '--stills' ? stillDir : outDir, { recursive: true })
  for (const [locale, job] of Object.entries(JSON.parse(readFileSync(jobFile, 'utf8')))) {
    const props = await prepare(job, tmp)
    if (flag === '--stills') {
      const page = await openPage(props, browsers[0])
      if (process.env.VARIANT) await page.evaluate((lines) => window.setVariant(lines), job.variants[process.env.VARIANT])
      for (const t of stillTimes) {
        await page.evaluate((s) => window.renderAt(s), Number(t))
        await page.screenshot({ path: join(stillDir, `${t}.png`) })
      }
      continue
    }
    const { synth } = await import(pathToFileURL(join(DIR, job.sound ?? 'coach-sound.mjs')).href)
    const { finish } = await renderShort({
      browsers, openPage: (browser) => openPage(props, browser), dir: join(tmp, locale), seconds: props.seconds,
      outro: props.cuts.at(-1).start / FPS, variants: job.variants, sound: synth(props),
      thumbnail: join(outDir, `mawashitemiroyo-short-${name}-thumbnail.png`),
      outputs: Object.fromEntries(Object.keys(job.variants).map((v) => [v, join(outDir, `mawashitemiroyo-short-${name}-${v}.mp4`)])),
    })
    await finish()
  }
} finally {
  await Promise.all(browsers.map((b) => b.close()))
  rmSync(tmp, { recursive: true, force: true })
}
