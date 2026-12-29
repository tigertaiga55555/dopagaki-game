// Closing screen of every short of this product; needs ad.js and an empty <div id="outro" class="scene bright">.
document.getElementById('outro').innerHTML = `
  <div id="outRays" class="rays" style="top: -400px"></div><canvas id="outSparks" width="1080" height="1920"></canvas>
  <div id="outLogo" class="logo"><div></div><div></div></div>
  <div id="outGo" class="button g">GO!</div><div id="outStop" class="button s">STOP!</div>
  <div id="bar"><svg id="glass" width="70" height="70" viewBox="0 0 24 24" fill="none" stroke="#15803d" stroke-width="3.4" stroke-linecap="round"><circle cx="10" cy="10" r="7" /><path d="M15.5 15.5 21.5 21.5" /></svg><span id="typed"></span><span id="caret"></span></div><div id="search" style="color: #fde047"></div><div id="free"></div><div id="cta"></div>
`
let closingJob
function setupClosing(c) {
  closingJob = c
  c.title.forEach((text, i) => { $('outLogo').children[i].textContent = text })
  $('outLogo').children[1].style.transform = 'translateX(26px)' // the closing "。" is mostly blank
  // "query" is typed into a search bar, "address" just stands there.
  const { query } = c, text = query ?? c.address
  $('typed').textContent = text; $('typed').style.fontSize = fitSize(text, query ? 750 : 770, 110) + 'px'
  $('bar').classList.toggle('query', Boolean(query))
  $('search').textContent = c.outro.search; $('free').innerHTML = ''
  for (const text of [c.outro.free].flat()) $('free').append(Object.assign(document.createElement('div'), { textContent: text }))
  $('outro').classList.toggle('three', Array.isArray(c.outro.free))
}
// s: seconds since the closing screen began, t: since the film began.
function renderClosing(s, t) {
  const beat = Math.max(0, Math.sin(s * Math.PI * 2 / 0.9))
  const c = $('outSparks').getContext('2d')
  c.clearRect(0, 0, 1080, 1920); burst(c, s, 540, 460, 0.9)
  $('outRays').style.transform = `rotate(${t * 12}deg)`
  const step = (id, at, from = 0.75, more = 1) => { $(id).style.opacity = at ? clamp((s - at) / 0.07) : 1; $(id).style.transform = `scale(${pop(s, at, from) * more})` }
  step('outLogo', 0, 0.8); step('outGo', 0.15); step('outStop', 0.25); step('bar', 0.45)
  const late = closingJob.query ? 0.55 : 0 // the words below wait until the search has been typed
  step('search', 0.7 + late); step('free', 0.95 + late); step('cta', 1.3 + late, 0.75, 1 + 0.022 * beat)
  if (closingJob.query) {
    $('typed').textContent = closingJob.query.slice(0, Math.floor(clamp((s - 0.55) / 0.65) * closingJob.query.length + 0.001))
    $('caret').style.opacity = s < 1.25 || s % 0.8 < 0.4 ? 1 : 0
  }
}
