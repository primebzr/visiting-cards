// Runs after "vite build": writes a gzip copy next to every JS / CSS file in dist/assets,
// so the server can send the small version (see .htaccess) without needing compression modules.
import fs from 'fs'
import zlib from 'zlib'

const dir = new URL('../../dist/assets/', import.meta.url)
let before = 0, after = 0
for (const f of fs.readdirSync(dir)) {
  if (!/\.(js|css)$/.test(f)) continue
  const raw = fs.readFileSync(new URL(f, dir))
  const gz = zlib.gzipSync(raw, { level: 9 })
  fs.writeFileSync(new URL(f + '.gz', dir), gz)
  before += raw.length; after += gz.length
}
console.log(`gzip: ${Math.round(before / 1024)}KB -> ${Math.round(after / 1024)}KB`)
