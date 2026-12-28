// Plays the game's own sound code (src/utils/sound.ts, bgm.ts) on a virtual clock and returns the samples, for recordings without audio.
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { DIR } from './build.mjs'
import { RATE } from '../../shared/sound-kit.mjs'

const { build } = createRequire(import.meta.url)('esbuild')
const SRC = join(DIR, '../../../../src/utils')

async function bundle() {
  const contents = `import { sfx } from './sound'
    import * as bgm from './bgm'
    import { duckAudio } from './audioContext'
    window.game = { ...sfx, ...bgm, duck: duckAudio }`
  const result = await build({ stdin: { contents, resolveDir: SRC, loader: 'ts' }, bundle: true, write: false, format: 'iife' })
  return result.outputFiles[0].text
}

// events: [seconds, function name, ...arguments]. Returns [left, right] as Float32Array.
export async function renderGameSound(browser, seconds, events) {
  const page = await browser.newPage()
  page.on('pageerror', (e) => { throw e })
  await page.goto('about:blank')
  await page.evaluate(([length, rate]) => {
    const context = new OfflineAudioContext(2, length, rate)
    let now = 0, id = 0, seed = 7
    const queue = new Map() // in order of insertion, which decides between events of the same moment
    Object.defineProperty(context, 'currentTime', { get: () => now })
    Object.defineProperty(context, 'state', { get: () => 'running' })
    window.AudioContext = function () { return context }
    const real = { setTimeout: window.setTimeout, clearTimeout: window.clearTimeout, setInterval: window.setInterval, clearInterval: window.clearInterval }
    window.setTimeout = (run, ms = 0) => { queue.set(++id, { at: now + ms / 1000, run }); return id }
    window.setInterval = (run, ms) => { queue.set(++id, { at: now + ms / 1000, run, every: ms / 1000 }); return id }
    window.clearTimeout = window.clearInterval = (key) => { queue.delete(key) }
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    window.play = async (events) => {
      for (const [at, name, ...args] of events) queue.set(++id, { at, run: () => window.game[name](...args) })
      while (queue.size) {
        const [key, next] = [...queue].reduce((a, b) => (b[1].at < a[1].at ? b : a))
        if (next.at > length / rate) break
        now = next.at
        if (next.every) next.at += next.every
        else queue.delete(key)
        next.run()
      }
      Object.assign(window, real)
      const buffer = await context.startRendering()
      return [0, 1].map((channel) => {
        const bytes = new Uint8Array(buffer.getChannelData(channel).buffer)
        let text = ''
        for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
        return btoa(text)
      })
    }
  }, [Math.round(seconds * RATE), RATE])
  await page.addScriptTag({ content: await bundle() })
  const channels = await page.evaluate((list) => window.play(list), events)
  await page.close()
  return channels.map((text) => { const b = Buffer.from(text, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) })
}
