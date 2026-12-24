import { useLayoutEffect, useRef, useState } from 'react'

// Phone mockup: content is laid out at a real 375px phone width, then zoomed to fit the frame
export default function Phone({ children, url }) {
  const ref = useRef()
  const [s, setS] = useState({ z: 1, h: 0 })
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setS({ z: Math.min(1, e.contentRect.width / 375), h: e.contentRect.height }))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return (
    <div className="phone">
      <div className="phone-screen" ref={ref}>
        <div className="phone-zoom" style={{ zoom: s.z, height: s.h ? s.h / s.z : '100%' }}>
          <div className="phone-status"><b>9:41</b><i className="phone-notch" /><span>●●● ▮</span></div>
          {url && <div className="phone-url">🔒 {url.replace(/^https?:\/\//, '')}</div>}
          <div className="phone-app">{children}</div>
        </div>
      </div>
    </div>
  )
}
