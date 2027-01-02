// Joins the scrolled part of a screen recording into one tall picture, so that a page can be scrolled smoothly at any speed.
// Every row is a row of the recording; rows recorded while the page rested win over rows recorded while it moved.
import { FPS, PAGE_RGB, TV709, capture } from '../../shared/video.mjs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

const COLUMNS = 48

// cuts: [[first, last 30 fps frame], ...], area: the scrolling part [x, y, width, height] in recording pixels. 
// "reach" is the fastest scrolling per frame; "jumps" allows cuts that continue elsewhere on the page. Writes "output", "width" pixels wide; returns its height in recording pixels.
export async function strip({ file, cuts, area: [x, y, w, h], width, output, reach = 260, jumps = false }) {
  const from = Math.max(0, cuts[0][0] / FPS - 1), base = Math.round(from * FPS), pick = cuts.map(([a, b]) => `between(n,${a - base},${b - base})`).join('+')
  const grab = (format, size) => capture('ffmpeg', '-ss', String(from), '-to', String((cuts.at(-1)[1] + 2) / FPS), '-i', file, '-an', '-vf', `fps=${FPS},select='${pick}',crop=${w}:${h}:${x}:${y},${size ? size + ',' : ''}scale=${TV709},${PAGE_RGB},format=${format}`, '-fps_mode', 'passthrough', '-f', 'rawvideo', '-')
  const small = grab('gray', `scale=${COLUMNS}:${h}:flags=area`), n = small.length / (COLUMNS * h)
  const top = 4000, known = new Float32Array((top * 2 + h) * COLUMNS).fill(-1), offsets = []
  const error = (i, o, step) => { // mean difference of the rows both have
    let sum = 0, count = 0
    for (let r = 0; r < h; r += step) { const k = (top + o + r) * COLUMNS; if (known[k] < 0) continue; for (let c = 0; c < COLUMNS; c++) sum += Math.abs(known[k + c] - small[(i * h + r) * COLUMNS + c]); count++ }
    return count * step < h * 0.3 ? Infinity : sum / count / COLUMNS
  }
  for (let i = 0; i < n; i++) {
    const last = offsets.findLast((o) => o !== null) ?? 0
    let best = [i ? Infinity : 0, 0]
    if (i) {
      const search = (a, b, far) => { for (let o = a; o <= b; o += 2) { const e = error(i, o, 8) + Math.abs(o - last) * far; if (e < best[0]) best = [e, o] } }
      search(last - reach, last + reach, 0.012) // lists look alike every few rows: the nearer place wins
      if (jumps && best[0] > 8) search(-top, top, 0) // after a cut the page may be anywhere
      const near = best[1]; best = [Infinity, near]
      for (let o = near - 3; o <= near + 3; o++) { const e = error(i, o, 1); if (e < best[0]) best = [e, o] }
    }
    if (best[0] > 6) { offsets.push(null); continue }
    offsets.push(best[1])
    for (let r = 0; r < h; r++) { const k = (top + best[1] + r) * COLUMNS; if (known[k] < 0) for (let c = 0; c < COLUMNS; c++) known[k + c] = small[(i * h + r) * COLUMNS + c] }
  }
  const good = offsets.map((o, i) => [o, i]).filter(([o]) => o !== null)
  if (good.length < n * 0.6) throw new Error(`${output}: only ${good.length} of ${n} frames fit together`)
  const first = Math.min(...good.map(([o]) => o)), total = Math.max(...good.map(([o]) => o)) - first + h
  const speed = ([o, i]) => Math.abs(o - (offsets[i - 1] ?? o + 99)) + Math.abs(o - (offsets[i + 1] ?? o + 99))
  const colour = grab('rgb24'), sheet = Buffer.alloc(w * total * 3)
  for (const [o, i] of good.sort((a, b) => speed(b) - speed(a))) colour.copy(sheet, (o - first) * w * 3, i * w * h * 3, (i + 1) * w * h * 3)
  const p = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${total}`, '-i', '-', '-vf', `scale=${width}:-1:flags=lanczos,unsharp=5:5:0.5:5:5:0`, output], { stdio: ['pipe', 'inherit', 'inherit'] })
  p.stdin.end(sheet)
  const [code] = await once(p, 'close')
  if (code) throw new Error(`${output}: ffmpeg ${code}`)
  return total
}
