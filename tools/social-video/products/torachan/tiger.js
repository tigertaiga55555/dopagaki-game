// Tiger drawn for 「AIで遊ぶとらちゃん」 (an illustration for the videos, not an official logo): a head of 400 x 400, set(eyes closed 0/1, mouth 0..1).
function tiger(parent, size) {
  const el = document.createElement('div')
  el.className = 'abs'
  el.style.cssText = `width:${size}px;height:${size}px;transform-origin:50% 80%`
  const stripe = (d) => `<path d="${d}" fill="#3b1c10"/>`
  el.innerHTML = `<svg viewBox="0 0 400 400" width="${size}" height="${size}" style="overflow:visible;filter:drop-shadow(0 ${size * 0.03}px ${size * 0.03}px rgba(60,10,0,.35))">
  <g stroke="#3b1c10" stroke-width="9">
    <circle cx="92" cy="104" r="50" fill="#ffab2b"/><circle cx="308" cy="104" r="50" fill="#ffab2b"/>
    <path d="M200 62C300 62 352 130 352 214C352 300 290 350 200 350C110 350 48 300 48 214C48 130 100 62 200 62Z" fill="#ffb638"/></g>
  <circle cx="92" cy="106" r="25" fill="#ffe6c9"/><circle cx="308" cy="106" r="25" fill="#ffe6c9"/>
  <path d="M200 66C262 66 306 92 330 134L70 134C94 92 138 66 200 66Z" fill="#ffb638"/>
  ${stripe('M188 66h24l-5 62q-7 12-14 0z')}${stripe('M140 78l22-7 10 48q-2 13-12 6z')}${stripe('M260 78l-22-7-10 48q2 13 12 6z')}
  ${stripe('M52 190l52 10q10 6 0 11l-54 4z')}${stripe('M348 190l-52 10q-10 6 0 11l54 4z')}${stripe('M56 250l46-5q10 4 1 11l-40 18z')}${stripe('M344 250l-46-5q-10 4-1 11l40 18z')}
  <ellipse cx="166" cy="268" rx="52" ry="44" fill="#fff6e6"/><ellipse cx="234" cy="268" rx="52" ry="44" fill="#fff6e6"/><ellipse cx="200" cy="300" rx="62" ry="38" fill="#fff6e6"/>
  <ellipse cx="104" cy="246" rx="23" ry="15" fill="#ff7d6b" opacity=".75"/><ellipse cx="296" cy="246" rx="23" ry="15" fill="#ff7d6b" opacity=".75"/>
  <path class="m" fill="#8f1020" stroke="#3b1c10" stroke-width="7" stroke-linejoin="round"/><path class="g" fill="#ff8b8b"/>
  <path d="M178 232h44q8 2 3 10l-18 18q-7 6-14 0l-18-18q-5-8 3-10z" fill="#3b1c10"/>
  <path d="M200 262v10M200 272q-22 20-42 2M200 272q22 20 42 2" stroke="#3b1c10" stroke-width="8" fill="none" stroke-linecap="round"/>
  <g class="o"><ellipse cx="142" cy="194" rx="19" ry="25" fill="#2a120a"/><ellipse cx="258" cy="194" rx="19" ry="25" fill="#2a120a"/><circle cx="149" cy="184" r="8" fill="#fff"/><circle cx="265" cy="184" r="8" fill="#fff"/></g>
  <g class="c" stroke="#2a120a" stroke-width="11" fill="none" stroke-linecap="round"><path d="M118 202q24-32 48 0M234 202q24-32 48 0"/></g></svg>`
  parent.append(el)
  const q = (c) => el.querySelector('.' + c)
  return { el, set: (closed, mouth) => {
    q('o').style.display = closed ? 'none' : ''; q('c').style.display = closed ? '' : 'none'
    const h = 6 + 46 * mouth
    q('m').setAttribute('d', `M166 282Q200 292 234 282Q232 ${282 + h} 200 ${284 + h}Q168 ${282 + h} 166 282Z`)
    q('g').setAttribute('d', mouth > 0.3 ? `M182 ${278 + h * 0.86}Q200 ${272 + h * 0.6} 218 ${278 + h * 0.86}Q200 ${286 + h * 0.98} 182 ${278 + h * 0.86}Z` : '')
  } }
}
