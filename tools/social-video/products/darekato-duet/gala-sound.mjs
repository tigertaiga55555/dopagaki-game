// Sound of the New Year's Eve edition: original festival music around the two artificial voices, which sing alone, without accompaniment.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { RATE, TAU, createKit, hz, noise, wavFile } from '../../shared/sound-kit.mjs'

const readWav = (file) => { const b = readFileSync(file), at = b.indexOf('data') + 8, n = (b.length - at) >> 1; if (b.readUInt32LE(24) !== RATE || b.readUInt16LE(22) !== 1) throw new Error(`${file}: ${RATE} Hz mono expected`); return Float32Array.from({ length: n }, (_, i) => b.readInt16LE(at + 2 * i) / 32768) }

export function synth(job, dir) {
  const kit = createKit(job.seconds), { length, bus, add, bell, boom, clap, hat, riser, chord, reverb, sweep, lowpassed } = kit
  const music = bus(), hits = bus(), voice = bus()
  const [, match, soloA, soloB, finish, service, search] = job.scenes.map((s) => s.at)

  // ---- Voices, slightly to their own sides of the stage
  for (const v of job.voices) {
    const x = readWav(join(dir, `${v.file}.wav`)), start = Math.round((v.at - v.lead) * RATE), pan = v.who === 'a' ? 0.12 : -0.12, gain = 0.8 * (v.gain ?? 1)
    for (let i = 0; i < x.length && start + i < length; i++) {
      const y = Math.tanh(x[i] * 1.5) * gain * Math.min(1, (x.length - i) / 2000)
      voice.dry[0][start + i] += y * (1 - Math.max(0, pan)); voice.dry[1][start + i] += y * (1 + Math.min(0, pan)); voice.wet[start + i] += y * 0.16
    }
  }

  // ---- Instruments
  const taiko = (t, gain, high = false) => { const p = sweep(high ? 210 : 128, high ? 120 : 58, 0.3), n = lowpassed(() => 1500); add(music, t, 0.7, gain, (x, q) => Math.sin(TAU * p(q)) * Math.exp(-x * (high ? 11 : 6.5)) + 0.9 * n(q) * Math.exp(-x * 38), { send: 0.3 }) }
  const woods = (t, gain) => add(hits, t, 0.25, gain, (x) => (Math.sin(TAU * 1180 * x) + 0.7 * Math.sin(TAU * 1790 * x) + 0.4 * Math.sin(TAU * 2950 * x)) * Math.exp(-x * 42), { send: 0.7 }) // wooden clappers
  const cymbal = (t, gain, seconds = 2.2) => { let low = 0; add(hits, t, seconds, gain, (x) => { const n = noise(); low += (n - low) * 0.35; return (n - low) * Math.exp(-x * 2.4) }, { send: 0.3, release: 0.3 }) }
  const koto = (t, n, gain, pan = 0) => { const f = hz(n); add(music, t, 1.2, gain, (x) => (Math.sin(TAU * f * x) + 0.55 * Math.sin(TAU * 2 * f * x) * Math.exp(-x * 5) + 0.4 * Math.sin(TAU * 3 * f * x) * Math.exp(-x * 9) + 0.25 * Math.sin(TAU * 5 * f * x) * Math.exp(-x * 16)) * Math.exp(-x * 4.2), { pan, send: 0.35 }) }
  const brass = (t, seconds, notes, gain) => notes.forEach((n, k) => { // sections of detuned saws that open up
    for (const [cents, pan] of [[-8, -0.55], [7, 0.55]]) { const f = hz(n + cents / 100); let y = 0, z = 0; add(music, t, seconds, gain, (x) => { const cut = 0.07 + 0.3 * Math.min(1, x / 0.05) * Math.exp(-x * 1.3); y += (kit.saw(f * x + k * 0.21) - y) * cut; z += (y - z) * cut * 1.4; return z * Math.min(1, x / 0.02) }, { pan, send: 0.35, release: 0.09 }) }
  })
  const bass = (t, n, seconds, gain) => { const f = hz(n); add(music, t, seconds, gain, (x) => (Math.sin(TAU * f * x) + 0.5 * Math.sin(TAU * 2 * f * x) + 0.2 * Math.sin(TAU * 3 * f * x)) * Math.exp(-x * 3), { send: 0.04 }) }
  const applause = (from, to, gain) => { let r = 11; const random = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < (to - from) * 110; i++) { const at = from + random() * (to - from), k = Math.min(1, (at - from) / 0.25) * Math.min(1, (to - at) / 1.4); let low = 0; const pitch = 0.1 + 0.25 * random(); add(hits, at, 0.05, gain * k * (0.4 + 0.6 * random()), (x) => { const n = noise(); low += (n - low) * pitch; return low * 2 * Math.exp(-x * 85) }, { pan: 1.6 * random() - 0.8, send: 0.25 }) } }
  const curtain = (t) => { riser(hits, t - 0.24, 0.26, 0.24, 500, 5000); const n = lowpassed((q) => 5200 * (1 - q) + 200); add(hits, t, 0.4, 0.2, (_, q) => n(q) * (1 - q) ** 2 * 2, { send: 0.2 }) }
  const chimes = (t, notes, gain = 0.12, gap = 0.06) => notes.forEach((n, i) => bell(hits, t + i * gap, n, gain, { pan: i % 2 ? 0.4 : -0.4 }))
  const G = [55, 62, 67, 71, 74], C = [48, 60, 64, 67, 72], D = [50, 62, 66, 69, 74], Em = [52, 59, 64, 67, 71]

  // Festival groove: 120 beats a minute, a melody of five notes, original.
  const TUNE = [[79, 1], [76, 0.5], [74, 0.5], [76, 0.5], [79, 0.5], [81, 1], [83, 0.5], [81, 0.5], [79, 0.5], [76, 0.5], [74, 1.5], [71, 0.5], [74, 0.5], [76, 1], [79, 0.5], [76, 1], [81, 1], [79, 0.5], [81, 0.5], [83, 0.5], [86, 1], [83, 0.5], [81, 0.5], [79, 1.5]]
  const groove = (from, to, gain, tune) => {
    const chords = [G, C, D, Em]
    for (let b = 0; from + b * 0.5 < to - 0.01; b++) {
      const t = from + b * 0.5, c = chords[Math.floor(b / 2) % 4]
      taiko(t, 0.5 * gain); taiko(t + 0.25, 0.2 * gain, true); if (b % 2) { clap(music, t, 0.3 * gain); taiko(t + 0.375, 0.24 * gain, true) }
      hat(music, t + 0.25, 0.16 * gain, 0.3); bass(t, c[0] - 12, 0.22, 0.3 * gain); bass(t + 0.25, c[0], 0.2, 0.2 * gain)
      if (b % 2 === 0) brass(t, 0.24, c.slice(1), 0.085 * gain); else brass(t + 0.25, 0.16, c.slice(1), 0.06 * gain)
    }
    let t = from
    for (const [n, beats] of tune) { if (t < to - 0.05) { koto(t, n, 0.21 * gain, -0.2); koto(t + 0.012, n - 12, 0.13 * gain, 0.25) } t += beats * 0.5 }
  }

  // ---- Title: clappers, drums, fanfare
  woods(0, 0.45); boom(hits, 0, 0.45, 1.1); cymbal(0, 0.15); brass(0, 0.42, G, 0.1); taiko(0, 0.5)
  boom(hits, 0.5, 0.65, 1.4); cymbal(0.5, 0.2); brass(0.5, 0.95, [55, 62, 67, 71, 74, 79], 0.1); taiko(0.5, 0.6); chimes(0.5, [79, 83, 86, 91, 95], 0.13)
  for (const [i, t] of [1, 1.17, 1.33, 1.5, 1.6, 1.7, 1.8, 1.9].entries()) taiko(t, 0.18 + 0.04 * i, i % 2 === 1)
  brass(1.5, 0.45, D, 0.08); applause(0.5, 2.6, 0.3)
  // ---- The match
  const use = job.scenes[1].marks // the service in use: touches and what they open
  curtain(match)
  if (!use) { groove(match, match + 1.2, 0.8, [[79, 0.5], [81, 0.5], [83, 0.5], [86, 0.5], [83, 0.5]])
  for (let k = 0; k < 8; k++) koto(match + 0.25 + k * 0.125, 74 + [0, 5, 7, 9][k % 4], 0.09, k % 2 ? 0.5 : -0.5)
  const both = match + 1.3
  boom(hits, both, 0.7, 1.2); cymbal(both, 0.25, 1.4); brass(both, 0.28, C, 0.13); taiko(both, 0.7)
  boom(hits, both + 0.32, 0.8, 1.2); woods(both + 0.32, 0.45); brass(both + 0.32, 0.8, D, 0.13); chimes(both + 0.4, [86, 90, 93], 0.12) } else {
    const click = (t) => { add(hits, t, 0.05, 0.5, (x) => Math.sin(TAU * 1500 * x) * Math.exp(-x * 120) + noise() * Math.exp(-x * 320), { send: 0.1 }) }
    groove(match, soloA - 0.3, 0.72, [[79, 0.5], [81, 0.5], [83, 0.5], [86, 0.5], [83, 0.5], [81, 0.5], [79, 1], [76, 0.5], [79, 0.5], [81, 1], [83, 0.5], [81, 0.5], [79, 0.5], [76, 0.5], [81, 1], [83, 0.5], [86, 1.5]])
    for (const id of ['pick', 'choose', 'start', 'sing']) click(match + use[id])
    for (let k = 0; k < 9; k++) add(hits, match + use.list + 0.2 + k * k * 0.014, 0.02, 0.2, (x) => Math.sin(TAU * 2300 * x) * Math.exp(-x * 260)) // the list runs past
    chimes(match + use.choose + 0.03, [83, 88], 0.13); chimes(match + use.start + 0.03, [79, 86], 0.12)
    const found = match + use.found; boom(hits, found, 0.6, 1.2); cymbal(found, 0.2, 1.4); brass(found, 0.5, D, 0.1); chimes(found + 0.05, [86, 90, 93, 98], 0.13)
    click(job.voices[0].at - 0.36); click(job.voices[1].at + job.voices[1].seconds - 0.12); click(finish + 0.8)
  }
  // ---- The songs: a tone when recording starts, then nothing but the voice
  const record = (t) => add(hits, t, 0.13, 0.2, (x) => Math.sin(TAU * 988 * x) * Math.exp(-x * 10), { send: 0.15 })
  curtain(soloA); record(job.voices[0].at - 0.17); curtain(soloB); record(job.voices[1].at - 0.17)
  // ---- The duet is complete: four soft chords under the shared last word, applause
  boom(hits, finish, 0.55, 1.4); cymbal(finish, 0.2, 2.4); taiko(finish, 0.45); chimes(finish + 0.02, [79, 83, 86, 91, 95, 98], 0.12, 0.05)
  const tag = job.voices[2]?.at ?? finish + 0.55
  ;[[Em, 0.27], [[45, 60, 64, 69, 72], 0.27], [D, 0.27], [G, 1.7]].forEach(([c, len], i) => { brass(tag + 0.29 * i, len, c, 0.032); bass(tag + 0.29 * i, c[0] - 12 < 36 ? c[0] : c[0] - 12, len, 0.12) })
  if (!job.voices[2]) { brass(finish, 0.5, [55, 62, 67, 71, 74, 79], 0.13); taiko(finish, 0.6); [[Em, 0.27], [[45, 60, 64, 69, 72], 0.27], [D, 0.27], [G, 1.6]].forEach(([c, len], i) => { brass(tag + 0.29 * i, len, c, 0.1); taiko(tag + 0.29 * i, 0.5, i % 2 === 1) }); applause(finish + 0.1, service + 0.5, 0.6); chimes(tag + 0.87, [83, 86, 91, 95, 98], 0.14) } // nobody sings here: the band alone
  boom(hits, finish + 1.05, 0.3, 0.9); applause(finish, service + 0.6, 0.3)
  // ---- Invitation and search
  const stop = service + (job.stop ?? 7)
  curtain(service); groove(service, stop, 0.8, TUNE)
  for (const t of [service + 0.06, service + 0.7]) { boom(hits, t, 0.35, 0.7) } chimes(service + 1.05, [83, 86, 91], 0.12); chimes(service + 1.55, [86, 91], 0.12)
  const [open, type, full, call] = job.scenes.at(-1).times.map((t) => t + search), letters = job.scenes.at(-1).tag.length
  chimes(open, [79, 86], 0.12)
  for (let i = 0; i < letters; i++) add(hits, type + ((full - type) * i) / (letters - 1), 0.035, 0.42, (x) => noise() * Math.exp(-x * 240) + 0.6 * Math.sin(TAU * 1800 * x) * Math.exp(-x * 190), { send: 0.05 })
  boom(hits, full, 0.45, 0.8); chimes(full + 0.1, [83, 86, 91], 0.14); woods(call, 0.35); chimes(call + 0.04, [86, 91, 95], 0.13)
  woods(stop, 0.35); taiko(stop, 0.8); brass(stop, 1.1, G, 0.11); chimes(stop, [79, 83, 86, 91], 0.1)
  for (const [ratio, gain, fade] of [[1, 1, 0.9], [2.01, 0.55, 1.5], [2.74, 0.4, 2.1], [3.76, 0.25, 3]]) add(hits, stop, 1.8, 0.2 * gain, (x) => Math.sin(TAU * 98 * ratio * x) * Math.exp(-x * fade), { send: 0.3, release: 0.5 }) // the bell of the year's last night

  const stereo = [0, 1].map((side) => {
    let soft = 0
    const rooms = [music, hits, voice].map((x) => reverb(x.wet, side))
    return new Float32Array(length).map((_, i) => {
      const t = i / RATE, mix = 0.8 * (music.dry[side][i] + rooms[0][i]) + 0.7 * (hits.dry[side][i] + rooms[1][i])
      soft += (Math.tanh(mix * 1.3) * 0.8 - soft) * 0.75
      return Math.tanh(soft + voice.dry[side][i] + rooms[2][i]) * Math.min(1, (job.seconds - t) / 0.5)
    })
  })
  return wavFile(stereo, 0.6)
}
