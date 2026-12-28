// Self-made sound for data.html: everything is synthesised here, on the same schedule as the picture.
import { RATE, TAU, brightLoop, closing, createKit, hz, wavFile } from '../../shared/sound-kit.mjs'

export function synth({ points, scenes, game, fps = 30 }) {
  const kit = createKit(scenes.end)
  const { length, bus, add, sweep, saw, pluck, bell, kick, boom, clap, hat, riser, chord, ticks, reverb } = kit
  const rise = bus() // up to the crash; cut dead there
  const fall = bus()
  const bright = bus() // advertising version only: app, download count, gameplay, closing screen
  const quiet = scenes.app ?? scenes.ending // the chart part has faded out by then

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
    brightLoop(kit, bright, { from: scenes.game, beat, outro: scenes.outro, end: scenes.end })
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
    closing(kit, bright, { from: scenes.game, beat, outro: scenes.outro, end: scenes.end })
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
  return wavFile(stereo, 0.55)
}
