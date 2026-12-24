// Runs after "vite build": writes dist/precache.json - the files the service worker saves on the first visit
// (main app code + styles + brand images + offline page), so cards open even with no internet later.
import fs from 'fs'

const dist = new URL('../../dist/', import.meta.url)
const assets = fs.readdirSync(new URL('assets/', dist)).filter(f => /^index-.*\.(js|css)$/.test(f)).map(f => 'assets/' + f)
const files = [...assets, 'brand/favicon.png', 'brand/emblem-sm.png', 'brand/app-icon-192.png', 'offline.html']
fs.writeFileSync(new URL('precache.json', dist), JSON.stringify(files))
console.log(`precache: ${files.length} files`)
