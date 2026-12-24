import { useEffect, useRef, useState } from 'react'

// Unsent form drafts: what someone typed stays (closing the form, going back, refreshing, even closing the browser)
// until the form is submitted. Kept in this browser only. Keys starting with "_" hold photos as data URLs and are
// dropped first when the browser storage is full.
const K = k => 'draft:' + k
export function loadDraft(key) {
  try { return JSON.parse(localStorage.getItem(K(key))) } catch { return null }
}
export function saveDraft(key, v) {
  try { localStorage.setItem(K(key), JSON.stringify(v)) } catch {
    try { localStorage.setItem(K(key), JSON.stringify(v, (k, x) => k.startsWith('_') && k !== '_remove' ? undefined : x)) } catch { /* storage off */ }
  }
}
export function clearDraft(key) {
  try { localStorage.removeItem(K(key)) } catch { /* storage off */ }
}

// useState that is saved as a draft while it differs from `initial`; `override` wins over the saved draft (e.g. the cart items)
export function useDraft(key, initial, override = {}) {
  const first = useRef(JSON.stringify(initial))
  const [v, setV] = useState(() => ({ ...initial, ...(key && loadDraft(key)), ...override }))
  useEffect(() => {
    if (!key) return
    if (JSON.stringify(v) === first.current) clearDraft(key); else saveDraft(key, v)
  }, [key, v])
  return [v, setV, () => clearDraft(key)]
}

export const fileToData = f => new Promise(r => { const rd = new FileReader(); rd.onload = () => r(rd.result); rd.onerror = () => r(''); rd.readAsDataURL(f) })
export async function dataToFile(url) {
  const b = await (await fetch(url)).blob()
  return new File([b], 'image.' + (b.type.split('/')[1] || 'webp'), { type: b.type })
}

// card editor draft: plain fields + images picked but not uploaded yet (as data URLs)
export async function cardToDraft(card) {
  const plain = o => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('_')))
  const d = { ...plain(card), _remove: card._remove, _imgs: {} }
  for (const [k, f] of Object.entries(card._files || {})) if (f) d._imgs[k] = await fileToData(f)
  d.services = await Promise.all((card.services || []).map(async s => s._file ? { ...plain(s), _data: await fileToData(s._file) } : plain(s)))
  return d
}
export async function cardFromDraft({ _imgs = {}, ...c }) {
  c._files = {}; c._blobs = {}
  for (const [k, u] of Object.entries(_imgs)) { c._files[k] = await dataToFile(u); c._blobs[k] = u }
  c.services = await Promise.all((c.services || []).map(async ({ _data, ...s }) => _data ? { ...s, _file: await dataToFile(_data), _blob: _data } : s))
  return c
}

// saves a card editor's draft (after a short pause in typing) once the user has changed something
export function useCardDraft(key, card, dirty) {
  useEffect(() => {
    if (!key || !card || !dirty) return
    const t = setTimeout(() => cardToDraft(card).then(d => saveDraft(key, d)), 500)
    return () => clearTimeout(t)
  }, [key, card, dirty])
}
