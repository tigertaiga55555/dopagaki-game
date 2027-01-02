// Drawings for 丸わかり物件見学: a made-up city (no real building), map pins, icons and the student. Nothing is a photo or a logo.
const INK = '#0c2b52'
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647
const PALETTES = { // [wall left, wall right, windows, lit windows]
  far: ['#d3e4f5', '#c5daf0', '#e4effa', '#f6fbff'], mid: ['#a9c8e8', '#94b9e0', '#c4dbf2', '#fff3c0'], near: ['#2a64ab', '#1b4a88', '#6fa3dd', '#ffe28a'], dark: ['#163f78', '#0e2d5a', '#4b82c4', '#ffd75e'],
}
function tower(c, x, base, w, h, kind, pal, rnd) {
  const [a, b, win, lit] = PALETTES[pal], y = base - h
  const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, a); g.addColorStop(0.62, a); g.addColorStop(0.62, b); g.addColorStop(1, b); c.fillStyle = g
  c.beginPath()
  if (kind === 1) { c.moveTo(x, base); c.lineTo(x, y + w * 0.3); c.lineTo(x + w * 0.62, y); c.lineTo(x + w, y + w * 0.16); c.lineTo(x + w, base) }
  else if (kind === 2) { c.rect(x + w * 0.16, y, w * 0.68, h); c.rect(x, y + h * 0.16, w, h * 0.84) }
  else if (kind === 3) c.roundRect(x, y, w, h + 30, [w * 0.22, w * 0.22, 0, 0])
  else c.rect(x, y, w, h)
  c.fill()
  if (kind === 2) c.fillRect(x + w * 0.49, y - h * 0.1, Math.max(3, w * 0.025), h * 0.1)
  c.save(); c.clip()
  const cols = Math.max(3, Math.round(w / 34)), cw = w / cols, rh = cw * 1.18
  for (let r = 0, yy = y + w * 0.34; yy < base - rh * 0.4; r++, yy += rh) for (let k = 0; k < cols; k++) { const on = rnd(); c.fillStyle = on > 0.86 ? lit : win; c.globalAlpha = on > 0.86 ? 1 : 0.35 + 0.5 * rnd(); if (kind === 3 || kind === 1) c.fillRect(x + k * cw + cw * 0.1, yy, cw * 0.84, rh * 0.5); else c.fillRect(x + k * cw + cw * 0.22, yy, cw * 0.56, rh * 0.62) }
  c.restore(); c.globalAlpha = 1
}
// A row of buildings as a canvas: width, height, seed, palette, widths and heights as shares of the height.
function skyline(w, h, seed, pal, [wMin, wMax], [hMin, hMax], gap = 0) {
  const el = document.createElement('canvas'); el.width = w; el.height = h
  const c = el.getContext('2d'), rnd = seeded(seed)
  for (let x = -40; x < w;) { const bw = wMin + (wMax - wMin) * rnd(); tower(c, x, h, bw, h * (hMin + (hMax - hMin) * rnd()), Math.floor(rnd() * 4), pal, rnd); x += bw + gap * rnd() }
  return el
}
function pinSvg(color = INK, inner = '<circle cx="50" cy="46" r="18" fill="#fff"/>') { return `<svg viewBox="0 0 100 130" width="100%" height="100%"><path d="M50 126C36 98 8 76 8 46a42 42 0 0 1 84 0c0 30-28 52-42 80Z" fill="${color}" stroke="#fff" stroke-width="5"/>${inner}</svg>` }
const ASK = '<text x="50" y="69" text-anchor="middle" font-family="ZKG" font-weight="900" font-size="64" fill="#0c2b52">?</text>'
const ICONS = {
  map: '<path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5V4l-6 2.5L9 4Zm0 0v13m6-10.500v13"/>', company: '<path d="M4 21V5l8-2v18m0-12 7 2v10M2.500 21h19M7 8.500h2m-2 4h2m-2 4h2m6-3h2m-2 3.500h2"/>',
  detail: '<path d="M6 3h9l4 4v14H6Zm3 8h7m-7 4h7M9 7h3"/>', save: '<path d="M6 3h12v18l-6-4.500L6 21Zm3 7 2.300 2.300L15.500 8"/>',
}
// Roads of an invented map as a tile for backgrounds.
const ROADS = (color) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="540" height="480" fill="none" stroke="${color}"><path d="M0 120H540M0 330H540M150 0V480M400 0V480" stroke-width="16"/><path d="M0 220H150M400 220H540M270 120V330M150 420H400M270 0V60H400M60 120V220M480 330V480" stroke-width="7"/></svg>`)}")`
// The student in a job-hunting suit: seen from behind looking up, or from the front cheering. 400 x 800.
function student(front, arm = 0) {
  const skin = '#f6cfae', hair = '#2b2733', suit = '#14315c', dark = '#0d2346', limb = (d, w = 50, col = suit) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
  const legs = `${limb('M168 520V730', 62)}${limb('M232 520V730', 62)}<path d="M130 740h66v34h-78q0-26 12-34Zm74 0h66q12 8 12 34h-78Z" fill="#1b1b24"/>`
  const body = `<path d="M108 300q4-46 62-54h60q58 8 62 54l8 250H100Z" fill="${suit}"/>`
  if (!front) return `<svg viewBox="0 0 400 800" width="100%" height="100%">${legs}${limb('M122 306 92 430 96 520')}<rect x="44" y="540" width="104" height="92" rx="12" fill="#1d1d28"/><path d="M70 542q26-44 52 0" fill="none" stroke="#1d1d28" stroke-width="10"/><circle cx="96" cy="534" r="22" fill="${skin}"/>${body}<path d="M200 430V550" stroke="${dark}" stroke-width="5"/>
    <g transform="rotate(${arm} 282 306)">${limb('M282 306 340 380 300 250')}<circle cx="296" cy="226" r="24" fill="${skin}"/></g><rect x="176" y="206" width="48" height="52" fill="${skin}"/><path d="M164 250q36 20 72 0l4 14q-40 22-80 0Z" fill="#fff"/>
    <g transform="rotate(5 200 210)"><circle cx="128" cy="150" r="16" fill="${skin}"/><circle cx="272" cy="150" r="16" fill="${skin}"/><path d="M200 62c52 0 76 36 76 84 0 52-30 82-76 82s-76-30-76-82c0-48 24-84 76-84Z" fill="${hair}"/><path d="M180 66q24 14 46-2" stroke="#4a4354" stroke-width="7" fill="none" stroke-linecap="round"/></g></svg>`
  return `<svg viewBox="0 0 400 800" width="100%" height="100%">${legs}${body}<path d="M166 246h68l-34 130Z" fill="#fff"/><path d="m190 262 20 0 8 78-18 30-18-30Z" fill="#ffd02e"/><path d="M164 244 200 380M236 244 200 380" stroke="${dark}" stroke-width="16"/><path d="M200 384V550" stroke="${dark}" stroke-width="5"/>
    ${limb('M120 306 84 400 150 440')}<rect x="146" y="392" width="52" height="92" rx="10" fill="#10151f" transform="rotate(-10 172 438)"/><circle cx="154" cy="446" r="22" fill="${skin}"/><g transform="rotate(${arm} 282 300)">${limb('M282 302 346 262 334 160')}<circle cx="333" cy="134" r="28" fill="${skin}"/></g>
    <rect x="178" y="206" width="44" height="46" fill="#eebf9b"/><circle cx="130" cy="152" r="15" fill="${skin}"/><circle cx="270" cy="152" r="15" fill="${skin}"/><path d="M200 74c46 0 68 32 68 76 0 46-30 74-68 74s-68-28-68-74c0-44 22-76 68-76Z" fill="${skin}"/><path d="M200 56c60 0 86 40 76 96-10-16-22-32-28-48-30 16-78 18-100 8-8 14-16 26-24 40-10-56 16-96 76-96Z" fill="${hair}"/>
    <path d="M160 156q12-15 24 0M216 156q12-15 24 0" fill="none" stroke="${hair}" stroke-width="7" stroke-linecap="round"/><path d="M178 182q22 30 44 0Z" fill="#c2443f"/><circle cx="152" cy="178" r="10" fill="#f5a88f"/><circle cx="248" cy="178" r="10" fill="#f5a88f"/></svg>`
}
