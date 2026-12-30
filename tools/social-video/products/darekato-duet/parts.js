// Drawing parts for the videos of 「だれかとデュエット」: singers, note, microphone, waveform. Shapes and colours follow the service itself.
const oval = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0-${rx * 2} 0z`
const INK = '#0d1430', dots = oval(8.7, 10, 1.5, 1.7) + oval(15.3, 10, 1.5, 1.7)
const solid = (d, c = INK) => `<path d="${d}" fill="${c}"/>`, stroke = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>`
const happy = stroke('M6.4 10.6q2.2-3 4.4 0M13.2 10.6q2.2-3 4.4 0')
const FACES = {
  smile: solid(dots) + solid('M8.6 14.4h6.8a3.4 3.4 0 0 1-6.8 0z'),
  oh: solid(dots) + solid(oval(12, 16, 2.4, 2.6)),
  sing: happy + solid(oval(12, 16.2, 3.6, 3.6)) + solid('M9.7 18.2a3 2.2 0 0 1 4.6 0a3.6 3.6 0 0 1-4.6 0z', '#ff6b81'),
  hum: happy + stroke('M8.6 14.6q3.4 3.4 6.8 0'),
  cool: solid('M5.6 8.4h12.8v2.2a2.8 2.8 0 0 1-5.5.6h-1.8a2.8 2.8 0 0 1-5.5-.6z') + solid('M9.4 15h5.2a2.6 2.6 0 0 1-5.2 0z'),
  wink: solid(oval(8.7, 10, 1.5, 1.7)) + stroke('M13.2 10.4q2.2-2.6 4.4 0M8.6 14.6q3.4 3.4 6.8 0'),
  who: `<text x="12" y="17.4" text-anchor="middle" font-family="Seed" font-weight="800" font-size="15" fill="${INK}">?</text>`,
}
const face = (kind, color) => `<svg class="face" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="${color}"/>${FACES[kind]}</svg>`
// The mark of the service: a note whose two heads sing.
const mark = (left = 'smile', right = 'oh') => `<svg class="face" viewBox="4 6 52 52"><path d="M21 17L51 10v8L21 25zM21 20h4v26h-4zM47 14h4v26h-4z" fill="#fff"/>
  <g transform="translate(6 36) scale(.92)"><circle cx="12" cy="12" r="12" fill="#ffd02e"/>${FACES[left]}</g><g transform="translate(33 29) scale(.92)"><circle cx="12" cy="12" r="12" fill="#7db8ff"/>${FACES[right]}</g></svg>`
const microphone = `<svg class="face" viewBox="0 0 100 170"><path d="M12 66v14a38 38 0 0 0 76 0V66M50 118v34M26 156h48" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
  <rect x="26" y="4" width="48" height="96" rx="24" fill="#fff"/><path d="M26 34h20M26 50h20M26 66h20M54 34h20M54 50h20M54 66h20" stroke="#0a1030" stroke-width="5"/></svg>`
const X = '<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" fill="#fff"/>'
const xTile = (size) => `<svg width="${size}" height="${size}" viewBox="-7 -7 38 38" style="flex:none"><rect x="-7" y="-7" width="38" height="38" rx="9" fill="#000"/>${X}</svg>`

// Two voices joined into one waveform: bars run past a playhead, one voice per "turn" seconds. Bars that were heard are bright.
const wobble = (i) => 0.5 + 0.5 * Math.sin(i * 1.7) * Math.sin(i * 0.61 + 1) * Math.cos(i * 0.23)
function voices(c, t, { y, height, head = 540, colors, turn = 2, speed = 150, alpha = 1, from = 0, to = 1080, rest = 0.32 }) {
  const step = 20, first = Math.floor((from - head) / step + (t * speed) / step)
  for (let i = first; i <= first + (to - from) / step + 1; i++) {
    const x = head + i * step - t * speed, when = (i * step) / speed
    if (x < from - 12 || x > to) continue
    const k = Math.floor(when / turn), p = when / turn - k
    const breath = Math.min(1, p * 9, (1 - p) * 9) // the voices take a breath between turns
    const near = Math.exp(-(((x - head) / 90) ** 2))
    const h = Math.max(10, height * breath * (0.22 + 0.78 * wobble(i)) * (0.72 + 0.28 * near))
    c.globalAlpha = alpha * (x <= head + 6 ? 1 : rest) * Math.min(1, (x - from) / 110 + 0.1, (to - x) / 110 + 0.1)
    c.fillStyle = colors[((k % colors.length) + colors.length) % colors.length]
    c.beginPath(); c.roundRect(x, y - h / 2, 12, h, 6); c.fill()
  }
  c.globalAlpha = 1
}
