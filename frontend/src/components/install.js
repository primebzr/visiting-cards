import { useEffect, useState } from 'react'

const standalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

// "Add to Home Screen": Chrome/Edge/Android use the captured beforeinstallprompt (see main.jsx); iOS Safari needs manual steps
export function useInstall() {
  const [prompt, setPrompt] = useState(() => window.__bip || null)
  const [installed, setInstalled] = useState(standalone)
  useEffect(() => {
    const got = () => setPrompt(window.__bip)
    const done = () => { setInstalled(true); setPrompt(null) }
    window.addEventListener('bip', got)
    window.addEventListener('appinstalled', done)
    return () => { window.removeEventListener('bip', got); window.removeEventListener('appinstalled', done) }
  }, [])
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !installed
  return {
    ios,
    canInstall: !installed && (!!prompt || ios),
    install: async () => {
      if (!prompt) return
      prompt.prompt()
      await prompt.userChoice.catch(() => null)
      window.__bip = null
      setPrompt(null)
    },
  }
}
