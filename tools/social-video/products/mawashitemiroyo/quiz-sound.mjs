// Sound of the quiz shorts: stadium during the play, a clear 3-2-1, silence before the call, then the crowd.
import { TAU, brightLoop, closing, createKit, noise } from '../../shared/sound-kit.mjs'
import { mixdown, stadium } from './stadium.mjs'

export function synth({ cuts, questions, seconds, fps, query }) {
  const kit = createKit(seconds)
  const { bus, add, pluck, bell, boom, clap, riser } = kit
  const show = bus(), bright = bus()
  const start = (c) => c.start / fps, end = (c) => (c.start + c.count) / fps
  const seen = (c, frame) => (c.start + frame - c.from) / fps // when a recording frame is on screen
  const by = Object.fromEntries(cuts.map((c) => [c.id, c]))
  const of = (scene) => cuts.filter((c) => c.scene === scene)
  const plays = of('play'), holds = of('hold'), reals = of('real')
  const rule = start(by.rule), tally = start(by.tally), lead = start(of('lead')[0]), outro = start(by.outro)

  const mood = [[0, 0.2, 0.4], [0.1, 0.65, 0.75], [rule - 0.1, 0.4, 0.5], [rule + 0.2, 0.22, 0.4]]
  plays.forEach((play, i) => {
    const hold = holds[i], real = reals[i], call = seen(real, real.stamp), safe = questions[i].answer === 'GO', last = i === plays.length - 1
    mood.push([start(play), 0.3, 0.5], [start(play) + 0.3, 0.42, 0.6], [start(hold) - 0.05, last ? 0.95 : 0.8, 0.85], [start(hold) + 0.12, 0.12, 0.25], [end(hold) - 0.05, last ? 0.2 : 0.14, 0.3],
      [start(real) + 0.3, 0.6, 0.65], [call - 0.35, last ? 1.1 : 0.95, 0.9], [call - 0.06, 0.3, 0.5],
      ...(safe ? [[call + 0.08, 1.5, 1], [call + 0.8, 1.1, 0.85], [end(real) - 0.02, 0.5, 0.6]] : [[call + 0.08, last ? 1.35 : 1.1, 0.6], [call + 0.8, 0.7, 0.4], [end(real) - 0.02, 0.3, 0.35]]))
  })
  mood.push([tally + 0.1, 0.3, 0.5], [outro, 0.25, 0.5], [outro + 0.5, 0.3, 0.6], [seconds - 0.8, 0.2, 0.5], [seconds, 0, 0.4])
  const { crowd, bat, glove, brass, taiko, drums, heart } = stadium(kit, show, mood)

  // Title: two hits.
  boom(show, 0, 0.6, 1); brass(0, 0.5, [57, 62, 65, 69], 0.09)
  for (const [at, g] of [[0.4, 0.42], [0.53, 0.42], [0.66, 0.5]]) taiko(at, g)
  boom(show, 0.8, 0.55, 0.9); brass(0.8, 0.75, [62, 65, 69, 74], 0.09)
  riser(show, rule - 0.35, 0.35, 0.3, 400, 6500)
  // Rule: one short call per line.
  ;[[0, 62], [0.12, 66], [0.5, 69], [0.85, 74]].forEach(([d, n]) => { taiko(rule + d, 0.42); brass(rule + d, d < 0.2 ? 0.14 : 0.28, [n, n + 4, n + 7], 0.07) })
  bell(show, rule + 0.5, 86, 0.13); bell(show, rule + 0.85, 81, 0.13)

  plays.forEach((play, i) => {
    const hold = holds[i], real = reals[i], call = seen(real, real.stamp), safe = questions[i].answer === 'GO', last = i === plays.length - 1
    riser(show, start(play) - 0.22, 0.22, 0.2, 500, 8000)
    boom(show, start(play), last ? 0.6 : 0.4, 0.5); if (last) brass(start(play), 0.6, [57, 60, 64, 69], 0.085)
    bat(seen(play, play.ball)); drums(start(play) + 0.3, start(hold) - 0.05, last ? 0.4 : 0.34)
    glove(start(hold) - 0.02, 0.45)
    heart(start(hold), end(hold))
    // The countdown: the same beep three times, a long one when time is up.
    const beep = (at, length, f, gain) => add(show, at, length, gain, (t) => (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * 2 * f * t)) * Math.exp(-t * (1.6 / length)), { send: 0.18, release: 0.02 })
    for (let k = 0; k < Math.round(hold.count / fps); k++) { beep(start(hold) + k, 0.2, last ? 880 : 784, 0.3); taiko(start(hold) + k, last ? 0.62 : 0.45); if (last) taiko(start(hold) + k + 0.5, 0.4) }
    beep(end(hold), 0.42, last ? 1760 : 1568, 0.26)
    if (last) riser(show, end(hold) - 1, 0.98, 0.22, 200, 5000)
    // The throw and the call.
    drums(start(real) + 0.2, call - 0.35, 0.42); glove(seen(real, real.throw), 0.3)
    riser(show, call - 0.8, 0.74, 0.3, 300, 7000); glove(call - 0.04, 0.55)
    boom(show, call, 0.62, 1)
    if (safe) {
      brass(call, 1, [62, 66, 69, 74, 78], 0.085)
      ;[74, 78, 81, 86, 90].forEach((n, k) => bell(show, call + k * 0.06, n, 0.12, { pan: k % 2 ? 0.5 : -0.5 }))
    } else {
      brass(call, 0.2, [57, 64, 69], 0.09); brass(call + 0.2, 0.75, [55, 62, 67, 71], 0.09); clap(show, call, 0.4)
    }
    for (const [k, n] of [81, 86, 90].entries()) bell(show, call + 0.3 + k * 0.07, n, 0.14) // "the answer is"
  })

  // Bright music from the viewer's own score on.
  riser(show, tally - 0.25, 0.25, 0.22, 500, 8000)
  brightLoop(kit, bright, { from: tally, beat: 0.4, outro, end: outro + 1.5 })
  ;[0, 1, 2, 3].forEach((k) => pluck(bright, tally + 0.55 + 0.1 * k, 74 + [0, 4, 7, 12][k], 0.15))
  bell(bright, tally + 1.05, 86, 0.14)
  for (const c of of('lead')) clap(bright, start(c), 0.22)
  bell(bright, lead + 1, 90, 0.16)
  riser(show, outro - 0.35, 0.35, 0.3, 400, 6500)
  const last = { from: outro, beat: 0.45, outro, end: seconds }
  brightLoop(kit, bright, last); closing(kit, bright, last)
  for (const [d, n] of [[0.15, 74], [0.25, 69], [1.85, 86]]) pluck(bright, outro + d, n, 0.12)
  for (let i = 1; i <= query.length; i++) add(show, outro + 0.55 + (0.65 * i) / query.length, 0.03, 0.3, (t) => noise() * Math.exp(-t * 260) + 0.6 * Math.sin(TAU * 1900 * t) * Math.exp(-t * 200), { send: 0.05 }) // keys

  return mixdown(kit, { show, bright, crowd, music: () => 1, seconds })
}
