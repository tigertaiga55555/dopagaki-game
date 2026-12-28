// Builds a short about the 1 vs 1 mode from two screen recordings: a match and a matchmaking that finds nobody.
//
//   node tools/social-video/products/dopagaki/build-battle.mjs tools/social-video/products/dopagaki/jobs/<number>.json [--stills <folder> <seconds>...]
//
// Job file, one entry per language. All frame numbers count the 30 fps frames of a recording, all places are recording pixels:
//   scenes        start of each scene in seconds; captions as in build-data.mjs
//   clips         the two recordings; stills, avatars: frames (and circle centres) cut out of the match recording
//   intro, battle, call   cuts in playing order: first frame, number of frames, reactions to touches ("taps") and touched places
//                 ("at", see renderTap in ad.js); "stage" and "combo" set the game's own music during the cut
//   misses        frames at which the game shows MISS
//   scores        the two percentages as read from the recording: [frame, value] at every change
//   waitClip      first frame shown, frame of the tap that starts the search, frame of the "nobody found" screen; the time between is
//                 shown in "fast" frames, with a clock of the real time
//   gameSounds    sounds the game plays at a frame, as called in src/engine/useRushGame.ts
//   variants      closing words per platform; one video each
// Output: out/<number>/dopagaki-short-<number>-<variant>.mp4 and dopagaki-short-<number>-thumbnail.png
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { WORKERS, renderShort } from '../../shared/render.mjs'
import { FPS, TV709, clipPictures, probe } from '../../shared/video.mjs'
import { DIR } from './build.mjs'
import { battleEvents, synth } from './battle-sound.mjs'
import { renderGameSound } from './game-sound.mjs'

const WIDTH = 800 // clip pictures, see FRAME in battle.html

const [jobFile, flag, stillDir, ...stillTimes] = process.argv.slice(2)
if (!jobFile) {
  console.error('Usage: node tools/social-video/products/dopagaki/build-battle.mjs tools/social-video/products/dopagaki/jobs/<name>.json')
  process.exit(1)
}
const name = basename(jobFile, '.json')
const outDir = join(DIR, 'out', name)
const { chromium } = createRequire(import.meta.url)('playwright')
const browsers = await Promise.all(Array.from({ length: flag === '--stills' ? 1 : WORKERS }, () => chromium.launch()))
const tmp = mkdtempSync(join(tmpdir(), 'social-video-'))
const span = (from, count) => Array.from({ length: count }, (_, i) => from + i)

async function prepare(job) {
  const clips = Object.fromEntries(Object.entries(job.clips).map(([key, file]) => {
    const path = resolve(DIR, file)
    return [key, { path, scale: WIDTH / Number(probe(path, '-select_streams', 'v:0', '-show_entries', 'stream=width')[0]) }]
  }))
  let batch = 0
  const pictures = (clip, frames, filter = `scale=${WIDTH}:-2:flags=lanczos:${TV709}`) => clipPictures(clips[clip].path, frames, join(tmp, `clip${batch++}`), filter)
  const scaled = (clip, at) => {
    const k = clips[clip].scale
    return at && (typeof at[0] === 'number' ? at.map((v) => v * k) : at.map((p) => (p.path ? { ...p, path: p.path.map((q) => q.map((v) => v * k)) } : p.map((v) => v * k))))
  }
  const cuts = (list) => Promise.all(list.map(async ({ from, count, at, ...rest }) => {
    const frames = span(from, count)
    return { ...rest, frames, images: await pictures('battle', frames), at: scaled('battle', at) }
  }))
  const { from, tap, found, fast, after, at } = job.waitClip
  const waiting = [...span(from, tap - from), ...Array.from({ length: fast }, (_, i) => Math.round(tap + (i * (found - tap)) / fast)), ...span(found, after)]
  const { frame, size, ...people } = job.avatars
  const [intro, battle, call, waitImages, stills, faces] = await Promise.all([
    cuts(job.intro), cuts(job.battle), cuts(job.call), pictures('wait', waiting), pictures('battle', Object.values(job.stills)),
    Promise.all(Object.values(people).map(([x, y]) => pictures('battle', [frame], `crop=${size}:${size}:${x - size / 2}:${y - size / 2},scale=400:-2:flags=lanczos:${TV709}`))),
  ])
  const icon = `data:image/png;base64,${readFileSync(resolve(DIR, job.icon), 'base64')}`
  const wait = [{ frames: waiting, images: waitImages, taps: [tap], at: scaled('wait', [at]) }]
  const { scenes } = job
  for (const [key, list, seconds] of [['intro', intro, scenes.battle - scenes.intro], ['battle', battle, scenes.problem - scenes.battle], ['call', call, scenes.outro - scenes.call], ['wait', wait, scenes.shortage - scenes.wait]]) {
    const frames = list.reduce((n, c) => n + c.frames.length, 0)
    if (Math.abs(frames - seconds * FPS) > 0.01) throw new Error(`${key}: ${frames} frames instead of ${seconds * FPS}`)
  }
  const named = (keys, list) => Object.fromEntries(keys.map((key, i) => [key, list[i]]))
  return { ...job, fps: FPS, icon, intro, battle, call, wait, waitFrom: tap, waitTo: found, stills: named(Object.keys(job.stills), stills), avatars: named(Object.keys(people), faces.map(([f]) => f)) }
}

async function openPage(props, browser = browsers[0]) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
  page.on('pageerror', (e) => { throw e })
  await page.goto(pathToFileURL(join(DIR, 'battle.html')).href)
  await page.evaluate((p) => window.setup(p), props)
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
  const { effects, music } = battleEvents(props)
  const [game, bgm] = await Promise.all([effects, music].map((events, i) => renderGameSound(browsers[i], job.scenes.end, events)))
  const { finish } = await renderShort({
    browsers, openPage: (browser) => openPage(props, browser), dir: join(tmp, locale), seconds: job.scenes.end, outro: job.scenes.outro, variants: job.variants,
    thumbnail: join(outDir, `dopagaki-short-${name}-thumbnail.png`), sound: synth(props, { game, bgm }),
    outputs: Object.fromEntries(Object.keys(job.variants).map((v) => [v, join(outDir, `dopagaki-short-${name}-${v}.mp4`)])),
  })
  await finish()
}

try {
  mkdirSync(flag === '--stills' ? stillDir : outDir, { recursive: true })
  for (const [locale, job] of Object.entries(JSON.parse(readFileSync(jobFile, 'utf8')))) await build(locale, job)
} finally {
  await Promise.all(browsers.map((b) => b.close()))
  rmSync(tmp, { recursive: true, force: true })
}
