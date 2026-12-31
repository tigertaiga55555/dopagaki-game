// Checks finished shorts of any product: format, length, loudness, black pictures, thumbnail; makes a contact sheet to look at.
//
//   node shared/check.mjs [--sheet <file.png>] [--thumbnail <file.png>] <short.mp4>...   (from tools/social-video)
//
// The sheet shows one picture per second; red frames mark where Instagram, TikTok and YouTube put their buttons and captions.
import { spawnSync } from 'node:child_process'
import { FPS, capture, ffmpeg } from './video.mjs'

const files = process.argv.slice(2), options = {}
for (const name of ['sheet', 'thumbnail']) { const i = files.indexOf('--' + name); if (i >= 0) [, options[name]] = files.splice(i, 2) }
const log = (...args) => spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args, '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 2 ** 28 }).stderr
const last = (text, pattern) => Number([...text.matchAll(pattern)].at(-1)?.[1])

let failed = false
await Promise.all(files.map(async (file) => {
  const { streams, format } = JSON.parse(capture('ffprobe', '-count_packets', '-show_streams', '-show_format', '-of', 'json', file))
  const v = streams.find((s) => s.codec_type === 'video'), a = streams.find((s) => s.codec_type === 'audio')
  const text = log('-i', file, '-filter_complex', '[0:v]blackdetect=d=0.1:pix_th=0.05[v];[0:a]ebur128=peak=true[a]', '-map', '[v]', '-map', '[a]')
  const loud = last(text, /I:\s+(-?[\d.]+) LUFS/g), peak = last(text, /Peak:\s+(-?[\d.]+) dBFS/g)
  const like = options.thumbnail ? last(log('-i', file, '-i', options.thumbnail, '-filter_complex', '[0:v]select=eq(n\\,0),scale=in_color_matrix=bt709,format=rgb24[a];[1:v]scale=out_color_matrix=bt709,format=yuv420p,scale=in_color_matrix=bt709,format=rgb24[b];[a][b]psnr', '-frames:v', '1'), /average:([\d.]+)/g) : undefined
  // (the thumbnail takes the colour format of a film first: it keeps fine colour lines that no film can hold)
  const checks = {
    '1080x1920': v.width === 1080 && v.height === 1920,
    'H.264 high 4.2, yuv420p, BT.709': v.codec_name === 'h264' && v.profile === 'High' && v.level === 42 && v.pix_fmt === 'yuv420p' && v.color_space === 'bt709',
    '30 fps without gaps': v.r_frame_rate === `${FPS}/1` && Math.abs(v.nb_read_packets / FPS - v.duration) < 0.001,
    'AAC stereo as long as the picture': a?.codec_name === 'aac' && a.channels === 2 && Math.abs(a.duration - v.duration) < 0.06,
    [`loudness ${loud} LUFS (-18 to -13)`]: loud >= -18 && loud <= -13,
    [`true peak ${peak} dBFS (at most -1)`]: peak <= -1,
    ...(options.thumbnail && { [`thumbnail is the first picture (${like} dB)`]: like > 34 }),
  }
  const black = [...text.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map(([, from, to]) => `${from}-${to} s`)
  console.log([`${file}  ${Number(v.duration).toFixed(2)} s, ${(format.size / 1e6).toFixed(1)} MB`, ...Object.entries(checks).map(([name, ok]) => { failed ||= !ok; return `  ${ok ? 'ok  ' : 'FAIL'} ${name}` }), ...(black.length ? [`  look: black at ${black.join(', ')}`] : [])].join('\n'))
}))
if (options.sheet) {
  const rows = Math.ceil(Math.ceil(Number(capture('ffprobe', '-show_entries', 'format=duration', '-of', 'csv=p=0', files[0]))) / 10)
  await ffmpeg('-i', files[0], '-vf', `fps=1:round=up,drawbox=x=960:y=850:w=120:h=700:color=red:t=8,drawbox=x=0:y=1600:w=1080:h=320:color=red:t=8,scale=270:-2,tile=10x${rows}:padding=4:color=gray`, '-frames:v', '1', options.sheet)
  console.log(options.sheet)
}
process.exitCode = failed ? 1 : 0
