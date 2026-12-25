// Site-wide touch effects: ripple on buttons and 3D tilt on the card showcase (desktop mouse only).
// Scrolling is left to the browser (native scrolling is the smoothest on every phone).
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
