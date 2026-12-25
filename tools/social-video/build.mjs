// Builds vertical (1080x1920) short videos: hook/thumbnail + untouched gameplay + App Store outro.
//
//   node tools/social-video/build.mjs tools/social-video/jobs/<number>.json
//
// Job file, one entry per language:
//   gameplay    clip path, relative to tools/social-video (or absolute); full-screen iPhone recording, status bar optional
//   hook        opening text; "\n" breaks lines, a line wrapped in *...* is the highlighted one
//   hookStyle   optional: "sizes" font size (px) per hook line instead of the automatic fit, "spacing" letter spacing (em),
//               "whiteGlow" stronger glow on the normal lines, "rush" game screens push towards the viewer
//   erase       optional [{ "box": [x, y, width, height], "until": seconds }], clip pixels; painted over with the colour around them
//   margins     optional; "game" makes the side margins follow the game's background colour (for screens that are not purple)
//   taps        optional [{ "at": [x, y], "time": seconds, "release": true, "after": seconds }], clip pixels; a touch mark leading up to the moment the
//               game reacts. It ends there, or fades out just after with "release" (for taps that stay on the same question).
//               "after" keeps it from showing before the given moment (the previous tap of a quick double)
//   highlights  optional [center, left, right] seconds of the game screens shown in the opening (picked automatically if omitted)
// Output (30 fps): out/<number>/dopagaki-short-<number>-<lang>.mp4 and dopagaki-thumbnail-<number>-<lang>.png,
// plus the reusable out/outro-<lang>.mp4
import { execFile, execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const DIR = dirname(fileURLToPath(import.meta.url))
const FPS = 30
const HOOK = { zoomStart: 0.66, duration: 0.9 }
const OUTRO_SECONDS = 2
const GAME_WIDTH = 888
const STATUS_BAR_HEIGHT = 96
// Side-margin colour matching the game background in iPhone recordings (#0d071c).
// ffmpeg's pad filter converts with BT.601 while the video is BT.709, so this is the pre-compensated value.
const BG = '0x0d051b'
// The level is fixed because irregular frame spacing in a recording can make x264 pick one that iPhones refuse to play.
const VIDEO = ['-c:v', 'libx264', '-preset', 'medium', '-profile:v', 'high', '-level:v', '4.2', '-pix_fmt', 'yuv420p',
  '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
const TV709 = 'out_range=tv:out_color_matrix=bt709'

const run = promisify(execFile)
const ffmpeg = (...args) => run('ffmpeg', ['-v', 'error', '-y', ...args])
const capture = (command, ...args) => execFileSync(command, ['-v', 'error', ...args], { maxBuffer: 2 ** 30 })
const probe = (file, ...args) => capture('ffprobe', ...args, '-of', 'default=nw=1:nk=1', file).toString().trim().split('\n')

// Places the clip exactly where it sat on the phone screen: full recordings and clips whose top was already cropped
// off are both bottom-aligned, and the status-bar area is filled by extending the game background just below it.
function layoutFilter(file, { erase = [], margins, marginSample = 40 } = {}, from = 0) {
  const [w, h] = probe(file, '-select_streams', 'v:0', '-show_entries', 'stream=width,height').map(Number)
  const height = Math.round((h * GAME_WIDTH) / w / 2) * 2
  if (height > 1922 || height < 1700) throw new Error(`${file}: ${w}x${h} is not a full-screen iPhone recording`)
  const missing = Math.max(0, 1920 - height)
  const hidden = Math.max(0, STATUS_BAR_HEIGHT - missing)
  const cover = missing + hidden
  const painted = erase.filter(({ until }) => from < until)
    .map(({ box: [x, y, bw, bh], until }) => `delogo=x=${x}:y=${y}:w=${bw}:h=${bh}:enable='lt(t,${until - from})',`).join('')
  // The colour is sampled well inside the screen, so a shaking screen does not make the margins flicker.
  const side = (1080 - GAME_WIDTH) / 2
  const pad = margins === 'game'
    ? `split=3[g][l][r];[l]crop=40:16:${marginSample}:1840,scale=1:1:flags=area,scale=${side}:1920[lm];[r]crop=40:16:${marginSample}:1840,scale=1:1:flags=area,scale=${side}:1920[rm];[lm][g][rm]hstack=3`
    : `pad=1080:1920:(ow-iw)/2:0:${BG}`
  return `${painted}scale=${GAME_WIDTH}:${missing ? height : 1920}:flags=lanczos:${TV709},format=yuv420p,` +
    `split[s1][s2];[s1]crop=iw:16:0:${hidden},scale=iw:1:flags=area,scale=iw:${cover},bilateral=sigmaS=14:sigmaR=0.04:planes=7[cover];[s2]crop=iw:ih-${hidden}:0:${hidden}[rest];` +
    `[cover][rest]vstack,${pad},setsar=1`
}

const TAP = { size: 200, approach: 3, hold: 7, release: 3 }

// A translucent fingertip circle: closes in on the button, rests on it, then (only when released) opens up and fades.
async function renderTap(browser, dir) {
  mkdirSync(dir)
  const page = await browser.newPage({ viewport: { width: TAP.size, height: TAP.size } })
  const { approach, hold, release } = TAP
  for (let i = 0; i < approach + hold + release; i++) {
    const out = i - approach - hold + 1
    const [scale, opacity] = i < approach ? [1.75 - (0.75 * (i + 1)) / (approach + 1), (i + 1) / (approach + 1)]
      : out > 0 ? [1 + 0.12 * out, 1 - out / (release + 1)] : [out > -3 ? 0.92 : 1, 1]
    await page.setContent(`<body style="margin:0;display:grid;place-items:center;height:100vh"><div style="width:120px;height:120px;border-radius:50%;
      box-sizing:border-box;border:6px solid #fff;background:rgba(255,255,255,.3);box-shadow:0 0 18px rgba(255,255,255,.55);transform:scale(${scale});opacity:${opacity}"></div>`)
    await page.screenshot({ path: join(dir, `${String(i).padStart(4, '0')}.png`), omitBackground: true })
  }
  await page.close()
  return ['-framerate', String(FPS), '-i', join(dir, '%04d.png')]
}

// Filter graph that draws the touch marks from input `input` over [game], giving [b].
function tapFilter(file, taps, input) {
  if (!taps.length) return '[game]null[b]'
  const [w, h] = probe(file, '-select_streams', 'v:0', '-show_entries', 'stream=width,height').map(Number)
  const scale = GAME_WIDTH / w
  const top = 1920 - Math.round((h * scale) / 2) * 2
  const even = (value) => Math.round((value - TAP.size / 2) / 2) * 2
  const lead = TAP.approach + TAP.hold
  const marks = taps.map(({ time, release, after = 0 }, i) => {
    const reacts = Math.round(time * FPS)
    const skipped = Math.max(0, Math.round(after * FPS) - (reacts - lead)) // shortens the rest, not the approach
    const frames = `select='lt(n,${TAP.approach})+gte(n,${TAP.approach + skipped})',setpts=N/${FPS}/TB`
    return `[t${i}]trim=end_frame=${lead + (release ? TAP.release : 0)},${frames},setpts=PTS+${reacts - lead + skipped}/${FPS}/TB[m${i}]`
  })
  const overlays = taps.map(({ at: [x, y] }, i) =>
    `[${i ? `o${i}` : 'game'}][m${i}]overlay=${even(x * scale + (1080 - GAME_WIDTH) / 2)}:${even(y * scale + top)}:eof_action=pass[${i < taps.length - 1 ? `o${i + 1}` : 'b'}]`)
  return [`[${input}:v]scale=${TV709},format=yuva420p,split=${taps.length}${taps.map((_, i) => `[t${i}]`).join('')}`, ...marks, ...overlays].join(';')
}

// Whole clip at the output frame rate; the last frame is held for a fraction of a frame rather than cut.
const gameFrames = (file) => Math.ceil(Number(probe(file, '-select_streams', 'v:0', '-show_entries', 'stream=duration')[0]) * FPS - 0.01)

// Colourful, steady moments, spread over the clip; full-screen flashes (e.g. MISS) are skipped.
function pickHighlights(file) {
  const W = 60, H = 128, RATE = 4
  const raw = capture('ffmpeg', '-i', file, '-vf', `fps=${RATE},scale=${W}:${H}:flags=area,format=rgb24`, '-f', 'rawvideo', '-')
  const size = W * H * 3
  const frames = Array.from({ length: Math.floor(raw.length / size) }, (_, i) => raw.subarray(i * size, (i + 1) * size))
  const brightness = (f, from, to) => { let s = 0; for (let p = from; p < to; p++) s += f[p]; return s / (to - from) }
  const edge = frames.map((f) => brightness(f, W * 3 * 116, size))
  const calm = [...edge].sort((a, b) => a - b)[Math.floor(edge.length / 2)]
  const scored = frames.map((f, i) => {
    const next = frames[i + 1] ?? frames[i - 1]
    let colour = 0, motion = 0
    for (let p = W * 3 * 40; p < W * 3 * 100; p += 3) {
      colour += Math.max(f[p], f[p + 1], f[p + 2]) - Math.min(f[p], f[p + 1], f[p + 2])
      motion += Math.abs(f[p] - next[p]) + Math.abs(f[p + 1] - next[p + 1]) + Math.abs(f[p + 2] - next[p + 2])
    }
    return { t: i / RATE, score: edge[i] > calm + 6 ? -Infinity : colour - 1.5 * motion }
  }).sort((a, b) => b.score - a.score)
  const picked = []
  for (const { t } of scored) if (picked.length < 3 && picked.every((p) => Math.abs(p - t) > 1.8)) picked.push(t)
  return picked
}

async function renderPage(browser, html, props, seconds, dir, transparent = false) {
  mkdirSync(dir)
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
  await page.goto(pathToFileURL(join(DIR, html)).href)
  await page.evaluate((p) => window.setup(p), props)
  const frames = Math.round(FPS * seconds)
  for (let i = 0; i < frames; i++) {
    await page.evaluate((t) => window.renderAt(t), i / FPS)
    await page.screenshot({ path: join(dir, `${String(i).padStart(4, '0')}.png`), omitBackground: transparent })
  }
  await page.close()
  return ['-framerate', String(FPS), '-i', join(dir, '%04d.png')]
}

async function buildLocale(browser, locale, { gameplay, hook, highlights, hookStyle, taps = [], ...edits }, name, outDir, tmp) {
  const copy = JSON.parse(readFileSync(join(DIR, 'locales.json'), 'utf8'))[locale]
  if (!copy) throw new Error(`locales.json has no "${locale}" entry`)
  const source = resolve(DIR, gameplay)
  const layout = layoutFilter(source, edits)
  const output = join(outDir, `dopagaki-short-${name}-${locale}.mp4`)
  const outroFile = join(DIR, 'out', `outro-${locale}.mp4`)

  const still = async (name, seconds) => {
    const path = join(tmp, `${name}.png`)
    await ffmpeg('-ss', String(seconds), '-i', source, '-frames:v', '1', '-vf',
      `${layoutFilter(source, edits, seconds)},crop=${GAME_WIDTH}:1920,scale=in_range=tv:in_color_matrix=bt709,format=rgb24`, path)
    return `data:image/png;base64,${readFileSync(path, 'base64')}` // readable by the page's canvas, unlike a file: URL
  }
  const times = highlights ?? pickHighlights(source)
  console.log(`${locale}: highlights at ${times.join(', ')}s`)
  const [first, ...cards] = await Promise.all([0, ...times].map((t, i) => still(`still${i}`, t)))

  const [hookFrames, outroFrames, tapFrames] = await Promise.all([
    renderPage(browser, 'hook.html', { hook, hookStyle, margins: edits.margins, first, highlights: cards, ...HOOK }, HOOK.duration, join(tmp, 'hook')),
    renderPage(browser, 'outro.html', copy, OUTRO_SECONDS, join(tmp, 'outro')),
    taps.length ? renderTap(browser, join(tmp, 'tap')) : [],
  ])
  writeFileSync(join(outDir, `dopagaki-thumbnail-${name}-${locale}.png`), readFileSync(join(tmp, 'hook', '0000.png')))

  const page = `scale=${TV709},format=yuv420p,setsar=1`
  const video = join(tmp, 'video.mp4')
  await Promise.all([
    ffmpeg(...outroFrames, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-vf', page, ...VIDEO, '-crf', '12',
      '-c:a', 'aac', '-t', String(OUTRO_SECONDS), '-movflags', '+faststart', outroFile),
    ffmpeg(...hookFrames, '-i', source, ...outroFrames, ...tapFrames, '-filter_complex',
      `[0:v]${page}[a];[1:v]${layout},tpad=stop=4:stop_mode=clone,fps=${FPS},trim=end_frame=${gameFrames(source)}[game];${tapFilter(source, taps, 3)};[2:v]${page}[c];[a][b][c]concat=n=3:v=1[v]`,
      '-map', '[v]', '-fps_mode', 'cfr', '-r', String(FPS), ...VIDEO, '-crf', '14', video),
  ])
  await muxAudio(source, video, output, tmp)
  verify(source, output)
  console.log(`${locale}: ${output}`)
}

function firstAdtsFrames(buffer, count) {
  let end = 0
  for (let i = 0; i < count; i++) end += ((buffer[end + 3] & 3) << 11) | (buffer[end + 4] << 3) | (buffer[end + 5] >> 5)
  return buffer.subarray(0, end)
}

// The gameplay audio is stream-copied between silent AAC frames. The number of leading silent frames and the overall
// offset are chosen so that the game audio starts sample-exactly when the gameplay video does.
async function muxAudio(source, video, output, tmp) {
  const [codec, rate, channels] = probe(source, '-select_streams', 'a:0', '-show_entries', 'stream=codec_name,sample_rate,channels')
  if (codec !== 'aac') throw new Error(`Expected AAC audio in the gameplay clip, got ${codec}`)
  const sampleRate = Number(rate)
  const firstPts = Number(probe(source, '-select_streams', 'a:0', '-read_intervals', '%+#1', '-show_entries', 'packet=pts_time')[0])
  const gameStart = Math.round((HOOK.duration + firstPts) * sampleRate)
  const lead = Math.ceil(gameStart / 1024)

  const game = join(tmp, 'game.aac')
  const audio = join(tmp, 'audio.aac')
  const silence = async (name, frames) => {
    const path = join(tmp, name)
    await ffmpeg('-f', 'lavfi', '-i', `anullsrc=r=${rate}:cl=${channels === '1' ? 'mono' : 'stereo'}`, '-t', '10', '-c:a', 'aac', path)
    return firstAdtsFrames(readFileSync(path), frames)
  }
  await ffmpeg('-i', source, '-map', '0:a:0', '-c', 'copy', game)
  const tail = Math.ceil(((OUTRO_SECONDS + 0.5) * sampleRate) / 1024)
  writeFileSync(audio, Buffer.concat([await silence('lead.aac', lead), readFileSync(game), await silence('tail.aac', tail)]))
  const [duration] = probe(video, '-select_streams', 'v:0', '-show_entries', 'stream=duration')
  await ffmpeg('-i', video, '-itsoffset', String((gameStart - lead * 1024) / sampleRate), '-i', audio,
    '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', duration, '-movflags', '+faststart', output)
}

// Fails the build if the frame rate is not constant, or the gameplay's length or sound differ from the source clip.
function verify(source, output) {
  const times = (file) => probe(file, '-select_streams', 'v:0', '-show_entries', 'packet=pts_time').map(Number).sort((a, b) => a - b)
  const frames = times(output)
  if (frames.some((t, i) => Math.abs(t - i / FPS) > 0.0005)) throw new Error('Frame rate is not constant')
  const expected = Math.round(FPS * (HOOK.duration + OUTRO_SECONDS)) + gameFrames(source)
  if (frames.length !== expected) throw new Error(`Gameplay length changed: ${frames.length} frames instead of ${expected}`)
  const pcm = (file) => capture('ffmpeg', '-i', file, '-map', '0:a:0', '-f', 's16le', '-')
  const game = pcm(source)
  const rate = Number(probe(source, '-select_streams', 'a:0', '-show_entries', 'stream=sample_rate')[0])
  const channels = Number(probe(source, '-select_streams', 'a:0', '-show_entries', 'stream=channels')[0])
  const start = Math.round(HOOK.duration * rate) * channels * 2
  // The clip's last AAC frame overlaps with the silence that follows, so its tail is not compared.
  const length = game.length - 2048 * channels * 2
  if (!pcm(output).subarray(start, start + length).equals(game.subarray(0, length))) throw new Error('Gameplay audio changed')
}

export { DIR, FPS, GAME_WIDTH, TV709, VIDEO, ffmpeg, layoutFilter, probe, renderPage }

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const jobFile = process.argv[2]
  if (!jobFile) {
    console.error('Usage: node tools/social-video/build.mjs tools/social-video/jobs/<name>.json')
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
    await Promise.all(Object.entries(job).map(([locale, entry]) => {
      const dir = join(tmp, locale)
      mkdirSync(dir)
      return buildLocale(browser, locale, entry, jobName, outDir, dir)
    }))
  } finally {
    await browser.close()
    rmSync(tmp, { recursive: true, force: true })
  }
}
