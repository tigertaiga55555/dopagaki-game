// Builds a "challenge from the developer" short: hook, highlights cut from a full play, the record, the challenge letter
// being issued, and an end card that sends viewers to a hashtag search on X. Uses the same look and encoder as build.mjs.
//
//   node tools/social-video/products/dopagaki/build-challenge.mjs tools/social-video/products/dopagaki/jobs/<number>.json
//
// Job file, one entry per language. All positions in the recording are frame numbers at 30 fps, all points are clip pixels:
//   gameplay, hook, hookStyle   as in build.mjs; highlights are the [center, left, right] frames shown in the opening
//   caption     { text, frames }: opening caption over the first frames ("*...*" is highlighted)
//   cuts        [first, end) frames of the highlights, in playing order; picture and sound are cut together at normal speed
//   taps        { at, up, down, release }: fingertip mark on a real tap; "up" is the frame on which the game reacts, "release"
//               fades the mark out afterwards (for taps that stay on the same question)
//   shadeFrom   frame from which the area above the recording fades to black (FINAL DOPA TRIAL has decorations cut by the top edge)
//   result, challenge   { lines: [text, size, gap], frames, seconds, offset, slam, rays, tap, masks }: headline above the framed
//               recording. "offset" is the clip row at the top of the frame; "masks" cover private text such as URLs
//   outro       texts of the end card, its length and the typing speed
//   sounds      [from, to, gain dB] seconds of short game sounds reused for the record, the typing and its completion
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { FPS, TV709, VIDEO, ffmpeg, probe } from '../../shared/video.mjs'
import { DIR, GAME_WIDTH, layoutFilter, renderPage } from './build.mjs'

const RATE = 44100
const HOOK = { zoomStart: 0.76, duration: 1 }
const TAP_LEAD = 7 // frames a quick tap is shown resting on the button

const sum = (list) => list.reduce((a, b) => a + b, 0)

async function buildLocale(browser, locale, job, name, outDir, tmp) {
  const source = resolve(DIR, job.gameplay)
  const [sourceWidth, sourceHeight] = probe(source, '-select_streams', 'v:0', '-show_entries', 'stream=width,height').map(Number)
  const range = probe(source, '-select_streams', 'v:0', '-show_entries', 'stream=color_range')[0] === 'pc' ? 'pc' : 'tv'
  const layout = layoutFilter(source, { margins: 'game', marginSample: 120 })
  const at30 = join(tmp, 'at30.mkv') // constant frame rate, so frame numbers are exact
  await ffmpeg('-i', source, '-an', '-vf', `fps=${FPS}`, '-c:v', 'ffv1', at30)

  const still = async (frame) => {
    const path = join(tmp, `still${frame}.png`)
    await ffmpeg('-i', at30, '-vf', `select='eq(n,${frame})',${layout},crop=${GAME_WIDTH}:1920,scale=in_range=tv:in_color_matrix=bt709,format=rgb24`, '-frames:v', '1', path)
    return `data:image/png;base64,${readFileSync(path, 'base64')}`
  }
  const frameFiles = async ([from, to]) => {
    const dir = join(tmp, `frames${from}`)
    mkdirSync(dir)
    await ffmpeg('-i', at30, '-vf', `select='between(n,${from},${to - 1})',scale=in_range=${range}:in_color_matrix=bt709,format=rgb24`, '-fps_mode', 'passthrough', join(dir, '%04d.png'))
    return readdirSync(dir).sort().map((f) => pathToFileURL(join(dir, f)).href)
  }

  const { cuts } = job
  const length = sum(cuts.map(([a, b]) => b - a))
  const inGame = (frame) => { // output frame, counted from the start of the gameplay
    let offset = 0
    for (const [a, b] of cuts) {
      if (frame >= a && frame < b) return offset + frame - a
      offset += b - a
    }
    throw new Error(`Frame ${frame} was cut out`)
  }
  const scale = GAME_WIDTH / sourceWidth
  const top = 1920 - Math.round((sourceHeight * scale) / 2) * 2
  const taps = job.taps.map(({ at: [x, y], up, down = up - TAP_LEAD, release }) => ({
    x: x * scale + (1080 - GAME_WIDTH) / 2, y: y * scale + top, up: inGame(up), down: inGame(up) - (up - down), release,
  }))
  taps.forEach((tap, i) => {
    tap.start = i ? taps[i - 1].up : 0
    tap.down = Math.max(tap.down, tap.start + 1)
  })
  const typeTimes = Array.from(job.outro.hashtag, (_, i) => job.outro.typing.start + i * job.outro.typing.step)

  const [first, ...cards] = await Promise.all([cuts[0][0], ...job.highlights].map(still))
  const [resultFrames, challengeFrames] = await Promise.all([job.result, job.challenge].map((s) => frameFiles(s.frames)))
  const relative = ({ frames: [from] }, frame) => frame - from
  const scene = (s, frames) => ({
    ...s, frames, sourceWidth, fps: FPS,
    tap: s.tap && { ...s.tap, frame: relative(s, s.tap.frame) },
    masks: s.masks?.map((m) => ({ ...m, from: relative(s, m.from) })),
  })
  const [hook, overlay, result, challenge, outro] = await Promise.all([
    renderPage(browser, 'hook.html', { hook: job.hook, hookStyle: job.hookStyle, margins: 'game', first, highlights: cards, ...HOOK }, HOOK.duration, join(tmp, 'hook')),
    renderPage(browser, 'overlay.html', { caption: job.caption.text, captionFrames: job.caption.frames, taps, shadeFrom: inGame(job.shadeFrom), shadeHeight: top + 60, fps: FPS }, length / FPS, join(tmp, 'overlay'), true),
    renderPage(browser, 'feature.html', scene(job.result, resultFrames), job.result.seconds, join(tmp, 'result')),
    renderPage(browser, 'feature.html', scene(job.challenge, challengeFrames), job.challenge.seconds, join(tmp, 'challenge')),
    renderPage(browser, 'outro-x.html', { ...job.outro, typeTimes }, job.outro.seconds, join(tmp, 'outro')),
  ])
  writeFileSync(join(outDir, `dopagaki-thumbnail-${name}-${locale}.png`), readFileSync(join(tmp, 'hook', '0000.png')))

  // Sound: every cut keeps its own game audio at the same position as its picture.
  const starts = { game: HOOK.duration }
  starts.result = starts.game + length / FPS
  starts.challenge = starts.result + job.result.seconds
  starts.outro = starts.challenge + job.challenge.seconds
  const total = starts.outro + job.outro.seconds
  const clips = []
  const clip = (at, from, to, gain = 0) => clips.push({ at, from, to, gain })
  // The countdown's last beep and the START sound lead straight into the first frame of play.
  clip(0, cuts[0][0] / FPS - HOOK.duration, cuts[0][1] / FPS)
  let position = starts.game + (cuts[0][1] - cuts[0][0]) / FPS
  for (const [a, b] of cuts.slice(1)) {
    clip(position, a / FPS, b / FPS)
    position += (b - a) / FPS
  }
  for (const s of ['result', 'challenge']) clip(starts[s], job[s].frames[0] / FPS, job[s].frames[1] / FPS)
  const { key, typed, slam } = job.sounds
  clip(starts.result + 0.2, ...slam)
  typeTimes.forEach((t) => clip(starts.outro + t, ...key))
  clip(starts.outro + typeTimes.at(-1) + 0.03, ...typed)
  const samples = (seconds) => Math.round(seconds * RATE)
  const audio = clips.map(({ at, from, to, gain }, i) => `[s${i}]atrim=start_sample=${samples(from)}:end_sample=${samples(to)},asetpts=PTS-STARTPTS,` +
    `afade=t=in:d=0.004,afade=t=out:st=${(to - from - 0.012).toFixed(4)}:d=0.012,volume=${gain}dB,adelay=${samples(at)}S:all=1[a${i}]`)

  const page = `scale=${TV709},format=yuv420p,setsar=1`
  const picked = cuts.map(([a, b]) => `between(n,${a},${b - 1})`).join('+')
  const output = join(outDir, `dopagaki-short-${name}-${locale}.mp4`)
  await ffmpeg(...hook, '-i', at30, ...overlay, ...result, ...challenge, ...outro, '-i', source, '-filter_complex', [
    `[0:v]${page}[h];[1:v]select='${picked}',settb=1/${FPS},setpts=N,${layout}[g];[2:v]scale=${TV709},format=yuva420p[o];[g][o]overlay=0:0,format=yuv420p,setsar=1[b]`,
    `[3:v]${page}[r];[4:v]${page}[c];[5:v]${page}[e];[h][b][r][c][e]concat=n=5:v=1[v]`,
    // The recording's sound track starts a moment after the picture; pad it so both use the same clock.
    `[6:a]aresample=${RATE}:async=1:first_pts=0,aformat=channel_layouts=stereo,asplit=${clips.length}${clips.map((_, i) => `[s${i}]`).join('')}`,
    ...audio,
    `${clips.map((_, i) => `[a${i}]`).join('')}amix=inputs=${clips.length}:normalize=0:duration=longest,volume=2dB,alimiter=limit=0.89:level=0,apad,atrim=end_sample=${samples(total)}[a]`,
  ].join(';'), '-map', '[v]', '-map', '[a]', '-fps_mode', 'cfr', '-r', String(FPS), ...VIDEO, '-crf', '14', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', output)

  const frames = Number(execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', output]))
  if (frames !== Math.round(total * FPS)) throw new Error(`${frames} frames instead of ${Math.round(total * FPS)}`)
  console.log(`${locale}: ${output}`, { ...starts, total })
}

const jobFile = process.argv[2]
if (!jobFile) {
  console.error('Usage: node tools/social-video/products/dopagaki/build-challenge.mjs tools/social-video/products/dopagaki/jobs/<name>.json')
  process.exit(1)
}
const job = JSON.parse(readFileSync(jobFile, 'utf8'))
const jobName = basename(jobFile, '.json')
const outDir = join(DIR, 'out', jobName)
mkdirSync(outDir, { recursive: true })
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch()
const tmp = mkdtempSync(join(tmpdir(), 'social-video-'))
try {
  for (const [locale, entry] of Object.entries(job)) {
    const dir = join(tmp, locale)
    mkdirSync(dir)
    await buildLocale(browser, locale, entry, jobName, outDir, dir)
  }
} finally {
  await browser.close()
  rmSync(tmp, { recursive: true, force: true })
}
