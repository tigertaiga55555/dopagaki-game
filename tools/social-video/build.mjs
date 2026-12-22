// Usage:
//   node tools/social-video/build.mjs outro <locale>
//   node tools/social-video/build.mjs join  <locale> <gameplay.mp4> <output.mp4> [hideTopPx]
//   hideTopPx: covers the phone status bar by extending the background row just below it (output pixels, even number;
//   96 for a full-screen iPhone recording).
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const DIR = dirname(fileURLToPath(import.meta.url))
const FPS = 60
const SECONDS = 2
// Side-margin colour matching the game background in iPhone recordings (#0d071c).
// ffmpeg's pad filter converts with BT.601 while the video is BT.709, so this is the pre-compensated value.
const BG = '0x0d051b'
const VIDEO = ['-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
  '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
const TV709 = 'out_range=tv:out_color_matrix=bt709'

const [, , command, locale, input, output, hideTop = '0'] = process.argv
const copy = JSON.parse(readFileSync(join(DIR, 'locales.json'), 'utf8'))[locale]
if (!copy || !['outro', 'join'].includes(command) || (command === 'join' && !(input && output))) {
  console.error('Usage: build.mjs outro <locale> | join <locale> <gameplay.mp4> <output.mp4> [hideTopPx]')
  process.exit(1)
}

const outroPath = join(DIR, 'out', `outro-${locale}.mp4`)
const tmp = mkdtempSync(join(tmpdir(), 'social-video-'))
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' })

async function buildOutro() {
  const { chromium } = createRequire(import.meta.url)('playwright')
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
  await page.goto(pathToFileURL(join(DIR, 'outro.html')).href)
  await page.evaluate((c) => window.setup(c), copy)
  for (let i = 0; i < FPS * SECONDS; i++) {
    await page.evaluate((t) => window.renderAt(t), i / FPS)
    await page.screenshot({ path: join(tmp, `${String(i).padStart(4, '0')}.png`) })
  }
  await browser.close()
  mkdirSync(dirname(outroPath), { recursive: true })
  ffmpeg('-framerate', String(FPS), '-i', join(tmp, '%04d.png'), '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo',
    '-vf', `scale=${TV709}`, ...VIDEO, '-crf', '12', '-c:a', 'aac', '-t', String(SECONDS), '-movflags', '+faststart', outroPath)
}

function probe(file, stream, entries) {
  return execFileSync('ffprobe', ['-v', 'error', '-select_streams', stream, '-show_entries', `stream=${entries}`, '-of', 'default=nw=1:nk=1', file], { encoding: 'utf8' }).trim().split('\n')
}

function joinVideos() {
  const source = resolve(input)
  const video = join(tmp, 'video.mp4')
  const top = Number(hideTop)
  const statusBar = top
    ? `split[s1][s2];[s1]crop=iw:2:0:${top},scale=iw:${top}[cover];[s2]crop=iw:ih-${top}:0:${top}[rest];[cover][rest]vstack,`
    : ''
  // Whole gameplay frame is kept (fit, never cropped) and its own frame timestamps pass through untouched.
  ffmpeg('-i', source, '-i', outroPath, '-filter_complex',
    `[0:v]scale=1080:1920:force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos:${TV709},format=yuv420p,${statusBar}` +
    `pad=1080:1920:(ow-iw)/2:(oh-ih)/2:${BG},setsar=1[a];[1:v]setsar=1[b];[a][b]concat=n=2:v=1[v]`,
    '-map', '[v]', '-fps_mode', 'passthrough', '-enc_time_base', '1/600', ...VIDEO, '-crf', '14', '-video_track_timescale', '600', video)

  // The gameplay audio is stream-copied; only silence is appended, so its parameters must match the source.
  const [codec, rate, channels] = probe(source, 'a:0', 'codec_name,sample_rate,channels')
  if (codec !== 'aac') throw new Error(`Expected AAC audio in the gameplay video, got ${codec}`)
  // Raw ADTS frames are concatenated and the source's encoder-delay offset is re-applied, keeping A/V sync exact.
  const silence = join(tmp, 'silence.aac')
  const game = join(tmp, 'game.aac')
  const audio = join(tmp, 'audio.aac')
  const firstPts = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-read_intervals', '%+#1', '-show_entries', 'packet=pts_time', '-of', 'default=nw=1:nk=1', source], { encoding: 'utf8' }).trim().split('\n')[0]
  ffmpeg('-f', 'lavfi', '-i', `anullsrc=r=${rate}:cl=${channels === '1' ? 'mono' : 'stereo'}`, '-t', String(SECONDS + 0.5), '-c:a', 'aac', silence)
  ffmpeg('-i', source, '-map', '0:a:0', '-c', 'copy', game)
  writeFileSync(audio, Buffer.concat([readFileSync(game), readFileSync(silence)]))
  const [duration] = probe(video, 'v:0', 'duration')
  ffmpeg('-i', video, '-itsoffset', firstPts, '-i', audio, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', duration, '-movflags', '+faststart', resolve(output))
}

try {
  if (command === 'outro' || !existsSync(outroPath)) await buildOutro()
  if (command === 'join') joinVideos()
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
