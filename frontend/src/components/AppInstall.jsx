import { useEffect, useState } from 'react'
import * as F from 'react-icons/fa6'
import { APP } from '../api'
import { useInstall } from './install'

// The owner dashboard and the admin panel are apps of their own: point the page at that app's manifest
// (also after moving here inside the site) and offer an "Install App" button while it is not installed.
export function useAppManifest(app) {
  useEffect(() => {
    // the public website has no manifest (it is not an app): add one when moving here from it
    let link = document.querySelector('link[rel=manifest]')
    if (!link) { link = document.createElement('link'); link.rel = 'manifest'; document.head.appendChild(link) }
    const href = `${APP.base}api/?r=manifest&app=${app}`
    if (!link.href.endsWith(href)) link.href = href
  }, [app])
}

export default function InstallButton({ className = 'btn sm' }) {
  const inst = useInstall()
  const [tips, setTips] = useState(false)
  if (!inst.canInstall) return null
  return <span className="app-inst">
    <button type="button" className={className} onClick={() => inst.ios ? setTips(!tips) : inst.install()}><F.FaDownload /> <span>Install App</span></button>
    {tips && <span className="app-tips" role="dialog">
      <b>Add to Home Screen</b>
      <ol><li>Tap <b>Share</b> <F.FaArrowUpFromBracket /> in Safari</li><li>Choose <b>Add to Home Screen</b></li><li>Tap <b>Add</b></li></ol>
      <button type="button" onClick={() => setTips(false)}>Got it</button>
    </span>}
  </span>
}
