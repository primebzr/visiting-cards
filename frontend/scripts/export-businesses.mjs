// Runs after "vite build": writes the business types to api/businesses.json so the PHP pages
// (card directory, SEO) use the same names as the app.
import fs from 'fs'
import { BUSINESSES, GROUPS, colourOf } from '../src/businesses.js'

const out = Object.fromEntries(BUSINESSES.map(b => [b.key, { label: b.label, icon: b.icon, colour: colourOf(b.key), title: b.title, group: b.group, groupLabel: GROUPS[b.group].label, kind: b.kind }]))
fs.writeFileSync(new URL('../../api/businesses.json', import.meta.url), JSON.stringify(out))
console.log(`businesses.json: ${BUSINESSES.length} types`)
