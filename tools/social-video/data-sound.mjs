// Self-made sound for data.html: everything is synthesised here, on the same schedule as the picture.
const RATE = 44100
const TAU = Math.PI * 2
const hz = (note) => 440 * 2 ** ((note - 69) / 12) // MIDI note number
let seed = 1
const noise = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1

export function synth({ points, scenes, game, fps = 30 }) {
  const length = Math.round(scenes.end * RATE)
  const bus = () => ({ dry: [new Float32Array(length), new Float32Array(length)], wet: new Float32Array(length) })
  const rise = bus() // up to the crash; cut dead there
  const fall = bus()
  const bright = bus() // advertising version only: app, download count, gameplay, closing screen
  const quiet = scenes.app ?? scenes.ending // the chart part has faded out by then

  // f(time, progress) returns one sample; every voice gets short fades so nothing clicks.
  const add = (to, at, seconds, gain, f, { pan = 0, send = 0.2, release = 0.02 } = {}) => {
    const start = Math.round(at * RATE), n = Math.round(seconds * RATE)
    for (let i = 0; i < n && start + i < length; i++) {
      const t = i / RATE
      const s = f(t, i / n) * gain * Math.min(1, t / 0.003) * Math.min(1, (seconds - t) / release)
      to.dry[0][start + i] += s * (1 - Math.max(0, pan))
      to.dry[1][start + i] += s * (1 + Math.min(0, pan))
      to.wet[start + i] += s * send
    }
  }
  const sweep = (from, to, curve = 1) => { let phase = 0; return (p) => (phase += (from * (to / from) ** (p ** curve)) / RATE) }
  const saw = (x) => 2 * (x - Math.floor(x + 0.5))
  const lowpassed = (cutoff) => { let y = 0; return (p) => (y += (noise() - y) * Math.min(1, (TAU * cutoff(p)) / RATE)) }

  const pluck = (to, at, note, gain, opts = {}) => { // marimba-like
    const f = hz(note)
    add(to, at, 1.1, gain, (t) => Math.sin(TAU * f * t) * Math.exp(-t * 5) + 0.35 * Math.sin(TAU * f * 4 * t) * Math.exp(-t * 16), { send: 0.45, ...opts })
  }
  const bell = (to, at, note, gain, opts = {}) => {
    const f = hz(note)
    add(to, at, 1.6, gain, (t) => (Math.sin(TAU * f * t + 1.6 * Math.exp(-t * 6) * Math.sin(TAU * f * 3.01 * t))) * Math.exp(-t * 3.4), { send: 0.5, ...opts })
  }
  const kick = (to, at, gain) => { const p = sweep(150, 44, 0.35); add(to, at, 0.32, gain, (t, q) => Math.sin(TAU * p(q)) * Math.exp(-t * 9), { send: 0.02 }) }
  const boom = (to, at, gain, seconds = 1.3) => {
    const p = sweep(105, 34, 0.4), n = lowpassed((q) => 2600 * (1 - q) ** 3 + 60)
    add(to, at, seconds, gain, (t, q) => Math.sin(TAU * p(q)) * Math.exp(-t * 3.2) + 0.9 * n(q) * Math.exp(-t * 7), { send: 0.25 })
  }
  const clap = (to, at, gain) => { let low = 0; add(to, at, 0.16, gain, (t) => { const x = noise(); low += (x - low) * 0.14; return (x - low) * Math.exp(-t * 26) }, { send: 0.3 }) }
  const hat = (to, at, gain, pan) => { let low = 0; add(to, at, 0.05, gain, (t) => { const x = noise(); low += (x - low) * 0.5; return (x - low) * Math.exp(-t * 70) }, { send: 0.05, pan }) }
  const riser = (to, at, seconds, gain, from = 300, high = 7000) => {
    const n = lowpassed((q) => from * (high / from) ** q)
    add(to, at, seconds, gain, (_, q) => n(q) * q * q * 2, { send: 0.2, release: 0.01 })
  }
  const chord = (to, at, seconds, notes, gain, send = 0.3) => notes.forEach((note, k) => {
    for (const [cents, pan] of [[-7, -0.6], [6, 0.6], [0, 0]]) {
      const f = hz(note + cents / 100)
      let y = 0
      add(to, at, seconds, gain, (t) => (y += (saw(f * t + k * 0.13) - y) * 0.22) * Math.exp(-t * 1.6), { pan, send, release: 0.06 })
    }
  })
  // Ticks while a figure is running, following its direction.
  const ticks = (to, { at, count }, from, high, gain) => {
    const n = Math.max(4, Math.round(count / 0.05))
    for (let i = 0; i < n; i++) {
      const f = from * (high / from) ** (i / (n - 1))
      add(to, at + (i * count) / n, 0.04, gain, (t) => Math.sin(TAU * f * t) * Math.exp(-t * 75), { pan: i % 2 ? 0.25 : -0.25, send: 0.12 })
    }
  }

  const peakIndex = points.reduce((best, p, i) => (p.users > points[best].users ? i : best), 0)
  const peak = points[peakIndex], crash = points[peakIndex + 1]
  const land = peak.at + peak.count

  // Opening: a hit with a dark chord, then an inhale into the first day.
  boom(rise, 0, 0.55)
  chord(rise, 0, 1.7, [50, 57, 62, 65], 0.05)
  bell(rise, 0.02, 86, 0.09); bell(rise, 0.5, 81, 0.05); bell(rise, 1, 77, 0.04)
  riser(rise, 1.3, 0.68, 0.16, 200, 3000)

  // Day 1: almost nothing.
  ticks(rise, points[0], 700, 900, 0.05)
  pluck(rise, points[0].at + points[0].count, 69, 0.2)
  for (const early of [1, 0.5]) hat(rise, points[1].at - early, 0.07, 0)

  // Day 2: beat and rising notes start.
  const second = points[1]
  ticks(rise, second, 500, 2200, 0.09)
  for (let t = second.at; t < peak.at - 0.01; t += 0.5) kick(rise, t, 0.42)
  ;[62, 66, 69, 74, 78, 81, 86, 90].forEach((note, i) => pluck(rise, second.at + i * 0.1, note, 0.13, { pan: i % 2 ? 0.3 : -0.3 }))
  chord(rise, second.at + second.count, 1.1, [50, 62, 66, 69], 0.045)
  for (let i = 0; second.at + i * 0.25 < peak.at - 0.01; i++) hat(rise, second.at + i * 0.25, 0.09, i % 2 ? 0.4 : -0.4)
  riser(rise, peak.at - 1, 1, 0.2, 250, 5000)

  // Day 3: the climb, the landing, then the celebration until the crash.
  const climb = sweep(110, 1320, 1.6)
  ticks(rise, { at: peak.at, count: peak.count }, 600, 3600, 0.1)
  add(rise, peak.at, peak.count, 0.13, (_, q) => saw(climb(q)) * (0.3 + 0.7 * q), { send: 0.35, release: 0.01 })
  riser(rise, peak.at, peak.count, 0.42, 300, 11000)
  for (let i = 0; i < 12; i++) clap(rise, peak.at + peak.count * (1 - (1 - i / 12) ** 0.6), 0.06 + 0.02 * i)
  boom(rise, land, 0.85, 1.8)
  chord(rise, land, 1.9, [50, 57, 62, 66, 69, 74], 0.075, 0.45)
  ;[74, 78, 81, 86, 90, 93, 98].forEach((note, i) => bell(rise, land + 0.05 + i * 0.085, note, 0.12, { pan: i % 2 ? 0.5 : -0.5 }))
  const bars = [[55, 62, 67, 71, 74], [57, 64, 69, 73, 76]]
  const bar = (crash.at - scenes.headline) / 2
  bars.forEach((notes, i) => chord(rise, scenes.headline + i * bar, bar * 0.98, notes, 0.065, 0.35))
  for (let t = land; t < crash.at - 0.01; t += 0.5) {
    kick(rise, t, 0.5)
    hat(rise, t + 0.25, 0.13, 0.3)
    if (Math.round((t - land) * 2) % 2) clap(rise, t, 0.2)
  }
  for (let i = 0; i < 16; i++) pluck(rise, scenes.headline + i * bar / 8, [79, 83, 86, 91, 81, 85, 88, 93][(i % 4) + (i >= 8 ? 4 : 0)], 0.09, { pan: i % 2 ? 0.45 : -0.45 })
  boom(rise, scenes.headline + 0.42, 0.5, 0.8)
  riser(rise, scenes.headline - 0.35, 0.35, 0.2, 500, 6000)

  // Day 4: the music stops, a falling whistle, a dull thud, silence.
  const drop = sweep(1900, 70, 1.3)
  add(fall, crash.at, crash.count, 0.17, (_, q) => { const x = drop(q); return Math.sin(TAU * x) + 0.25 * saw(x) }, { send: 0.12, release: 0.01 })
  boom(fall, crash.at + crash.count, 0.75, 1.5)
  ticks(fall, { at: crash.at + crash.count, count: 0.16 }, 180, 90, 0.2)

  // After the peak: one falling note per figure, sparser and quieter towards the end.
  const notes = [74, 72, 70, 69, 67, 65, 62, 58, 57, 53, 50]
  points.slice(peakIndex + 2).forEach((p, i) => {
    const sampled = p.day - points[peakIndex + 1 + i].day > 1 || i > 5
    const level = 1 - i * 0.065
    if (i < 9) ticks(fall, p, sampled ? 900 : 1500, sampled ? 420 : 700, (sampled ? 0.035 : 0.07) * level)
    pluck(fall, p.at + p.count, notes[i], (i === 10 ? 0.3 : 0.27) * (i === 10 ? 1 : level), { send: 0.3 + i * 0.04 })
    if (i < 6) kick(fall, p.at + p.count, 0.26 * level)
  })
  const last = points.at(-1)
  add(fall, last.at + last.count, 1.4, 0.16, (t) => Math.sin(TAU * hz(38) * t) * Math.exp(-t * 2), { send: 0.3 })

  // Whole period: three dry hits; everything is gone before the closing words.
  const s = scenes.summary
  bell(fall, s + 0.02, 74, 0.13); boom(fall, s, 0.3, 0.7)
  const down = sweep(700, 160)
  add(fall, s + 0.4, 0.28, 0.08, (_, q) => Math.sin(TAU * down(q)), { send: 0.2 })
  pluck(fall, s + 0.7, 50, 0.3); boom(fall, s + 1.3, 0.6, 1.2)

  if (scenes.app) {
    // The app: hopeful and light. Then a held breath, a dead stop, the number in a dry thud, and silence again.
    chord(bright, scenes.app + 0.05, 1.9, [50, 57, 62, 66, 69], 0.05, 0.4)
    ;[62, 66, 69, 74].forEach((note, i) => pluck(bright, scenes.app + 0.1 + i * 0.2, note, 0.17))
    bell(bright, scenes.app + 0.78, 86, 0.12); bell(bright, scenes.app + 0.86, 90, 0.08)
    for (let t = scenes.downloads + 0.1, i = 0; t < scenes.reveal - 0.5; t += 0.25, i++) {
      add(bright, t, 0.05, 0.16, (x) => Math.sin(TAU * (i % 2 ? 620 : 820) * x) * Math.exp(-x * 80), { send: 0 })
    }
    boom(bright, scenes.reveal, 0.4, 0.28)
    pluck(bright, scenes.reveal, 45, 0.3, { send: 0 })

    // Gameplay: 20 beats of a bright four-chord loop, continued more lightly under the closing screen.
    const beat = (scenes.outro - scenes.game) / 20
    const loop = [[50, 62, 66, 69, 74], [57, 61, 64, 69, 73], [47, 62, 66, 71, 74], [55, 62, 67, 71, 74]]
    riser(bright, scenes.game - 0.22, 0.22, 0.3, 600, 9000)
    boom(bright, scenes.game, 0.6, 0.9)
    ;[74, 78, 81, 86].forEach((note, i) => bell(bright, scenes.game + i * 0.06, note, 0.1, { pan: i % 2 ? 0.5 : -0.5 }))
    const last = Math.floor((scenes.end - 1.5 - scenes.game) / beat)
    for (let b = 0; b < last; b++) {
      const t = scenes.game + b * beat, notes = loop[Math.floor(b / 4) % 4], closing = b >= 20
      if (b % 4 === 0) chord(bright, t, beat * 3.95, notes.slice(1), closing ? 0.042 : 0.05, 0.3)
      kick(bright, t, closing ? 0.36 : 0.46)
      if (b % 2) clap(bright, t, closing ? 0.15 : 0.22)
      hat(bright, t + beat / 2, 0.13, 0.3)
      const f = hz(notes[0] - 12)
      for (const off of [0, 0.5]) add(bright, t + off * beat, beat * 0.42, 0.17, (x) => (Math.sin(TAU * f * x) + 0.35 * Math.sin(TAU * 2 * f * x)) * Math.exp(-x * 4), { send: 0.03 })
      for (let i = 0; i < 4; i++) pluck(bright, t + i * beat / 4, notes[1 + ((b * 4 + i) * 3) % 4] + 12, closing ? 0.05 : 0.075, { pan: i % 2 ? 0.45 : -0.45 })
    }
    // Every tap that the game answers is heard at the frame where it answers.
    let start = scenes.game
    game.forEach(({ from, frames, taps, quick }, g) => {
      if (g) riser(bright, start - 0.12, 0.12, 0.12, 900, 6000)
      taps.forEach((frame, i) => {
        const t = start + (frame - from) / fps
        if (quick) add(bright, t, 0.07, 0.2, (x) => Math.sin(TAU * hz(74 + i) * x) * Math.exp(-x * 40), { send: 0.15 })
        else { bell(bright, t, 86, 0.1); bell(bright, t + 0.05, 93, 0.1) }
      })
      start += frames / fps
    })
    // Closing screen: a hit, the search bar being typed in, a chime for the last request, a final chord.
    const o = scenes.outro
    boom(bright, o, 0.55, 0.9); bell(bright, o, 86, 0.12); bell(bright, o + 0.08, 93, 0.1)
    for (const [at, note] of [[0.15, 74], [0.4, 78], [0.65, 81]]) pluck(bright, o + at, note, 0.16)
    bell(bright, o + 1, 86, 0.15); bell(bright, o + 1.09, 90, 0.13); bell(bright, o + 1.18, 93, 0.12)
    const end = scenes.game + last * beat
    boom(bright, end, 0.35, 0.8); chord(bright, end, 1.3, [50, 57, 62, 66, 69, 74], 0.06, 0.45)
    ;[74, 78, 81, 86].forEach((note, i) => bell(bright, end + i * 0.07, note, 0.09))
  }

  // A small room: four combs and two allpasses per side.
  const reverb = (input, side) => {
    const out = new Float32Array(length)
    for (const d of [1557, 1617, 1491, 1422]) {
      const buffer = new Float32Array(d + side * 23)
      let k = 0, low = 0
      for (let i = 0; i < length; i++) { const y = buffer[k]; low += (y - low) * 0.6; buffer[k] = input[i] + low * 0.8; out[i] += y * 0.25; if (++k === buffer.length) k = 0 }
    }
    for (const d of [556, 225]) {
      const buffer = new Float32Array(d + side * 23)
      let k = 0
      for (let i = 0; i < length; i++) { const y = buffer[k]; const x = out[i]; buffer[k] = x + y * 0.5; out[i] = y - x * 0.5; if (++k === buffer.length) k = 0 }
    }
    return out
  }
  const stereo = [0, 1].map((side) => {
    const [a, b, d] = [rise, fall, bright].map((x) => reverb(x.wet, side))
    return new Float32Array(length).map((_, i) => {
      const t = i / RATE
      const music = (rise.dry[side][i] + a[i]) * Math.min(1, Math.max(0, (crash.at - t) / 0.012))
      const rest = (fall.dry[side][i] + b[i]) * Math.min(1, Math.max(0, (quiet - 0.05 - t) / 0.35))
      let ad = 0
      if (scenes.app) {
        // Complete silence before the download count and again after it.
        const mute = Math.min(1, Math.max(0, Math.max((scenes.reveal - 0.45 - t) / 0.03, Math.min((t - scenes.reveal + 0.005) / 0.004, (scenes.reveal + 0.75 - t) / 0.3), (t - scenes.game + 0.25) / 0.01)))
        ad = 1.2 * (bright.dry[side][i] + d[i]) * mute * Math.min(1, (scenes.end - t) / 0.5)
      }
      return Math.tanh((music + rest + ad) * 1.25)
    })
  })
  const top = Math.max(...stereo.map((x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)))
  const wav = Buffer.alloc(44 + length * 4)
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + length * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 4, 28)
  wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(length * 4, 40)
  for (let i = 0; i < length; i++) for (const side of [0, 1]) wav.writeInt16LE(Math.round((stereo[side][i] / top) * 0.55 * 32767), 44 + i * 4 + side * 2)
  return wav
}
