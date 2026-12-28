// Moving parts shared by the advertising shorts of every product; needs theme.js and an empty #captions. window.SPARKS (four colours) recolours the burst.
const mix = (a, b, p) => a + (b - a) * p
const smooth = (p) => p * p * (3 - 2 * p)
const ramp = (t, from, to) => smooth(clamp((t - from) / (to - from)))

const random = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647 })()
const particles = Array.from({ length: 130 }, () => ({ a: random() * Math.PI * 2, v: 350 + 1250 * random(), r: 4 + 9 * random(), life: 0.9 + 1.4 * random(), c: (window.SPARKS ?? ['#ffd84a', '#fff3b0', '#ff9d2e', '#e25cff'])[Math.floor(random() * 4)], spin: random() * 9 }))
function burst(c, t, x, y, amount = 1) {
  if (t < 0 || t > 2.3) return
  for (const p of particles) {
    const k = t / p.life
    if (k > 1) continue
    const d = p.v * (1 - Math.exp(-2.6 * t)) / 2.6 * 1.7
    c.save()
    c.globalAlpha = (1 - k) * amount
    c.translate(x + Math.cos(p.a) * d, y + Math.sin(p.a) * d + 420 * t * t)
    c.rotate(p.spin * t)
    c.fillStyle = p.c; c.shadowColor = p.c; c.shadowBlur = 16
    c.beginPath() // four-pointed star, the sparkle used in the earlier videos
    for (let i = 0; i < 8; i++) { const r = i % 2 ? p.r * 0.38 : p.r * 1.7; c.lineTo(Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r) }
    c.fill(); c.restore()
  }
}

let captions = []
// Captions: lines of [text, font size, colour] at given seconds, always above the picture.
function setupCaptions(list) {
  captions = list
  for (const cap of captions) {
    const el = document.createElement('div')
    el.style.top = cap.top + 'px'
    if (cap.note) el.className = 'note'
    for (const runs of cap.lines) {
      const line = document.createElement('div')
      line.className = 'line'
      line.style.fontSize = Math.max(...runs.map((r) => r[1])) + 'px'
      for (const [text, size, color = cap.note ? '' : 'white'] of runs) {
        const span = document.createElement('span')
        span.className = color; span.textContent = text; span.style.fontSize = size + 'px'
        line.append(span)
      }
      el.append(line)
    }
    $('captions').append(el)
    cap.el = el
  }
  // Centre what is visible: a closing "。" or "、" is mostly blank on its right.
  for (const cap of captions) for (const line of cap.el.children) {
    const last = line.lastChild
    if (/[。、]$/.test(last.textContent)) line.style.transform = `translateX(${parseFloat(last.style.fontSize) * 0.28}px)`
  }
}
function renderCaptions(t, outlined) {
  $('captions').className = outlined ? 'outlined' : ''
  for (const { el, at, to, still } of captions) {
    const on = t >= at - 1e-6 && t < to - 1e-6
    el.style.display = on ? '' : 'none'
    if (on) { el.style.opacity = at && !still ? clamp((t - at) / 0.06 + 0.34) : 1; el.style.transform = at && !still ? `scale(${pop(t, at, 0.72)})` : '' }
  }
}

// Touch mark (#tap): closes in on the touched place and rests there until the game reacts.
// "taps" are the clip frames of the reactions, "at" the places in card pixels; "quick" is for rapid tapping on one place.
// For a swipe or drag the place is { from, path }: the finger's place in each frame starting at "from".
function renderTap({ taps, at, quick }, frame) {
  const next = taps.findIndex((f) => frame < f)
  const left = next < 0 ? Infinity : taps[next] - frame // frames until the game reacts
  const place = quick ? at : at?.[next]
  const hold = quick ? 3 : place?.path ? taps[next] - place.from + 5 : 10
  $('tap').style.display = left <= hold ? '' : 'none'
  if (left > hold) return
  const [x, y] = place.path ? place.path[Math.min(place.path.length - 1, Math.max(0, frame - place.from))] : place
  const age = hold - left
  $('tap').style.left = x - 52 + 'px'
  $('tap').style.top = y - 52 + 'px'
  $('tap').style.transform = `scale(${quick ? 1.25 - 0.15 * age : 1 + 0.75 * (1 - clamp((age + 1) / 4))})`
  $('tap').style.opacity = clamp((age + 1.5) / 3)
}

// Closing screen: icon between two game screens, search bar, "free", and the platform's last request.
function setupOutro({ app, icon, search, free }, cards) {
  $('captions').insertAdjacentHTML('beforebegin', `
<div id="outro" class="scene bright">
  <div id="outRays" class="rays" style="top: -400px"></div>
  <canvas id="outSparks" width="1080" height="1920"></canvas>
  <div class="screen" id="cardL"><img /><i></i></div><div class="screen" id="cardR"><img /><i></i></div>
  <img id="outIcon" class="icon" />
  <div id="bar"><svg width="92" height="92" viewBox="0 0 24 24" fill="none" stroke="#a21cf0" stroke-width="3" stroke-linecap="round"><circle cx="10" cy="10" r="7" /><path d="M15.5 15.5 21.5 21.5" /></svg><span id="typed"></span></div>
  <div id="search" style="color: #ffd84a"></div><div id="free"></div><div id="cta"></div>
</div>`)
  $('outIcon').src = icon
  ;['cardL', 'cardR'].forEach((id, i) => { document.querySelector(`#${id} img`).src = cards[i] })
  $('search').textContent = search
  $('free').textContent = free
  $('typed').textContent = app
  $('typed').style.fontSize = fitSize(app, 690, 110) + 'px'
}
// Closing words of the platform the video is for.
window.setVariant = (lines) => {
  $('cta').innerHTML = ''
  for (const text of lines) {
    const el = document.createElement('div')
    el.textContent = text
    el.style.fontSize = Math.min(84, ...lines.map((l) => fitSize(l, 750, 84))) + 'px'
    $('cta').append(el)
  }
}
// s: seconds since the closing screen began, t: seconds in the video
function renderOutro(s, t) {
  $('outRays').style.transform = `rotate(${t * 12}deg)`
  const sparks = $('outSparks').getContext('2d')
  sparks.clearRect(0, 0, 1080, 1920); burst(sparks, s, 540, 420, 0.9)
  const beat = Math.max(0, Math.sin(s * Math.PI * 2 / 0.9))
  const slide = (1 - clamp(s / 0.28)) ** 3
  $('cardL').style.transform = `translateX(${-338 - 300 * slide}px) rotate(-6deg)`
  $('cardR').style.transform = `translateX(${338 + 300 * slide}px) rotate(6deg)`
  $('outIcon').style.transform = `scale(${pop(s, 0, 0.6) * (1 + 0.02 * beat)})`
  const step = (id, at, more = 1) => { $(id).style.opacity = clamp((s - at) / 0.07); $(id).style.transform = `scale(${pop(s, at, 0.75) * more})` }
  step('bar', 0.15); step('search', 0.4); step('free', 0.65); step('cta', 1, 1 + 0.022 * beat)
}
