// Synthesiser for the shorts: voices, a small room and the WAV writer. Everything is generated here, no samples.
export const RATE = 44100
export const TAU = Math.PI * 2
export const hz = (note) => 440 * 2 ** ((note - 69) / 12) // MIDI note number
let seed = 1
export const noise = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1

export function createKit(seconds) {
  const length = Math.round(seconds * RATE)
  const bus = () => ({ dry: [new Float32Array(length), new Float32Array(length)], wet: new Float32Array(length) })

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

  return { length, bus, add, sweep, saw, lowpassed, pluck, bell, kick, boom, clap, hat, riser, chord, ticks, reverb }
}

// Music of the bright advertising part: a four-chord loop, lighter once the closing screen is on.
const lastBeat = ({ from, beat, end }) => Math.floor((end - 1.5 - from) / beat)
export function brightLoop({ add, pluck, bell, kick, boom, clap, hat, riser, chord }, to, { from, beat, outro, end }) {
  const loop = [[50, 62, 66, 69, 74], [57, 61, 64, 69, 73], [47, 62, 66, 71, 74], [55, 62, 67, 71, 74]]
  const beats = Math.round((outro - from) / beat)
  riser(to, from - 0.22, 0.22, 0.3, 600, 9000)
  boom(to, from, 0.6, 0.9)
  ;[74, 78, 81, 86].forEach((note, i) => bell(to, from + i * 0.06, note, 0.1, { pan: i % 2 ? 0.5 : -0.5 }))
  for (let b = 0; b < lastBeat({ from, beat, end }); b++) {
    const t = from + b * beat, notes = loop[Math.floor(b / 4) % 4], light = b >= beats
    if (b % 4 === 0) chord(to, t, beat * 3.95, notes.slice(1), light ? 0.042 : 0.05, 0.3)
    kick(to, t, light ? 0.36 : 0.46)
    if (b % 2) clap(to, t, light ? 0.15 : 0.22)
    hat(to, t + beat / 2, 0.13, 0.3)
    const f = hz(notes[0] - 12)
    for (const off of [0, 0.5]) add(to, t + off * beat, beat * 0.42, 0.17, (x) => (Math.sin(TAU * f * x) + 0.35 * Math.sin(TAU * 2 * f * x)) * Math.exp(-x * 4), { send: 0.03 })
    for (let i = 0; i < 4; i++) pluck(to, t + i * beat / 4, notes[1 + ((b * 4 + i) * 3) % 4] + 12, light ? 0.05 : 0.075, { pan: i % 2 ? 0.45 : -0.45 })
  }
}
// Closing screen: a hit, the search bar being typed in, a chime for the last request, a final chord where the loop ends.
export function closing({ pluck, bell, boom, chord }, to, { from, beat, outro, end }) {
  boom(to, outro, 0.55, 0.9); bell(to, outro, 86, 0.12); bell(to, outro + 0.08, 93, 0.1)
  for (const [at, note] of [[0.15, 74], [0.4, 78], [0.65, 81]]) pluck(to, outro + at, note, 0.16)
  bell(to, outro + 1, 86, 0.15); bell(to, outro + 1.09, 90, 0.13); bell(to, outro + 1.18, 93, 0.12)
  const stop = from + lastBeat({ from, beat, end }) * beat
  boom(to, stop, 0.35, 0.8); chord(to, stop, 1.3, [50, 57, 62, 66, 69, 74], 0.06, 0.45)
  ;[74, 78, 81, 86].forEach((note, i) => bell(to, stop + i * 0.07, note, 0.09))
}

// 16-bit WAV file of two channels, scaled so that the loudest sample reaches "peak".
export function wavFile(stereo, peak) {
  const length = stereo[0].length
  const top = Math.max(...stereo.map((x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)))
  const wav = Buffer.alloc(44 + length * 4)
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + length * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 4, 28)
  wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(length * 4, 40)
  for (let i = 0; i < length; i++) for (const side of [0, 1]) wav.writeInt16LE(Math.round((stereo[side][i] / top) * peak * 32767), 44 + i * 4 + side * 2)
  return wav
}
