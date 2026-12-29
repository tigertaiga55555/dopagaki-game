// Sound of the coach shorts. The game itself has none, so everything here is made for the video: a crowd, bat and glove, drums and brass.
import { TAU, brightLoop, closing, createKit, hz, noise } from '../../shared/sound-kit.mjs'
import { mixdown, stadium } from './stadium.mjs'

export function synth({ cuts, seconds, fps, query }) {
  const kit = createKit(seconds)
  const { bus, add, pluck, bell, boom, clap, riser } = kit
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
  const { crowd, bat, glove, brass, taiko, drums, heart } = stadium(kit, show, mood)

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

  riser(show, start('q1') - 0.3, 0.3, 0.2, 500, 8000)
  bat(seen('q1', by.q1.ball)); drums(start('q1') + 0.2, start('q1hold'), 0.34); heart(start('q1hold'), end('q1hold'))
  drums(start('q3') + 0.1, start('q3hold'), 0.34); glove(start('q3hold') - 0.06); heart(start('q3hold'), end('q3hold'))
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
  drums(start('q5') + 0.05, start('q5hold'), 0.38); heart(start('q5hold'), end('q5hold'))
  riser(show, start('outro') - 0.35, 0.35, 0.3, 400, 6500)

  // Bright music under the facts, and again for the closing screen.
  brightLoop(kit, bright, { from: start('fact1'), beat: 0.4, outro: start('q5'), end: start('q5') + 1.5 })
  const last = { from: start('outro'), beat: 0.45, outro: start('outro'), end: seconds }
  brightLoop(kit, bright, last); closing(kit, bright, last)
  for (const [d, n] of [[0.15, 74], [0.25, 69], [query ? 1.85 : 1.3, 86]]) pluck(bright, start('outro') + d, n, 0.12)
  if (query) for (let i = 1; i <= query.length; i++) add(show, start('outro') + 0.55 + (0.65 * i) / query.length, 0.03, 0.3, (t) => noise() * Math.exp(-t * 260) + 0.6 * Math.sin(TAU * 1900 * t) * Math.exp(-t * 200), { send: 0.05 }) // keys

  const music = (t) => (t < start('q5') ? 1 : t < start('outro') - 0.24 ? Math.max(0, 1 - (t - start('q5')) / 0.15) : 1)
  return mixdown(kit, { show, bright, crowd, music, seconds })
}
