import { useEffect } from 'react'

// Fades page sections in as they scroll into view (also sections that load later, e.g. reviews).
export default function useReveal(selector = '.lp .s-sec') {
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
    }), { threshold: 0.08 })
    const watch = () => document.querySelectorAll(selector).forEach(el => {
      if (el.classList.contains('reveal')) return
      el.classList.add('reveal')
      io.observe(el)
    })
    watch()
    const mo = new MutationObserver(watch)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => { io.disconnect(); mo.disconnect() }
  }, [selector])
}
