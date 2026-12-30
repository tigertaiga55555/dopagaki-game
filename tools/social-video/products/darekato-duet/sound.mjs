// Sound of the 「だれかとデュエット」 shorts: original music at 120 bpm, made here. Two instruments take turns every bar, as the singers do,
// and play together once the duet is complete. No voices, no recording, no existing song.
import { TAU, createKit, hz, noise, wavFile } from '../../shared/sound-kit.mjs'

const BEAT = 0.5, BAR = 2
const CHORDS = [[53, 60, 64, 67, 72], [55, 59, 62, 67, 74], [52, 59, 62, 67, 71], [57, 60, 64, 67, 72]] // F△9 G Em7 Am7, bass first
// One bar of melody per chord: [beat, note, length in beats]. A asks, B answers a little higher.
const A = [[[0, 76, 0.7], [1, 79, 0.45], [1.5, 77, 0.45], [2, 76, 0.9], [3, 72, 0.8]], [[0, 74, 0.7], [0.75, 76, 0.4], [1.5, 74, 0.9], [2.5, 71, 0.4], [3, 67, 0.8]], [[0.5, 71, 0.45], [1, 74, 0.45], [1.5, 79, 0.9], [2.5, 78, 0.4], [3, 79, 0.8]], [[0, 84, 0.7], [1, 83, 0.45], [1.5, 79, 0.45], [2, 76, 0.9], [3, 79, 0.8]]]

export function synth({ scenes, seconds }) {
  const kit = createKit(seconds), { length, bus, add, pluck, bell, kick, boom, clap, hat, riser, reverb } = kit
  const music = bus(), hits = bus()
  const at = Object.fromEntries(scenes.map((s) => [s.id, s.at])), by = Object.fromEntries(scenes.map((s) => [s.id, s]))
  const end = seconds - 2.5 // the last chord

  // Instruments.
  const keys = (t, notes, len, gain) => notes.forEach((n, k) => { const f = hz(n); add(music, t + k * 0.008, len, gain, (x) => (Math.sin(TAU * f * x + 0.9 * Math.exp(-x * 5) * Math.sin(TAU * 2 * f * x)) + 0.25 * Math.sin(TAU * 4 * f * x) * Math.exp(-x * 9)) * Math.exp(-x * 1.7), { pan: (k - 1.5) * 0.3, send: 0.35, release: 0.05 }) })
  const bass = (t, n, len, gain) => { const f = hz(n - 12); add(music, t, len, gain, (x) => (Math.sin(TAU * f * x) + 0.4 * Math.sin(TAU * 2 * f * x) + 0.12 * Math.sin(TAU * 3 * f * x)) * Math.exp(-x * 2.4), { send: 0.02 }) }
  const lead = (t, n, len, gain, second) => { // the first is round like a flute, the second bright like a muted trumpet
    const f = hz(n)
    let phase = 0
    add(music, t, len, gain, (x) => {
      phase += (f * (1 + 0.006 * Math.sin(TAU * 5.4 * x) * Math.min(1, x * 5))) / 44100
      const a = TAU * phase, body = Math.min(1, x / 0.03) * Math.exp(-x * 0.8)
      return body * (second ? Math.sin(a + 1.5 * Math.sin(a)) + 0.18 * Math.sin(3 * a) : Math.sin(a) + 0.3 * Math.sin(2 * a) + 0.08 * Math.sin(3 * a))
    }, { pan: second ? 0.42 : -0.42, send: 0.4, release: 0.06 })
  }
  const phrase = (bar, from, to, voice, gain, shift = 0) => { for (const [b, n, l] of A[bar % 4]) { const t = bar * BAR + b * BEAT; if (t >= from && t < to) lead(t, n + shift, l * BEAT, gain, voice === 1) } }

  // How full the band plays, per scene.
  const FULL = { hook: 0.9, name: 0.85, match: 0.8, song: 0.85, meet: 0.55, turns: 0.75, oneshot: 0, listen: 0.35, finish: 1, people: 0.95, search: 0.62 }
  const scene = (t) => scenes.findLast((s) => s.at <= t + 1e-6).id
  for (let i = 0; i * BEAT < end - 1e-6; i++) {
    const t = i * BEAT, id = scene(t), full = FULL[id], bar = Math.floor(i / 4), c = CHORDS[bar % 4], b = i % 4
    if (id === 'oneshot') { if (i % 2 === 1) kick(music, t, 0.3); continue }
    if (b === 0) keys(t, c.slice(1), BAR * 0.96, 0.075 + 0.02 * full)
    if (b === 1 || b === 3) keys(t + BEAT / 2, c.slice(2), 0.3, 0.045 * full + 0.012)
    bass(t, c[0], 0.42, 0.2); if (b === 1 || b === 3) bass(t + 0.25, c[0] + (b === 3 ? 7 : 0), 0.22, 0.13 * full + 0.03)
    if (full > 0.4) { kick(music, t, 0.44 * full); if (b % 2) clap(music, t, 0.26 * full) }
    if (full > 0.3) { hat(music, t + 0.25, 0.14 * full, 0.3); if (full > 0.7) { hat(music, t + 0.125, 0.06, -0.3); hat(music, t + 0.375, 0.07, -0.2) } }
  }
  // Two voices in turn; together, a third apart, when the duet is complete.
  for (let bar = 0; bar * BAR < end; bar++) {
    const t = bar * BAR, voice = bar % 2
    if (t < 16) phrase(bar, t, 16, voice, 0.1)
    else if (t >= 24 && t < 32) { phrase(bar, at.finish, at.search, 0, 0.1); phrase(bar, at.finish, at.search, 1, 0.07, -12); if (t < 29) for (const [q, n] of [[0, 4], [1, 7], [2, 4], [3, 9]]) pluck(music, t + q * BEAT, 72 + n, 0.05, { pan: q % 2 ? 0.5 : -0.5 }) }
    else if (t >= 32 && t < end - 1) phrase(bar, t, end - 0.4, voice, 0.065)
  }
  for (const [b, n, l] of [[0, 79, 0.9], [1, 77, 0.4], [1.5, 76, 0.9], [2.5, 74, 0.4], [3, 71, 0.9]]) lead(at.listen + 0.4 + b * 0.42, n, l * 0.42, 0.1, true) // the other one sings ...
  for (const [b, n, l] of [[0, 76, 0.9], [1, 77, 0.4], [1.5, 79, 0.9], [2.5, 81, 0.4], [3, 83, 0.7]]) lead(at.listen + 2.35 + b * 0.38, n, l * 0.4, 0.11, false) // ... and it goes on

  // Effects.
  const tap = (t) => { add(hits, t, 0.05, 0.4, (x) => Math.sin(TAU * 1500 * x) * Math.exp(-x * 90) + 0.4 * noise() * Math.exp(-x * 300), { send: 0.1 }) }
  const blip = (t, n, gain = 0.13) => bell(hits, t, n, gain)
  for (const s of scenes) if (s.at) riser(hits, s.at - 0.12, 0.4, 0.13, 900, 9000) // the playhead crossing the picture
  boom(hits, 0, 0.5, 0.9); [72, 79, 84].forEach((n, i) => blip(0.02 + i * 0.05, n, 0.12))
  for (const [i, n] of [[1, 79], [2, 84]]) { blip(0.5 * i, n, 0.15); clap(hits, 0.5 * i, 0.2) }
  ;[76, 79, 84, 88].forEach((n, i) => blip(at.name + 0.5 + i * 0.06, n, 0.13))
  tap(at.match + 0.62); for (let k = 0; k < 11; k++) pluck(hits, at.match + 0.75 + 0.13 * k, 72 + [0, 4, 7, 9][k % 4], 0.07); [79, 84].forEach((n, i) => blip(at.match + 2.2 + i * 0.07, n, 0.15))
  for (let k = 0; k < 10; k++) add(hits, at.song + 0.15 + k * 0.11, 0.03, 0.12, (x) => Math.sin(TAU * 2100 * x) * Math.exp(-x * 160)); tap(at.song + 1.42); tap(at.song + 2.15)
  ;[79, 83, 86].forEach((n, i) => blip(at.meet + 0.28 + i * 0.07, n, 0.14)); tap(at.meet + 0.95)
  const record = (t) => add(hits, t, 0.16, 0.2, (x) => Math.sin(TAU * 988 * x) * Math.exp(-x * 9), { send: 0.15 })
  record(at.turns + 0.1); record(at.turns + 1.75); record(at.listen + 2.25)
  by.oneshot.lines.forEach(([, , , t], i) => { boom(hits, at.oneshot + t, i === 2 ? 0.75 : 0.5, i === 2 ? 1.4 : 0.7); clap(hits, at.oneshot + t, 0.32); keys(at.oneshot + t, [[53, 60, 65], [55, 62, 67], [57, 64, 69, 72, 76]][i], i === 2 ? 1.4 : 0.35, 0.1) })
  for (let k = 0; k < 6; k++) add(hits, at.oneshot + 0.5 * k + 0.25, 0.04, 0.12, (x) => Math.sin(TAU * 1300 * x) * Math.exp(-x * 110), { pan: k % 2 ? 0.3 : -0.3 }) // time running
  riser(hits, at.finish - 1.9, 1.88, 0.24, 250, 8500)
  boom(hits, at.finish, 0.75, 1.5); [72, 76, 79, 84, 88, 91, 96].forEach((n, i) => blip(at.finish + i * 0.055, n, 0.15)); clap(hits, at.finish, 0.35); tap(at.finish + 0.85)
  ;[72, 74, 76, 79, 84].forEach((n, i) => pluck(hits, at.people + 0.25 + 0.14 * i, n, 0.17, { pan: (i - 2) * 0.3 })); blip(at.people + 0.6, 91, 0.12)
  const [open, type, full, more, call] = by.search.times.map((t) => at.search + t), letters = by.search.tag.length
  ;[76, 79].forEach((n, i) => blip(open + i * 0.07, n, 0.13))
  for (let i = 0; i < letters; i++) add(hits, type + ((full - type) * i) / (letters - 1), 0.035, 0.3, (x) => noise() * Math.exp(-x * 240) + 0.6 * Math.sin(TAU * 1800 * x) * Math.exp(-x * 190), { send: 0.05 })
  boom(hits, full, 0.4, 0.7); [79, 84, 88].forEach((n, i) => blip(full + 0.1 + i * 0.06, n, 0.15))
  ;[84, 86].forEach((n, i) => pluck(hits, more + 0.18 * i, n, 0.15)); [84, 88, 91].forEach((n, i) => blip(call + i * 0.07, n, 0.14)); clap(hits, call, 0.25)
  boom(hits, end, 0.4, 1); keys(end, [48, 60, 64, 67, 71, 74], 2.4, 0.1); [79, 83, 86, 91].forEach((n, i) => blip(end + i * 0.08, n, 0.1))

  const stereo = [0, 1].map((side) => {
    let soft = 0 // rounds off the top, which would overshoot after AAC compression
    const rooms = [music, hits].map((x) => reverb(x.wet, side))
    return new Float32Array(length).map((_, i) => {
      const t = i / 44100, duck = 1 - 0.22 * Math.exp(-(t % BEAT) * 11)
      const mix = (music.dry[side][i] + rooms[0][i]) * duck * 1.05 + 0.8 * (hits.dry[side][i] + rooms[1][i])
      soft += (Math.tanh(mix * 1.5) - soft) * 0.7
      return soft * Math.min(1, (seconds - t) / 0.6)
    })
  })
  return wavFile(stereo, 0.66)
}
