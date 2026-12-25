// Site-wide touch effects: ripple on buttons. (No tilt on the card showcase: tilted layers make the card text blurry.)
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

}
