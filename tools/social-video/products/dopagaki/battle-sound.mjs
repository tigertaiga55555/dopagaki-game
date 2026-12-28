// Sound of battle.html: the game's own effects and music during the match, the synthesiser everywhere else.
import { RATE, TAU, brightLoop, closing, createKit, wavFile } from '../../shared/sound-kit.mjs'

const FPS = 30

// What the game's sound code has to play, and when: [seconds in the video, function, ...arguments].
export function battleEvents({ scenes, intro, battle, call, wait, waitFrom, gameSounds }) {
  const effects = [], music = []
  const walk = (cuts, start, visit) => {
    for (const cut of cuts) {
      visit?.(cut, start)
      cut.frames.forEach((frame, i) => {
        const at = start + i / FPS
        for (const sound of gameSounds[frame] ?? []) effects.push([at, ...sound])
        const tap = cut.quick ? cut.taps.indexOf(frame) : -1
        if (tap >= 0 && !gameSounds[frame]) effects.push([at, 'bonusTap', tap + 1])
      })
      start += cut.frames.length / FPS
    }
  }
  walk(intro, scenes.intro)
  walk(battle, scenes.battle, ({ frames, stage, combo = 0 }, at) => {
    const progress = (time) => music.push([time, 'setBgmProgress', stage, combo])
    if (stage === undefined) music.push([at, 'stopBgm'])
    else progress(at)
    frames.forEach((frame, i) => {
      for (const [name, ...args] of gameSounds[frame] ?? []) {
        if (name === 'gameStart') { music.push([at + i / FPS, 'startBgm']); progress(at + i / FPS) } // as in the game: with the first problem
        if (name === 'overdrive') music.push([at + i / FPS, 'setOverdriveMode', true])
        if (name === 'duck') music.push([at + i / FPS, name, ...args])
      }
    })
  })
  walk(call, scenes.call)
  effects.push([scenes.wait + (waitFrom - wait[0].frames[0]) / FPS, 'uiTap'])
  return { effects: effects.sort((a, b) => a[0] - b[0]), music }
}

export function synth({ scenes, battle, wait, waitFrom, waitTo, fps }, { game, bgm }) {
  const kit = createKit(scenes.end)
  const { length, bus, add, pluck, bell, kick, boom, clap, hat, riser, chord, reverb } = kit
  const show = bus() // up to the moment everything stops; cut dead there
  const dry = bus() // the problem and the empty matchmaking
  const bright = bus()

  // Opening: a hit, the two sides clash, the red line lands, and up into the announcement.
  boom(show, 0, 0.55); chord(show, 0, 0.95, [45, 52, 57, 60], 0.05); bell(show, 0.02, 81, 0.07)
  riser(show, 0.2, 0.3, 0.16, 400, 5000)
  boom(show, 0.5, 0.45, 0.6); clap(show, 0.5, 0.35); bell(show, 0.5, 93, 0.09); bell(show, 0.5, 98.4, 0.06)
  boom(show, 1, 0.75, 1); chord(show, 1, 0.98, [41, 53, 57, 60, 65], 0.06)
  riser(show, 1.4, 0.6, 0.24, 300, 7000)

  // Announcement: a driving beat, one step up with the second line, a breath before the match.
  const beat = (scenes.battle - scenes.intro) / 8
  boom(show, scenes.intro, 0.55, 0.9)
  for (let b = 0; b < 8; b++) {
    const t = scenes.intro + b * beat, notes = b < 4 ? [57, 60, 64, 69] : [53, 60, 65, 69]
    if (b < 7) kick(show, t, 0.44)
    if (b % 2 && b < 7) clap(show, t, 0.2)
    hat(show, t + beat / 2, 0.12, 0.3)
    if (b % 4 === 0) chord(show, t, beat * 3.9, notes.map((n) => n - (n === notes[0] ? 12 : 0)), 0.05)
    for (let i = 0; i < 4; i++) pluck(show, t + (i * beat) / 4, notes[(i + b) % 4] + 12, 0.07 + 0.006 * b, { pan: i % 2 ? 0.4 : -0.4 })
  }
  ;[81, 84, 88, 93].forEach((note, i) => bell(show, 3.1 + i * 0.05, note, 0.09, { pan: i % 2 ? 0.5 : -0.5 }))
  riser(show, scenes.battle - 0.8, 0.8, 0.26, 300, 8000)

  // Match: only a push at each cut and the final win; everything else comes from the game.
  boom(show, scenes.battle + 7 / fps, 0.5, 0.8)
  let start = scenes.battle
  battle.forEach(({ frames }, i) => {
    if (i) riser(show, start - 0.12, 0.12, 0.12, 900, 6000)
    if (i === battle.length - 1) {
      boom(show, start, 0.75, 1.2)
      chord(show, start, 1.2, [50, 57, 62, 66, 69, 74], 0.075, 0.4)
      ;[74, 78, 81, 86, 90].forEach((note, k) => bell(show, start + k * 0.07, note, 0.12, { pan: k % 2 ? 0.5 : -0.5 }))
    }
    start += frames.length / fps
  })

  // The problem: two dull thuds in the silence.
  boom(dry, 17.5, 0.12, 0.4); boom(dry, 18.2, 0.16, 0.5)
  // Matchmaking: one dry tick for every second really waited, a flat note for the result, then the diagnosis.
  let second = 0
  wait[0].frames.forEach((frame, i) => {
    const passed = Math.floor((frame - waitFrom) / fps)
    if (frame >= waitTo || passed <= second) return
    second = passed
    add(dry, scenes.wait + i / fps, 0.05, 0.24, (x) => Math.sin(TAU * (passed % 2 ? 640 : 820) * x) * Math.exp(-x * 80), { send: 0 })
  })
  const found = scenes.wait + wait[0].frames.indexOf(waitTo) / fps
  pluck(dry, found, 52, 0.22, { send: 0.05 }); pluck(dry, found + 0.16, 47, 0.24, { send: 0.05 })
  boom(dry, scenes.shortage + 0.2, 0.62, 0.45); pluck(dry, scenes.shortage + 0.2, 40, 0.3, { send: 0 })

  const loop = { from: scenes.call, beat: (scenes.outro - scenes.call) / 10, outro: scenes.outro, end: scenes.end }
  brightLoop(kit, bright, loop)
  boom(bright, scenes.install + 0.12, 0.6, 0.9)
  ;[74, 78, 81, 86, 90].forEach((note, i) => bell(bright, scenes.install + 0.12 + i * 0.05, note, 0.1, { pan: i % 2 ? 0.5 : -0.5 }))
  closing(kit, bright, loop)

  const gate = (t, from, to, soft = 0.008) => Math.min(1, Math.max(0, Math.min((t - from) / 0.002, (to - t) / soft)))
  const stereo = [0, 1].map((side) => {
    const rooms = [show, dry, bright].map((x) => reverb(x.wet, side))
    return new Float32Array(length).map((_, i) => {
      const t = i / RATE
      const play = t < scenes.problem ? 1 : 0
      const effect = game[side][i] * (t >= scenes.call ? 0.8 : 3.4)
      const a = (0.78 * (show.dry[side][i] + rooms[0][i]) + (play && bgm[side][i] * 3.2)) * gate(t, -1, scenes.problem)
      const b = (dry.dry[side][i] + rooms[1][i]) * gate(t, scenes.problem + 0.1, scenes.shortage) + (dry.dry[side][i] + rooms[1][i]) * gate(t, scenes.shortage + 0.18, scenes.call - 0.24, 0.1)
      const c = 0.8 * (bright.dry[side][i] + rooms[2][i]) * gate(t, scenes.call - 0.22, scenes.end + 1) * Math.min(1, (scenes.end - t) / 0.5)
      const own = effect * (gate(t, -1, scenes.problem) + gate(t, scenes.wait, scenes.shortage) + gate(t, scenes.call, scenes.outro))
      return Math.tanh((a + b + c + own) * 1.25)
    })
  })
  return wavFile(stereo, 0.74)
}
