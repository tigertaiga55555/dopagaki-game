// The singers of the New Year's Eve edition, drawn here: A (white side) and B (red side). Mouth and eyes follow the sung sounds.
// 'a' and 'b' are robots, 'me' and 'you' have the round faces the service gives the user (violet) and the other person (white).
const GOLD = '<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c9"/><stop offset=".45" stop-color="#f0c04a"/><stop offset=".55" stop-color="#c98a1b"/><stop offset="1" stop-color="#ffe08a"/></linearGradient>'
const SHAPES = { a: [36, 31], i: [38, 11], u: [17, 15], e: [35, 20], o: [25, 29], N: [24, 5], rest: [22, 3] }
let singers = 0
function singer(kind) {
  const own = kind + ++singers // colour names must differ, or a hidden singer would take the colours of the others along
  const b = kind === 'b' || kind === 'you', round = kind === 'me' || kind === 'you', id = (n) => n + own, light = b ? '#ff5a63' : '#ffffff', mid = b ? '#c5101f' : '#ece7dd', dark = b ? '#6d0510' : '#a99f8c', eye = round ? '#0d1430' : b ? '#ffd9e0' : '#ffe08a'
  const flower = (x, y, r, c) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="${-r * 0.62}" rx="${r * 0.42}" ry="${r * 0.55}" transform="rotate(${a})" fill="${c}"/>`).join('')}<circle r="${r * 0.28}" fill="url(#${id('g')})"/></g>`
  const el = document.createElement('div')
  el.className = 'singer'
  el.innerHTML = `<svg viewBox="0 0 400 560" overflow="visible"><defs>${GOLD.replace('"gold"', `"${id('g')}"`)}
    <radialGradient id="${id('h')}" cx=".35" cy=".22" r="1"><stop offset="0" stop-color="${light}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></radialGradient>
    <linearGradient id="${id('c')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
    <linearGradient id="${id('f')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2430"/><stop offset="1" stop-color="#120a12"/></linearGradient></defs>
  <g class="body">${b
    ? `<path d="M118 300Q40 330 6 520L10 580H390L394 520Q360 330 282 300Q200 340 118 300z" fill="url(#${id('c')})"/><path d="M70 372L48 580M330 372L352 580" stroke="#6d0510" stroke-width="5" fill="none" opacity=".6"/>
       <path d="M140 296L206 420L262 296L292 306L200 470L108 306z" fill="#fff"/><path d="M128 300L200 442L272 300L290 306L200 474L110 306z" fill="url(#${id('g')})"/><path d="M146 296L200 408L254 296z" fill="#8a0a18"/>
       <rect x="66" y="470" width="268" height="110" fill="url(#${id('g')})"/><rect x="66" y="508" width="268" height="24" fill="#8a0a18"/>${flower(46, 470, 34, '#fff')}${flower(352, 440, 30, '#ffd86b')}${flower(338, 522, 24, '#fff')}`
    : `<path d="M112 300Q44 326 22 580H378Q356 326 288 300Q200 340 112 300z" fill="url(#${id('c')})"/><path d="M150 304L200 560L250 304z" fill="#2a1a20"/><path d="M168 304L200 470L232 304z" fill="#fff"/>
       <path d="M138 300L112 352L142 366L126 392L196 580L150 304z" fill="#fffdf6" stroke="url(#${id('g')})" stroke-width="6" stroke-linejoin="round"/><path d="M262 300L288 352L258 366L274 392L204 580L250 304z" fill="#fffdf6" stroke="url(#${id('g')})" stroke-width="6" stroke-linejoin="round"/>
       <path d="M200 322L158 298V346zM200 322L242 298V346z" fill="url(#${id('g')})"/><circle cx="200" cy="322" r="11" fill="#fff4c4"/>${flower(100, 408, 26, '#d3142a')}`}</g>
  <g class="head"><rect x="176" y="252" width="48" height="56" rx="10" fill="url(#${id('g')})"/>
    ${round ? `<circle cx="200" cy="156" r="122" fill="${b ? '#f4f5ff' : '#bb90ff'}" stroke="url(#${id('g')})" stroke-width="8"/><path d="M112 104Q140 62 192 56" stroke="#fff" stroke-width="12" stroke-linecap="round" fill="none" opacity="${b ? 1 : 0.6}"/>` : `${b ? `<circle cx="92" cy="78" r="46" fill="url(#${id('h')})"/><circle cx="308" cy="78" r="46" fill="url(#${id('h')})"/><circle cx="92" cy="78" r="46" fill="none" stroke="url(#${id('g')})" stroke-width="7"/><circle cx="308" cy="78" r="46" fill="none" stroke="url(#${id('g')})" stroke-width="7"/>`
      : `<path d="M200 60V18" stroke="url(#${id('g')})" stroke-width="10"/><circle cx="200" cy="14" r="17" fill="url(#${id('g')})"/><path d="M120 66Q150 20 214 46Q262 26 288 74L280 92H124z" fill="url(#${id('g')})"/>`}
    <rect x="58" y="128" width="42" height="86" rx="20" fill="url(#${id('g')})"/><rect x="300" y="128" width="42" height="86" rx="20" fill="url(#${id('g')})"/>
    <rect x="80" y="58" width="240" height="212" rx="78" fill="url(#${id('h')})"/><path d="M112 98Q140 70 190 70" stroke="#fff" stroke-width="12" stroke-linecap="round" fill="none" opacity=".75"/>
    <rect x="102" y="108" width="196" height="140" rx="54" fill="url(#${id('f')})" stroke="url(#${id('g')})" stroke-width="7"/>`}
    <g class="eyes"></g><ellipse cx="128" cy="192" rx="13" ry="7" fill="#ff5a78" opacity=".75"/><ellipse cx="272" cy="192" rx="13" ry="7" fill="#ff5a78" opacity=".75"/><path class="mouth"/><path class="tongue" fill="#ff5a78"/>
    ${b ? flower(306, 74, 40, '#fff') + flower(272, 52, 24, '#ffd86b') : ''}</g>
  <g class="mic"><path d="M300 268L352 392" stroke="#2a1a20" stroke-width="30" stroke-linecap="round"/><path d="M300 268L352 392" stroke="url(#${id('g')})" stroke-width="20" stroke-linecap="round"/>
    <circle cx="290" cy="246" r="36" fill="url(#${id('g')})"/><path d="M262 236h56M262 252h56M278 214v62M298 214v62" stroke="#8a5a10" stroke-width="3" opacity=".7"/><path d="M270 268L318 250" stroke="${b ? '#c5101f' : '#fff'}" stroke-width="12" stroke-linecap="round"/>
    <circle cx="340" cy="366" r="33" fill="url(#${id('h')})" stroke="url(#${id('g')})" stroke-width="6"/><path d="M318 356h34M316 370h36M322 384h28" stroke="${dark}" stroke-width="4" stroke-linecap="round"/></g></svg>`
  const q = (c) => el.querySelector('.' + c), eyes = q('eyes'), mouth = q('mouth'), tongue = q('tongue'), body = q('body'), head = q('head'), mic = q('mic')
  // t: seconds, level: loudness 0..1, sound: phoneme sung now (or null), long: seconds it has been held
  el.act = (t, level = 0, sound = null, long = 0) => {
    const [w, h] = SHAPES[sound] ?? (sound ? SHAPES.u : SHAPES.rest), open = sound && sound !== 'N' ? 0.45 + 0.65 * level : 1, ry = h * open, y = 214 - (sound ? 4 : 0), happy = long > 0.35 || (!sound && level < 0)
    mouth.setAttribute('d', `M${200 - w} ${y}a${w} ${ry} 0 1 0 ${2 * w} 0a${w} ${ry} 0 1 0-${2 * w} 0z`)
    mouth.setAttribute('fill', sound ? '#fff3c9' : eye); mouth.setAttribute('stroke', eye); mouth.setAttribute('stroke-width', sound ? 5 : 2)
    if (sound) mouth.setAttribute('fill', '#7a0f1f')
    if (!sound && happy) { mouth.setAttribute('d', 'M172 204q28 30 56 0'); mouth.setAttribute('fill', 'none'); mouth.setAttribute('stroke-width', 9); mouth.setAttribute('stroke-linecap', 'round') }
    tongue.setAttribute('d', sound && ry > 12 ? `M${200 - w * 0.6} ${y + ry * 0.72}a${w * 0.6} ${ry * 0.42} 0 0 1 ${w * 1.2} 0a${w} ${ry} 0 0 1-${w * 1.2} 0z` : '')
    const blink = !happy && t % 2.7 < 0.12, lash = b ? `<path d="M134 146l-12-9M266 146l12-9" stroke="${eye}" stroke-width="6" stroke-linecap="round"/>` : ''
    const markup = happy ? `<path d="M134 168q20-26 40 0M226 168q20-26 40 0" fill="none" stroke="${eye}" stroke-width="10" stroke-linecap="round"/>`
      : blink ? `<path d="M136 160h36M228 160h36" stroke="${eye}" stroke-width="8" stroke-linecap="round"/>${lash}` : `<ellipse cx="154" cy="158" rx="15" ry="20" fill="${eye}"/><ellipse cx="246" cy="158" rx="15" ry="20" fill="${eye}"/><circle cx="159" cy="151" r="5" fill="#fff"/><circle cx="251" cy="151" r="5" fill="#fff"/>${lash}`
    if (eyes.dataset.now !== markup) eyes.innerHTML = eyes.dataset.now = markup
    const sway = Math.sin(t * 3.1 + (b ? 1 : 0)), lift = Math.max(0, level)
    head.setAttribute('transform', `rotate(${sway * 3 + lift * 4 * (b ? -1 : 1)} 200 280) translate(0 ${-10 * lift})`)
    mic.setAttribute('transform', `translate(${-6 * lift} ${-12 * lift}) rotate(${-5 * lift + sway * 2} 340 366)`)
    body.setAttribute('transform', `translate(0 ${2 * Math.sin(t * 6.2)}) rotate(${sway * 1.2} 200 560)`)
  }
  el.act(0)
  return el
}
