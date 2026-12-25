const $ = (id) => document.getElementById(id)
const clamp = (v) => Math.min(1, Math.max(0, v))

// Back-out easing: a quick pop that starts slightly small and overshoots.
const pop = (t, start, from) => {
  const p = clamp((t - start) / 0.24) - 1
  return from + (1 - from) * (1 + 2.7 * p ** 3 + 1.7 * p ** 2)
}

function addSparks(list) {
  const els = list.map(([x, y, color, size]) => {
    const el = document.createElement('div')
    el.className = 'spark'
    el.textContent = '✦'
    el.style.cssText = `left:${x}px;top:${y}px;color:${color};font-size:${size}px`
    document.body.prepend(el)
    return el
  })
  return (t) => els.forEach((el, i) => { el.style.opacity = 0.45 + 0.4 * Math.sin(t * 5 + i * 1.9) })
}

// Largest font size (px) at which the text still fits the given width.
function fitSize(text, width, max) {
  const probe = document.createElement('span')
  probe.style.cssText = 'position:absolute;left:0;right:auto;font-size:100px;visibility:hidden'
  probe.textContent = text
  document.body.append(probe)
  const size = Math.min(max, (width / probe.offsetWidth) * 100)
  probe.remove()
  return size
}

const loadFonts = () => Promise.all(['A', 'ド'].map((c) => document.fonts.load("900 64px 'NSJ'", c)))
