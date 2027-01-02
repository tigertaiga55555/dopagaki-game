// Sound of the shorts about 丸わかり物件見学: fresh, calm music at 120 bpm made here (electric piano, marimba, soft drums), and small sounds for pins, taps and typing.
import { TAU, createKit, hz, noise, wavFile } from '../../shared/sound-kit.mjs'

const BEAT = 0.5
const CHORDS = [[43, 62, 66, 67, 71], [42, 62, 66, 69, 73], [40, 62, 64, 67, 71], [48, 62, 64, 67, 71]] // Gmaj7, D over F#, Em7, Cmaj9; bass first
const TUNE = [[[0, 74, 1.5], [1.5, 79, 0.5], [2, 78, 1], [3, 74, 1]], [[0, 73, 1], [1, 74, 0.5], [1.5, 78, 1.5], [3, 81, 1]], [[0, 79, 1.5], [1.5, 78, 0.5], [2, 74, 1], [3, 71, 1]], [[0, 72, 1], [1, 74, 0.5], [1.5, 76, 1], [2.5, 79, 1.5]]]

export function synth(job) {
  const { scenes: S, seconds } = job, kit = createKit(seconds), { length, bus, add, pluck, bell, kick, boom, clap, hat, riser, chord, reverb } = kit
  const music = bus(), hits = bus(), end = seconds - 1.5, order = Object.keys(S), scene = (t) => order.findLast((id) => S[id] <= t + 1e-6)
  const piano = (to, t, note, len, gain, pan = 0) => { const f = hz(note); add(to, t, len, gain, (x) => Math.sin(TAU * f * x + 1.1 * Math.exp(-x * 5) * Math.sin(TAU * f * x)) * Math.exp(-x * 2.2) + 0.12 * Math.sin(TAU * f * 7 * x) * Math.exp(-x * 22), { pan, send: 0.35, release: 0.08 }) }
  const bass = (t, note, len, gain) => { const f = hz(note - 12 < 30 ? note : note - 12); add(music, t, len, gain, (x) => (Math.sin(TAU * f * x) + 0.45 * Math.sin(TAU * 2 * f * x) + 0.12 * Math.sin(TAU * 3 * f * x)) * Math.exp(-x * 2.4), { send: 0.03 }) }
  const LEVEL = { hook: 0.9, ask: 0.35, made: 0.75, map: 1, company: 1, detail: 1, save: 1, search: 0.85 }
  for (let i = 0; i * BEAT < end - 1e-6; i++) {
    const t = i * BEAT, v = LEVEL[scene(t)], bar = Math.floor(i / 4), b = i % 4, c = CHORDS[bar % 4]
    if (b === 0 || b === 2) for (const [k, n] of c.slice(1).entries()) piano(music, t + (b === 2 ? 0.25 : 0) + k * 0.008, n, b ? 0.9 : 1.1, 0.062, (k - 1.5) * 0.3)
    if (b === 0) { chord(music, t, BEAT * 3.95, c.slice(1), 0.012 + 0.008 * v, 0.5); bass(t, c[0], 0.9, 0.24) } else if (v > 0.5 && b === 2) { bass(t - 0.25 + 0.5, c[0] + 12, 0.25, 0.12); bass(t, c[0], 0.5, 0.2) }
    if (v > 0.5) { if (b % 2 === 0) kick(music, t, 0.4 * v); else clap(music, t, 0.13 * v); hat(music, t, 0.05, 0.3); hat(music, t + 0.25, 0.1 * v, -0.3) } else hat(music, t + 0.25, 0.05, 0.2)
    for (let k = 0; k < 4; k++) if (v > 0.5 || k % 2 === 0) pluck(music, t + k * 0.125, c[1 + ((i * 4 + k) * 3) % 4] + 12, (v > 0.5 ? 0.05 : 0.035) * (k % 2 ? 0.7 : 1), { pan: k % 2 ? 0.5 : -0.5 })
  }
  for (let bar = 0; bar * 2 < end; bar++) for (const [b, n, l] of TUNE[bar % 4]) { const t = bar * 2 + b * BEAT, v = LEVEL[scene(t)]; if (t < end - 0.3 && v > 0.5) { piano(music, t, n, l * BEAT + 0.3, 0.13 * v, -0.1); if (bar % 8 > 3) bell(music, t, n + 12, 0.022, { pan: 0.35 }) } }

  const tap = (t, g = 0.5) => { add(hits, t, 0.06, g, (x) => Math.sin(TAU * 1250 * x) * Math.exp(-x * 75) + 0.35 * noise() * Math.exp(-x * 260), { send: 0.12 }); pluck(hits, t + 0.03, 83, 0.14) }
  const pin = (t, n, g = 0.2, pan = 0) => { const p = kit.sweep(900, 420, 0.6); add(hits, t, 0.12, g, (x, q) => Math.sin(TAU * p(q)) * Math.exp(-x * 22), { pan, send: 0.2 }); pluck(hits, t + 0.02, n, g * 0.9, { pan }) }
  const air = (t, g = 0.3) => { riser(hits, t - 0.3, 0.34, g, 400, 7000); let low = 0; add(hits, t, 0.3, g * 0.8, (x, q) => { const n = noise(); low += (n - low) * 0.25; return low * (1 - q) ** 2 }, { send: 0.3 }) }
  const up = (t, notes, g = 0.1, step = 0.07) => notes.forEach((n, i) => bell(hits, t + i * step, n, g, { pan: i % 2 ? 0.35 : -0.35 }))
  boom(hits, 0, 0.4, 1); up(0, [74, 79, 83, 86], 0.12); pin(0.45, 79); pin(0.95, 83); pin(1.1, 86); up(1.95, [86, 91], 0.12)
  for (const id of job.wipes) air(S[id])
  const a = S.ask, q = job.questions; pin(a + 0.5, 74, 0.28); up(a + 0.14, [79, 78], 0.1, 0.12); air(a + q[1].at + 0.1, 0.16); for (let i = 0; i < 4; i++) pin(a + q[1].at + 0.35 + i * 0.16, [76, 79, 81, 84][i], 0.22, i % 2 ? 0.5 : -0.5)
  const m = S.made, M = job.made; riser(hits, m + 0.5, M.at - 0.5, 0.2, 300, 6000); pin(m + M.at, 86, 0.24); air(m + M.at + 0.12, 0.2); boom(hits, m + M.logoAt, 0.55, 1.1); up(m + M.logoAt, [67, 74, 79, 83, 86, 91], 0.13, 0.05)
  job.features.forEach((f, n) => {
    const from = S[f.scene]; if (n) air(from, 0.26); pin(from + 0.1, 79, 0.16)
    for (const p of f.parts) {
      if (p.at && p.lines) pin(from + p.at + 0.06, 83, 0.16)
      for (const [t] of p.taps ?? []) tap(from + p.at + t); for (const [t] of p.tags ?? []) up(from + p.at + t, [86, 91], 0.08, 0.06)
      for (const [t] of p.boxes ?? []) pluck(hits, from + p.at + t, 86, 0.13, { pan: 0.25 }); for (const [t] of p.pull ?? []) up(from + p.at + t, [79, 83, 86], 0.09, 0.05)
      const sc = p.view.scroll; if (sc) for (let i = 1; i < sc.length; i++) if (sc[i][1] !== sc[i - 1][1]) air(from + p.at + (sc[i][0] + sc[i - 1][0]) / 2, 0.09)
    }
  })
  const s = S.search, K = job.search; K.at.slice(0, 2).forEach((t, i) => pin(s + t, 79 + i * 4, 0.2))
  for (let i = 0; i < K.word.length; i++) add(hits, s + K.typeAt + ((i + 0.5) * K.typeTime) / K.word.length, 0.05, 0.34, (x) => noise() * Math.exp(-x * 190) + 0.5 * Math.sin(TAU * 1900 * x) * Math.exp(-x * 120), { pan: i % 2 ? 0.2 : -0.2, send: 0.1 })
  boom(hits, s + K.goAt, 0.35, 0.8); up(s + K.goAt, [79, 83, 86, 91], 0.12, 0.05); pin(s + K.freeAt, 83, 0.2); air(s + K.cheerAt, 0.2); up(s + K.cheerAt, [74, 79, 83, 86, 91], 0.11, 0.05); pin(s + K.brandAt, 79, 0.2)
  boom(hits, s + K.ctaAt, 0.4, 0.9); up(s + K.ctaAt, [79, 83, 86, 91, 95], 0.13, 0.05)
  boom(hits, end, 0.3, 1); for (const [i, n] of [43, 55, 62, 67, 71, 74, 79].entries()) piano(music, end + i * 0.03, n, 1.4, 0.14, (i - 3) * 0.2); up(end + 0.2, [86, 91], 0.07, 0.08)

  const stereo = [0, 1].map((side) => {
    let soft = 0 // rounds off the top, which would overshoot after AAC compression
    const rooms = [music, hits].map((x) => reverb(x.wet, side))
    return new Float32Array(length).map((_, i) => { const t = i / 44100, mix = music.dry[side][i] + rooms[0][i] + 0.8 * (hits.dry[side][i] + rooms[1][i]); soft += (Math.tanh(mix * 1.5) - soft) * 0.75; return soft * Math.min(1, (seconds - t) / 0.4) })
  })
  return wavFile(stereo, 0.68)
}
