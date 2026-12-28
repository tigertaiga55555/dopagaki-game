// Video settings and ffmpeg helpers for every product.
import { execFile, execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

export const FPS = 30
// The level is fixed because irregular frame spacing in a recording can make x264 pick one that iPhones refuse to play.
export const VIDEO = ['-c:v', 'libx264', '-preset', 'medium', '-profile:v', 'high', '-level:v', '4.2', '-pix_fmt', 'yuv420p',
  '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
export const TV709 = 'out_range=tv:out_color_matrix=bt709'
// Clip pictures for a page, without the colour tags: Chromium would otherwise convert them once more and darken them.
export const PAGE_RGB = 'format=yuv444p,scale=in_range=tv:in_color_matrix=bt709,format=rgb24,setparams=color_primaries=unknown:color_trc=unknown'

const run = promisify(execFile)
export const ffmpeg = (...args) => run('ffmpeg', ['-v', 'error', '-y', ...args])
export const capture = (command, ...args) => execFileSync(command, ['-v', 'error', ...args], { maxBuffer: 2 ** 30 })
export const probe = (file, ...args) => capture('ffprobe', ...args, '-of', 'default=nw=1:nk=1', file).toString().trim().split('\n')

// Pictures (file: URLs) of the given 30 fps frames of a recording, in the given order; "dir" is created for them.
export async function clipPictures(path, frames, dir, filter) {
  mkdirSync(dir)
  const wanted = [...new Set(frames)].sort((a, b) => a - b)
  const runs = [] // consecutive frames, to keep the expression short
  for (const f of wanted) { const last = runs.at(-1); if (last && last[1] === f - 1) last[1] = f; else runs.push([f, f]) }
  await ffmpeg('-i', path, '-an', '-vf', `fps=${FPS},select='${runs.map(([a, b]) => `between(n,${a},${b})`).join('+')}',${filter},${PAGE_RGB}`, '-fps_mode', 'passthrough', '-compression_level', '1', join(dir, '%04d.png'))
  const files = readdirSync(dir).sort().map((f) => pathToFileURL(join(dir, f)).href)
  if (files.length !== wanted.length) throw new Error(`${path}: ${files.length} frames instead of ${wanted.length}`)
  return frames.map((f) => files[wanted.indexOf(f)])
}

// Stops the build when a shown part of a recording touches an advertising slot.
// shown: [{ frame, area }], ads: [[first frame, last frame, area], ...]; areas are [x, y, width, height] in recording pixels.
export function refuseAds(shown, ads) {
  for (const { frame, area: [x, y, w, h] } of shown) {
    for (const [from, to, [ax, ay, aw, ah]] of ads) {
      if (frame >= from && frame <= to && x < ax + aw && ax < x + w && y < ay + ah && ay < y + h) throw new Error(`Frame ${frame}: area ${[x, y, w, h]} shows the advertising slot ${[ax, ay, aw, ah]}`)
    }
  }
}
