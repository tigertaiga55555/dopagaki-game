// Sound of the coach shorts. The game itself has none, so everything here is made for the video: a crowd, bat and glove, drums and brass.
import { RATE, TAU, brightLoop, closing, createKit, hz, noise, wavFile } from '../../shared/sound-kit.mjs'

export function synth({ cuts, seconds, fps, query }) {
  const kit = createKit(seconds)
  const { length, bus, add, pluck, bell, kick, boom, clap, hat, riser, chord, reverb } = kit
  const show = bus(), bright = bus()
  const by = Object.fromEntries(cuts.map((c) => [c.id, c]))
  const start = (id) => by[id].start / fps
  const end = (id) => (by[id].start + by[id].count) / fps
  const seen = (id, frame) => (by[id].start + frame - by[id].from) / fps // when a recording frame is on screen

  // The crowd: filtered noise whose loudness and brightness follow these points [seconds, level, brightness].
  const mood = [[0, 0.1, 0.3], [0.1, 0.55, 0.7], [1.6, 0.32, 0.5], [start('shout'), 0.42, 0.5], [start('shout') + 1.5, 0.4, 0.4], [start('shout') + 1.7, 0.06, 0.2], [start('title'), 0.2, 0.4], [end('title'), 0.3, 0.5]]
  for (const q of ['q1', 'q3']) {
    const go = by[q + 'go'], stamp = seen(q + 'go', go.stamp), hold = start(q + 'hold')
    mood.push([start(q) + 0.15, 0.3, 0.5], [hold - 0.05, 0.75, 0.8], [hold + 0.1, 0.1, 0.25], [start(q + 'go') - 0.05, 0.12, 0.3], [start(q + 'go') + 0.25, 0.6, 0.65], [stamp - 0.35, 0.95, 0.9], [stamp - 0.06, 0.35, 0.5])
    mood.push(...(go.cheer ? [[stamp + 0.08, 1.5, 1], [stamp + 1, 1.1, 0.85], [end(q + 'go'), 0.6, 0.6]] : [[stamp + 0.1, 0.85, 0.34], [stamp + 0.9, 0.3, 0.16], [end(q + 'go'), 0.12, 0.2]]))
  }
  mood.push([start('fact1') + 0.2, 0.25, 0.5], [start('q5'), 0.25, 0.5], [start('q5hold') - 0.05, 0.75, 0.8], [start('q5hold') + 0.1, 0.1, 0.25], [end('q5hold') - 0.3, 0.14, 0.3], [end('q5hold'), 0.5, 0.7], [start('outro') + 0.5, 0.3, 0.6], [seconds - 0.8, 0.2, 0.5], [seconds, 0, 0.4])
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

  // Opening: a hit, a drum run, two more hits with the headline.
  boom(show, 0, 0.55, 0.9); brass(0, 0.5, [62, 66, 69, 74], 0.085)
  for (const [at, g] of [[0.45, 0.4], [0.6, 0.4], [0.75, 0.5]]) taiko(at, g)
  boom(show, 0.9, 0.5, 0.8); brass(0.9, 0.7, [67, 71, 74, 79], 0.085)
  riser(show, 1.55, 0.45, 0.3, 400, 6500)
  // The shouts at the TV, then a dry stop.
  by.shout.at.forEach((f, i) => { const at = start('shout') + f / fps; boom(show, at, 0.42, 0.5); clap(show, at, 0.4); brass(at, 0.28, i ? [61, 64, 67, 70] : [60, 63, 66, 69], 0.08) })
  pluck(show, start('shout') + by.shout.turn / fps, 50, 0.24); pluck(show, start('shout') + by.shout.turn / fps + 0.14, 45, 0.22)
  // Appointed as coach: a short fanfare and the tap on the button.
  ;[[0, 62], [0.17, 66], [0.34, 69], [0.6, 74]].forEach(([d, n], i) => { brass(start('title') + d, i === 3 ? 0.8 : 0.16, [n, n + 4, n + 7], 0.07); taiko(start('title') + d, 0.4) })
  bell(show, end('title') - 0.02, 86, 0.18)

  // A drum pattern in the stands while the ball is in play; silence while the coach decides.
  const drums = (from, to, gain) => { for (let k = 0, at = from; at < to - 0.05; k++, at = from + k * 0.2) if ([1, 0, 1, 0, 1, 1, 1, 0][k % 8]) { taiko(at, gain); if (k % 8 > 3) clap(show, at, gain * 0.3) } }
  const heart = (id) => {
    for (let at = start(id) + 0.12; at < end(id) - 0.12; at += 0.42) { add(show, at, 0.2, 0.62, (t) => Math.sin(TAU * 58 * t) * Math.exp(-t * 15), { send: 0.05 }); add(show, at + 0.14, 0.18, 0.4, (t) => Math.sin(TAU * 52 * t) * Math.exp(-t * 17), { send: 0.05 }) }
    for (let at = start(id) + 0.1; at < end(id) - 0.08; at += 0.21) hat(show, at, 0.16, 0)
    bell(show, start(id), 81, 0.1)
  }
  riser(show, start('q1') - 0.3, 0.3, 0.2, 500, 8000)
  bat(seen('q1', by.q1.ball)); drums(start('q1') + 0.2, start('q1hold'), 0.34); heart('q1hold')
  drums(start('q3') + 0.1, start('q3hold'), 0.34); glove(start('q3hold') - 0.06); heart('q3hold')
  for (const q of ['q1go', 'q3go']) {
    const go = by[q], stamp = seen(q, go.stamp), from = start(q)
    boom(show, from, 0.5, 0.6); brass(from, 0.4, [62, 69, 74], 0.08)
    drums(from + 0.2, stamp - 0.3, 0.42)
    glove(seen(q, go.throw), 0.3)
    riser(show, stamp - 0.8, 0.74, 0.3, 300, 7000)
    glove(stamp - 0.04, 0.55)
    const pop = from + go.popAt / fps
    if (go.cheer) {
      boom(show, stamp, 0.6, 1); brass(stamp, 1.1, [62, 66, 69, 74, 78], 0.085)
      ;[74, 78, 81, 86, 90].forEach((n, i) => bell(show, stamp + i * 0.06, n, 0.12, { pan: i % 2 ? 0.5 : -0.5 }))
      ;[81, 86, 90].forEach((n, i) => bell(show, pop + i * 0.08, n, 0.15))
    } else {
      boom(show, stamp, 0.6, 0.8); brass(stamp, 0.5, [57, 60, 63], 0.08)
      ;[62, 61, 60, 59].forEach((n, i) => { const f = hz(n - 12); add(show, pop + i * 0.17, i === 3 ? 0.42 : 0.16, 0.16, (t) => Math.tanh(2.2 * Math.sin(TAU * f * t * (1 + 0.004 * Math.sin(TAU * 6 * t)))), { send: 0.25 }) })
    }
  }
  drums(start('q5') + 0.05, start('q5hold'), 0.38); heart('q5hold')
  riser(show, start('outro') - 0.35, 0.35, 0.3, 400, 6500)

  // Bright music under the facts, and again for the closing screen.
  brightLoop(kit, bright, { from: start('fact1'), beat: 0.4, outro: start('q5'), end: start('q5') + 1.5 })
  const last = { from: start('outro'), beat: 0.45, outro: start('outro'), end: seconds }
  brightLoop(kit, bright, last); closing(kit, bright, last)
  for (const [d, n] of [[0.15, 74], [0.25, 69], [query ? 1.85 : 1.3, 86]]) pluck(bright, start('outro') + d, n, 0.12)
  if (query) for (let i = 1; i <= query.length; i++) add(show, start('outro') + 0.55 + (0.65 * i) / query.length, 0.03, 0.3, (t) => noise() * Math.exp(-t * 260) + 0.6 * Math.sin(TAU * 1900 * t) * Math.exp(-t * 200), { send: 0.05 }) // keys

  const music = (t) => (t < start('q5') ? 1 : t < start('outro') - 0.24 ? Math.max(0, 1 - (t - start('q5')) / 0.15) : 1)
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
