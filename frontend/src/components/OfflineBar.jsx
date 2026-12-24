import { useEffect, useState } from 'react'
import { FaWifi } from 'react-icons/fa6'

// small bar at the bottom while the phone has no internet (pages and cards opened before still work)
export default function OfflineBar() {
  const [state, setState] = useState(navigator.onLine === false ? 'off' : '')
  useEffect(() => {
    let t
    const off = () => { clearTimeout(t); setState('off') }
    const on = () => { setState('back'); t = setTimeout(() => setState(''), 2500) }
    addEventListener('offline', off); addEventListener('online', on)
    return () => { removeEventListener('offline', off); removeEventListener('online', on); clearTimeout(t) }
  }, [])
  if (!state) return null
  return <div className={`offline-bar ${state}`} role="status">
    <FaWifi /> {state === 'off' ? 'You are offline - showing the saved version' : 'Back online'}
  </div>
}
