// The ballpark every short of this product sounds like: crowd, bat and glove, brass, drums of the stands, and the final mix.
import { RATE, TAU, noise, wavFile } from '../../shared/sound-kit.mjs'

// mood: how loud and bright the crowd is, as points [seconds, level, brightness] in ascending order.
export function stadium({ length, add, bell, kick, clap, hat, chord }, show, mood) {
  const crowd = [0, 1].map((side) => {
    const out = new Float32Array(length)
    let a = 0, b = 0, c = 0, k = 0, slow = 0
    for (let i = 0; i < length; i++) {
      const t = i / RATE
      while (k < mood.length - 2 && t >= mood[k + 1][0]) k++
      const [t0, l0, b0] = mood[k], [t1, l1, b1] = mood[k + 1], p = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))
      const level = l0 + (l1 - l0) * p, tone = b0 + (b1 - b0) * p
      if (i % 64 === 0) slow += (noise() - slow) * 0.02
      const x = noise(), cut = (TAU * (380 + 2100 * tone)) / RATE
      a += (x - a) * cut; b += (a - b) * cut; c += (b - c) * 0.045 // band between about 300 Hz and the moving upper edge
      out[i] = (b - c) * level * (1 + slow * 2.2 + 0.1 * Math.sin(TAU * (0.7 + side * 0.13) * t)) * 0.55
    }
    return out
  })

  const bat = (at, gain = 0.75) => {
    add(show, at, 0.09, gain, (t) => noise() * Math.exp(-t * 90) + 0.8 * Math.sin(TAU * 1450 * t) * Math.exp(-t * 60) + 0.5 * Math.sin(TAU * 2900 * t) * Math.exp(-t * 85), { send: 0.4 })
    kick(show, at, gain * 0.4)
  }
  const glove = (at, gain = 0.5) => add(show, at, 0.12, gain, (t) => Math.sin(TAU * 210 * t) * Math.exp(-t * 45) + 0.7 * noise() * Math.exp(-t * 110), { send: 0.3 })
  const brass = (at, length, notes, gain) => { chord(show, at, length, notes, gain, 0.35); chord(show, at, length, notes.map((n) => n - 12), gain * 0.5, 0.2) }
  const taiko = (at, gain) => { kick(show, at, gain); add(show, at, 0.12, gain * 0.25, (t) => noise() * Math.exp(-t * 55), { send: 0.2 }) }
  // A drum pattern in the stands while the ball is in play; silence while the coach decides.
  const drums = (from, to, gain) => { for (let k = 0, at = from; at < to - 0.05; k++, at = from + k * 0.2) if ([1, 0, 1, 0, 1, 1, 1, 0][k % 8]) { taiko(at, gain); if (k % 8 > 3) clap(show, at, gain * 0.3) } }
  const heart = (from, to) => {
    for (let at = from + 0.12; at < to - 0.12; at += 0.42) { add(show, at, 0.2, 0.62, (t) => Math.sin(TAU * 58 * t) * Math.exp(-t * 15), { send: 0.05 }); add(show, at + 0.14, 0.18, 0.4, (t) => Math.sin(TAU * 52 * t) * Math.exp(-t * 17), { send: 0.05 }) }
    for (let at = from + 0.1; at < to - 0.08; at += 0.21) hat(show, at, 0.16, 0)
    bell(show, from, 81, 0.1)
  }
  return { crowd, bat, glove, brass, taiko, drums, heart }
}

// show, bright: the two buses; music: level of the bright one over time.
export function mixdown({ length, reverb }, { show, bright, crowd, music, seconds }) {
  const stereo = [0, 1].map((side) => {
    let soft = 0 // rounds off the noise above about 8 kHz, which would overshoot after AAC compression
    const rooms = [show, bright].map((x) => reverb(x.wet, side))
    return new Float32Array(length).map((_, i) => {
      const t = i / RATE
      const mix = show.dry[side][i] + rooms[0][i] + 0.85 * (bright.dry[side][i] + rooms[1][i]) * music(t) + crowd[side][i]
      soft += (Math.tanh(mix * 1.35) - soft) * 0.68
      return soft * Math.min(1, (seconds - t) / 0.5)
    })
  })
  return wavFile(stereo, 0.63)
}
