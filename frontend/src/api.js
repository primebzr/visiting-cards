// window.__APP__ is injected by ../index.php; the fallback is for `npm run dev`
export const APP = window.__APP__ || { base: '/', slug: '', siteName: 'Tip-Top-NFC', whatsapp: '' }

let csrf = null
export async function loadConfig() {
  const c = await call('config')
  csrf = c.csrf
  return c
}

async function call(r, { params = {}, body } = {}) {
  const qs = new URLSearchParams({ r, ...params })
  const opt = { credentials: 'same-origin', headers: {} }
  if (body !== undefined) {
    if (!csrf) await loadConfig()
    opt.method = 'POST'
    opt.headers['X-CSRF'] = csrf
    if (body instanceof FormData) opt.body = body
    else { opt.body = JSON.stringify(body); opt.headers['Content-Type'] = 'application/json' }
  }
  let res, data
  try {
    res = await fetch(`${APP.base}api/?${qs}`, opt)
    data = await res.json()
  } catch {
    // no internet: forms keep what was typed (drafts), so the person can simply try again later
    throw new Error(res ? `Server error (${res.status})` : navigator.onLine === false
      ? 'No internet connection. What you typed is saved on this phone - please send it again when you are online.'
      : 'The internet is slow or not working. Please try again in a moment - what you typed is saved.')
  }
  if (!res.ok) { const e = new Error(data.error || 'Something went wrong'); e.status = res.status; throw e }
  if (data.csrf) csrf = data.csrf
  return data
}

export const api = {
  get: (r, params) => call(r, { params }),
  post: (r, body, params) => call(r, { body, params }),
}

export const apiUrl = (r, params = {}) => `${APP.base}api/?${new URLSearchParams({ r, ...params })}`
export const uploadUrl = f => (f ? `${APP.base}uploads/${f}` : '')

// Photo library: images in src/stock/ named after a service / product title ("Teeth Cleaning" -> teeth-cleaning.jpg)
// show automatically on every card that lists that item and has no photo of its own.
const STOCK = Object.fromEntries(Object.entries(import.meta.glob('./stock/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default' }))
  .map(([p, url]) => [p.replace(/^.*\/|\.\w+$/g, ''), url]))
export const photoKey = t => String(t || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// photo of one service / product: a fresh pick, then the owner's upload, then the photo library
export const itemImg = s => s._blob || uploadUrl(s.img) || STOCK[photoKey(s.title)] || ''

// image for a card field: a freshly picked file (blob preview) wins over the saved upload
export const img = (card, k) => card._blobs?.[k] || (card._remove?.[k] ? '' : uploadUrl(card[k]))

export const digits = s => String(s || '').replace(/\D/g, '')

// FormData for submit/save: JSON data + image files + "remove" flags + generated app icon
export async function cardFormData(card, extra = {}) {
  const fd = new FormData()
  const clean = o => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('_')))
  const data = { ...clean(card), services: (card.services || []).map(clean) }
  fd.append('data', JSON.stringify(data))
  ;(card.services || []).forEach((s, i) => s._file && fd.append('svcimg_' + i, s._file)) // photo per service / product
  for (const [k, f] of Object.entries(card._files || {})) if (f) fd.append(k, f)
  for (const [k, on] of Object.entries(card._remove || {})) if (on) fd.append('remove_' + k, '1')
  for (const [k, v] of Object.entries(extra)) fd.append(k, v)
  const iconSrc = img(card, 'logo') || img(card, 'photo')
  if (iconSrc && (card._files?.logo || card._files?.photo || !card.icon)) {
    const icon = await makeIcon(iconSrc, !!img(card, 'logo'), card.primary)
    if (icon) fd.append('icon', icon, 'icon.png')
  }
  return fd
}

// phone photos are huge: scale down to max 1200px WEBP before upload (keeps logo transparency)
export function shrink(file, max = 1200) {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file), im = new Image()
    im.onload = () => {
      const r = Math.min(1, max / Math.max(im.width, im.height))
      const c = document.createElement('canvas')
      c.width = Math.round(im.width * r); c.height = Math.round(im.height * r)
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      c.toBlob(b => resolve(b ? new File([b], 'image.webp', { type: 'image/webp' }) : file), 'image/webp', 0.86)
    }
    im.onerror = () => { URL.revokeObjectURL(url); resolve(null) }
    im.src = url
  })
}

// 512x512 PNG used as the installed app's home-screen icon
function makeIcon(src, isLogo, color) {
  return new Promise(resolve => {
    const im = new Image()
    im.onload = () => {
      const S = 512, c = document.createElement('canvas')
      c.width = c.height = S
      const x = c.getContext('2d')
      x.fillStyle = isLogo ? '#ffffff' : color || '#0b3a8f'
      x.fillRect(0, 0, S, S)
      const box = isLogo ? S * 0.78 : S
      const r = isLogo ? Math.min(box / im.width, box / im.height) : Math.max(S / im.width, S / im.height)
      const w = im.width * r, h = im.height * r
      x.drawImage(im, (S - w) / 2, (S - h) / 2, w, h)
      c.toBlob(resolve, 'image/png')
    }
    im.onerror = () => resolve(null)
    im.src = src
  })
}
