// Sound of the New Year short: original music at 120 bpm, made here (koto, drums, bells), coloured by each service. No recording, no existing song.
import { TAU, createKit, hz, noise, wavFile } from '../../shared/sound-kit.mjs'

const BEAT = 0.5
const CHORDS = [[50, 62, 66, 69, 74], [57, 61, 64, 69, 73], [47, 62, 66, 71, 74], [55, 62, 67, 71, 74]] // D A Bm G, bass first
// Koto tune in D major without the 4th and 7th: [beat, note, length], one bar per chord.
const TUNE = [[[0, 78, 1], [1, 81, 0.5], [1.5, 78, 0.5], [2, 76, 1], [3, 74, 0.5], [3.5, 76, 0.5]], [[0, 76, 1], [1, 81, 0.5], [1.5, 83, 0.5], [2, 81, 1.5], [3.5, 78, 0.5]], [[0, 78, 1], [1, 83, 0.5], [1.5, 81, 0.5], [2, 78, 1], [3, 76, 0.5], [3.5, 74, 0.5]], [[0, 74, 0.5], [0.5, 76, 0.5], [1, 78, 1], [2, 81, 1], [3, 86, 1]]]

export function synth({ scenes: S, seconds }) {
  const kit = createKit(seconds), { length, bus, add, pluck, bell, kick, boom, clap, hat, riser, chord, ticks, saw, reverb } = kit
  const music = bus(), hits = bus(), end = seconds - 1.5

  // Plucked string: a short burst of noise circling in a delay line.
  const koto = (to, t, note, gain, { pan = 0, seconds: len = 1.3 } = {}) => {
    const n = Math.round(44100 / hz(note)), line = Float32Array.from({ length: n }, () => noise()); let k = 0, last = 0
    for (let i = 0; i < n; i++) { line[i] = last += (line[i] - last) * 0.55 }
    add(to, t, len, gain, () => { const a = line[k], b = line[(k + 1) % n]; line[k] = (a + b) * 0.498; k = (k + 1) % n; return a * 1.7 }, { pan, send: 0.35, release: 0.1 })
  }
  const taiko = (to, t, gain) => { const p = kit.sweep(128, 62, 0.4); add(to, t, 0.55, gain, (x, q) => Math.sin(TAU * p(q)) * Math.exp(-x * 7) + 0.3 * noise() * Math.exp(-x * 70), { send: 0.3 }) }
  const bass = (t, n, len, gain) => { const f = hz(n - 12); add(music, t, len, gain, (x) => (Math.sin(TAU * f * x) + 0.4 * Math.sin(TAU * 2 * f * x) + 0.15 * Math.sin(TAU * 3 * f * x)) * Math.exp(-x * 3), { send: 0.02 }) }
  const jingle = (to, t, gain) => { for (const [d, f] of [[0, 5200], [0.03, 6300], [0.07, 5700], [0.12, 7100]]) add(to, t + d, 0.3, gain, (x) => Math.sin(TAU * f * x) * Math.exp(-x * 16) + 0.4 * Math.sin(TAU * f * 1.51 * x) * Math.exp(-x * 24), { send: 0.4, pan: d * 4 - 0.25 }) }
  const gliss = (to, t, notes, gain, step = 0.035) => notes.forEach((n, i) => koto(to, t + i * step, n, gain, { pan: (i / notes.length - 0.5) * 1.2, seconds: 1 }))
  const synthLead = (t, n, len, gain) => { const f = hz(n); let y = 0; add(music, t, len, gain, (x) => (y += (Math.sign(Math.sin(TAU * f * x)) * 0.5 + 0.5 * saw(f * 1.006 * x) - y) * 0.3) * Math.exp(-x * 5), { pan: 0.3, send: 0.25 }) }
  const voice = (t, n, len, gain, pan, second) => { const f = hz(n); let ph = 0; add(music, t, len, gain, (x) => { ph += (f * (1 + 0.006 * Math.sin(TAU * 5.5 * x) * Math.min(1, x * 5))) / 44100; const a = TAU * ph; return Math.min(1, x / 0.03) * (second ? Math.sin(a + 1.4 * Math.sin(a)) : Math.sin(a) + 0.3 * Math.sin(2 * a)) }, { pan, send: 0.4, release: 0.06 }) }
  const brass = (t, len, notes, gain) => { chord(music, t, len, notes, gain, 0.3) }

  const order = Object.keys(S), scene = (t) => order.findLast((id) => S[id] <= t + 1e-6)
  const FULL = { hook: 1, hello: 0.75, dopa: 1, coach: 0.95, duet: 0.7, homes: 0.65, gather: 0.85, follow: 1 }
  for (let i = 0; i * BEAT < end - 1e-6; i++) {
    const t = i * BEAT, id = scene(t), full = FULL[id], bar = Math.floor(i / 4), b = i % 4, c = CHORDS[bar % 4]
    if (b === 0) chord(music, t, BEAT * 3.95, c.slice(1), 0.03 + 0.012 * full, 0.35)
    bass(t, c[0], 0.3, 0.2); bass(t + 0.25, c[0] + (b % 2 ? 12 : 0), 0.2, 0.13)
    kick(music, t, 0.42 * full); if (b % 2) clap(music, t, 0.24 * full)
    hat(music, t + 0.25, 0.14 * full, 0.3); if (full > 0.8) { hat(music, t + 0.125, 0.06, -0.3); hat(music, t + 0.375, 0.07, -0.2) }
    if (id === 'hook' || id === 'hello' || id === 'gather' || id === 'follow') { if (b === 0 || b === 2) taiko(music, t, 0.3); if (b === 3) { taiko(music, t + 0.25, 0.2); jingle(music, t, 0.03) } }
    if (id === 'dopa') for (let k = 0; k < 4; k++) synthLead(t + k * 0.125, c[1 + ((i * 4 + k) * 3) % 4] + 12, 0.11, 0.055)
    if (id === 'coach') { if ([0, 3].includes(b)) brass(t, 0.22, c.slice(1).map((n) => n), 0.05); if (b === 2) { clap(music, t + 0.25, 0.2); clap(music, t + 0.375, 0.16) } }
    if (id === 'homes') for (let k = 0; k < 2; k++) pluck(music, t + k * 0.25, c[1 + ((i * 2 + k) * 3) % 4] + 12, 0.1, { pan: k ? 0.4 : -0.4 })
  }
  // The tune: koto in the New Year scenes, lighter under the services; two voices in turn for the duet.
  for (let bar = 0; bar * 2 < end; bar++) for (const [b, n, l] of TUNE[bar % 4]) {
    const t = bar * 2 + b * BEAT, id = scene(t)
    if (t > end - 0.2) continue
    if (id === 'duet') voice(t, n - (bar % 2 ? 0 : 12), l * BEAT * 0.95, 0.075, bar % 2 ? 0.4 : -0.4, bar % 2 === 1)
    else { const g = { hook: 0.34, hello: 0.36, dopa: 0.12, coach: 0.16, homes: 0.16, gather: 0.3, follow: 0.34 }[id]; koto(music, t, n, g, { pan: -0.15 }); if (g > 0.25) koto(music, t + 0.012, n - 12, g * 0.5, { pan: 0.2 }) }
  }

  // Effects.
  const click = (t, gain = 0.4) => add(hits, t, 0.05, gain, (x) => Math.sin(TAU * 1500 * x) * Math.exp(-x * 90) + 0.4 * noise() * Math.exp(-x * 300), { send: 0.1 })
  const up = (t, notes, gain = 0.13, step = 0.06) => notes.forEach((n, i) => bell(hits, t + i * step, n, gain, { pan: i % 2 ? 0.3 : -0.3 }))
  const wind = (t) => { riser(hits, t - 0.34, 0.36, 0.34, 500, 9000); taiko(hits, t, 0.55); taiko(hits, t + 0.16, 0.35); clap(hits, t, 0.25) }
  boom(hits, 0, 0.6, 1); gliss(hits, 0, [62, 66, 69, 74, 78, 81, 86], 0.3)
  for (let i = 0; i < 4; i++) { taiko(hits, 0.5 + 0.5 * i, 0.4); bell(hits, 0.5 + 0.5 * i, [74, 78, 81, 86][i], 0.16) }
  boom(hits, 2.45, 0.5, 0.8); jingle(hits, 2.45, 0.08)
  const h = S.hello; riser(hits, h - 0.4, 0.4, 0.3, 400, 9000); boom(hits, h + 0.12, 0.7, 1.3); gliss(hits, h + 0.1, [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 90], 0.28); jingle(hits, h + 0.45, 0.08); jingle(hits, h + 0.72, 0.09); up(h + 1.45, [81, 86, 90], 0.13)
  const d = S.dopa; wind(d); ticks(hits, { at: d + 0.45, count: 0.6 }, 500, 2200, 0.22); boom(hits, d + 1.05, 0.65, 1); up(d + 1.05, [81, 86, 90, 93], 0.15); boom(hits, d + 3.1, 0.35, 0.6)
  for (let t = 1.5; t < 5.5; t += 0.5) click(d + t, 0.28); [0, 1, 2].forEach((i) => { pluck(hits, d + 3.75 + 0.3 * i, 74 + 4 * i, 0.3); clap(hits, d + 3.75 + 0.3 * i, 0.15) })
  riser(hits, d + 4.9, 0.77, 0.25, 300, 8000); boom(hits, d + 5.67, 0.7, 1.2); up(d + 5.67, [74, 78, 81, 86, 90], 0.14, 0.05)
  const c = S.coach; wind(c); for (let i = 0; i < 6; i++) click(c + 0.42 + i * 0.09, 0.2); boom(hits, c + 0.97, 0.55, 0.9); up(c + 0.97, [78, 83, 86], 0.13)
  const bat = (t) => { add(hits, t, 0.09, 0.8, (x) => noise() * Math.exp(-x * 90) + 0.8 * Math.sin(TAU * 1450 * x) * Math.exp(-x * 60), { send: 0.4 }); kick(hits, t, 0.3) }
  bat(c + 0.6); for (let i = 0; i < 7; i++) add(hits, c + 2.45 + i * 0.21, 0.05, 0.16, (x) => Math.sin(TAU * 1250 * x) * Math.exp(-x * 90)); up(c + 2.45, [81, 86], 0.14, 0.1)
  click(c + 3.95, 0.6); up(c + 3.96, [86, 93], 0.14); riser(hits, c + 4.6, 1.3, 0.16, 300, 5000)
  const cheer = (t, len, gain) => [-0.5, 0.5].forEach((pan) => { let a = 0, b = 0; add(hits, t, len, gain, (x, q) => { const n = noise(); a += (n - a) * 0.16; b += (a - b) * 0.05; return (a - b) * Math.sin(Math.PI * Math.min(1, q * 2.2 + 0.06) * (q < 0.44 ? 0.5 : 0.5)) * (1 - q) }, { pan, send: 0.3, release: 0.2 }) })
  cheer(c + 0.6, 1.8, 0.35); cheer(c + 5.9, 1.3, 0.75); boom(hits, c + 6.0, 0.55, 0.9); ;[[67, 71, 74], [69, 73, 76], [74, 78, 81]].forEach((n, i) => chord(hits, c + 5.98 + i * 0.13, i === 2 ? 0.6 : 0.12, n, 0.08))
  const u = S.duet; wind(u); for (let k = 0; k < 4; k++) pluck(hits, u + 0.5 + 0.17 * k, [74, 78, 81, 78][k], 0.13); up(u + 1.25, [81, 86, 90], 0.17, 0.07); boom(hits, u + 1.25, 0.35, 0.6)
  click(u + 2.07, 0.5); const rec = (t) => add(hits, t, 0.16, 0.2, (x) => Math.sin(TAU * 988 * x) * Math.exp(-x * 9), { send: 0.15 }); rec(u + 2.4); rec(u + 3.45); boom(hits, u + 4.6, 0.6, 1.1); up(u + 4.6, [74, 78, 81, 86, 90, 93], 0.14, 0.055)
  const m = S.homes; wind(m); for (let i = 0; i < 14; i++) pluck(hits, m + 0.4 + i * 0.11, [74, 76, 78, 81, 83, 86, 88, 90][i % 8] + (i > 7 ? 5 : 0), 0.1, { pan: (i % 5) / 2.5 - 0.8 }); pluck(hits, m + 2.35, 86, 0.25); click(m + 2.77, 0.5); up(m + 3.05, [78, 85], 0.1); for (let i = 0; i < 9; i++) click(m + 4.95 + i * 0.13, 0.12); up(m + 4.9, [81, 86], 0.1)
  const g = S.gather; wind(g); for (let i = 0; i < 4; i++) taiko(hits, g + 0.28 + 0.16 * i, 0.3); boom(hits, g + 0.85, 0.5, 0.9); up(g + 0.85, [74, 78, 81, 86], 0.13); boom(hits, g + 2.5, 0.45, 0.7); riser(hits, g + 2.9, 1.3, 0.18, 400, 8000)
  for (let i = 0; i < 14; i++) pluck(hits, g + 3 + 0.08 * i, [62, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93, 95][i], 0.22, { pan: i % 2 ? 0.5 : -0.5 }); jingle(hits, g + 4.1, 0.08)
  const f = S.follow; wind(f); gliss(hits, f + 0.1, [62, 66, 69, 74, 78, 81, 86, 90], 0.28); jingle(hits, f + 0.75, 0.08); boom(hits, f + 0.75, 0.45, 0.8); up(f + 2.05, [78, 81], 0.14, 0.1)
  riser(hits, f + 2.1, 0.4, 0.28, 500, 9000); boom(hits, f + 2.5, 0.85, 1.4); taiko(hits, f + 2.5, 0.6); up(f + 2.5, [74, 78, 81, 86, 90, 93], 0.15, 0.045); jingle(hits, f + 2.9, 0.08)
  pluck(hits, f + 3.35, 81, 0.25); pluck(hits, f + 3.45, 86, 0.25); click(f + 4.0, 0.9); up(f + 4.03, [86, 90, 93, 98], 0.17, 0.05); clap(hits, f + 4.0, 0.3); pluck(hits, f + 4.45, 86, 0.25); pluck(hits, f + 4.55, 90, 0.25)
  boom(hits, end, 0.55, 1.2); taiko(hits, end, 0.5); gliss(hits, end, [50, 57, 62, 66, 69, 74, 78, 81, 86], 0.34, 0.03); chord(music, end, 1.4, [50, 57, 62, 66, 69, 74], 0.05, 0.45); jingle(hits, end + 0.1, 0.09)

  const stereo = [0, 1].map((side) => {
    let soft = 0 // rounds off the top, which would overshoot after AAC compression
    const rooms = [music, hits].map((x) => reverb(x.wet, side))
    return new Float32Array(length).map((_, i) => {
      const t = i / 44100, duck = 1 - 0.2 * Math.exp(-(t % BEAT) * 11)
      const mix = (music.dry[side][i] + rooms[0][i]) * duck + 0.72 * (hits.dry[side][i] + rooms[1][i])
      soft += (Math.tanh(mix * 1.5) - soft) * 0.7
      return soft * Math.min(1, (seconds - t) / 0.5)
    })
  })
  return wavFile(stereo, 0.66)
}
