// Site-wide touch effects: ripple on buttons and 3D tilt on the card showcase (desktop mouse only).
const RIPPLE = '.btn, .cv-cta, .cv-strong, .cv-actions > *, .shop-add, .it-go, .cv-row, .sv-item, .cv-pop-go, .shop-cats button'

export function startFx() {
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest?.(RIPPLE)
    if (!el) return
    const r = el.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2
    const dot = document.createElement('span')
    dot.className = 'fx-ripple'
    dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`
    el.appendChild(dot)
    setTimeout(() => dot.remove(), 650)
  })

  smoothScroll()
  if (!matchMedia('(pointer: fine)').matches) return
  document.addEventListener('mousemove', e => {
    const card = e.target.closest?.('.s-design')
    document.querySelectorAll('.s-duo.fx-tilt').forEach(d => { if (!card || !card.contains(d)) { d.classList.remove('fx-tilt'); d.style.transform = '' } })
    if (!card) return
    const duo = card.querySelector('.s-duo'), r = card.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
    duo.classList.add('fx-tilt')
    duo.style.transform = `perspective(900px) rotateY(${x * 14}deg) rotateX(${-y * 10}deg)`
  })
}

// Calm page scrolling: mouse-wheel steps glide instead of jumping, and on phones a swipe follows the finger
// and then slows down gently instead of flying. Boxes that scroll by themselves (popups, lists, the card's
// own pages), sideways swipes (sliders) and form fields keep normal scrolling.
function smoothScroll() {
  const EASE = 0.09 // share of the remaining distance moved each frame: smaller = slower, softer
  let target = scrollY, running = false
  const max = () => document.documentElement.scrollHeight - innerHeight
  const ownScroller = el => {
    for (; el && el !== document.body; el = el.parentElement) {
      const oy = getComputedStyle(el).overflowY
      if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) return true
    }
    return false
  }
  const step = () => {
    const d = target - scrollY
    if (Math.abs(d) < 0.5) { scrollTo({ top: target, behavior: 'instant' }); running = false; return }
    scrollTo({ top: scrollY + d * EASE, behavior: 'instant' })
    requestAnimationFrame(step)
  }
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || ownScroller(e.target)) return
    e.preventDefault()
    if (!running) target = scrollY
    target = Math.max(0, Math.min(max(), target + e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1)))
    if (!running) { running = true; requestAnimationFrame(step) }
  }, { passive: false })
  // keyboard, scrollbar dragging or links move the page: continue from there
  addEventListener('scroll', () => { if (!running && !glide) target = scrollY }, { passive: true })

  // touch: follow the finger 1:1, then a soft, short glide
  const FRICTION = 0.93, BOOST = 0.55 // lower BOOST = shorter glide after the finger leaves
  let t = null, glide = 0
  addEventListener('touchstart', e => {
    cancelAnimationFrame(glide); glide = 0; running = false
    if (e.touches.length !== 1 || ownScroller(e.target) || e.target.closest('input, textarea, select')) { t = null; return }
    const p = e.touches[0]
    t = { x: p.clientX, y: p.clientY, top: scrollY, mode: '', last: p.clientY, time: e.timeStamp, v: 0 }
  }, { passive: true })
  addEventListener('touchmove', e => {
    if (!t || e.touches.length !== 1) return
    const p = e.touches[0], dx = p.clientX - t.x, dy = p.clientY - t.y
    if (!t.mode) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
      // sideways = slider; pulling down at the very top = the browser's pull-to-refresh
      t.mode = Math.abs(dx) > Math.abs(dy) || (scrollY <= 0 && dy > 0) ? 'native' : 'page'
    }
    if (t.mode !== 'page') return
    e.preventDefault()
    scrollTo({ top: t.top - dy, behavior: 'instant' })
    const dt = Math.max(1, e.timeStamp - t.time)
    t.v = 0.8 * ((t.last - p.clientY) / dt) + 0.2 * t.v // px per ms, smoothed
    t.last = p.clientY; t.time = e.timeStamp
  }, { passive: false })
  addEventListener('touchend', () => {
    if (!t || t.mode !== 'page') return
    let v = t.v * 16 * BOOST // px per frame
    t = null
    const run = () => {
      if (Math.abs(v) < 0.3) { glide = 0; return }
      scrollTo({ top: scrollY + v, behavior: 'instant' })
      v *= FRICTION
      glide = requestAnimationFrame(run)
    }
    glide = requestAnimationFrame(run)
  }, { passive: true })
}
