import { useEffect, useState } from 'react'
import * as F from 'react-icons/fa6'
import { api, shrink, uploadUrl } from '../api'
import { dataToFile, fileToData, useDraft } from '../draft'

const LABELS = ['', 'Terrible', 'Bad', 'Average', 'Good', 'Excellent']
const SORTS = { recent: 'Most recent', helpful: 'Most helpful', high: 'Highest rating', low: 'Lowest rating' }
const tone = r => (r >= 4 ? 'good' : r === 3 ? 'ok' : 'bad')
const date = s => new Date(String(s).replace(' ', 'T')).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const Badge = ({ r }) => <span className={`rb rb-${tone(r)}`}>{r} <F.FaStar /></span>

// Ratings & Reviews (like shopping sites): summary, star bars, customer photos, sortable list, write-a-review with photos.
// Without `card` it shows reviews of the website (landing page); with `card` (a slug) the reviews of that customer card.
// limit = show only that many reviews until "Show all" is tapped (the home page keeps it short)
export default function Testimonials({ card, preview = false, limit = 0 }) {
  const [all, setAll] = useState(!limit)
  const [d, setD] = useState(null)            // summary: count, avg, dist, gallery, photoCount
  const [list, setList] = useState({ items: [], page: 0, more: false, loading: true })
  const [sort, setSort] = useState('recent')
  const [withPhotos, setWithPhotos] = useState(false)
  const [voted, setVoted] = useState([])
  const [viewer, setViewer] = useState(null) // { list, i }
  const [writing, setWriting] = useState(false)

  // page 1 also brings the summary; "Show more" appends the next 5
  function load(p) {
    setList(v => ({ ...v, loading: true }))
    api.get('testimonials', { p, sort, ...(withPhotos ? { photos: 1 } : {}), ...(card ? { card } : {}) })
      .then(r => {
        if (p === 1) { setD(v => (v && withPhotos) ? v : r); setVoted(r.voted || []) }
        setList(v => ({ items: p === 1 ? r.items : [...v.items, ...r.items], page: p, more: r.more, loading: false }))
      })
      .catch(() => { setD(v => v || { count: 0, avg: 0, dist: {}, gallery: [], photoCount: 0 }); setList(v => ({ ...v, loading: false })) })
  }
  useEffect(() => { load(1) }, [sort, withPhotos]) // eslint-disable-line react-hooks/exhaustive-deps
  const allPhotos = d?.gallery || []

  async function helpful(r) {
    if (voted.includes(r.id)) return
    const res = await api.post('helpful', { id: r.id }).catch(() => null)
    if (!res) return
    setVoted([...voted, r.id])
    setList(v => ({ ...v, items: v.items.map(x => x.id === r.id ? { ...x, helpful: res.helpful } : x) }))
  }

  if (!d) return null
  const Wrap = card ? CardWrap : SiteWrap
  return (
    <Wrap>
        <div className="rv-head">
          <div>{!card && <span className="kicker">Testimonials</span>}<h2 className={card ? 'rv-title' : 's-title left'}>Ratings & Reviews</h2></div>
          {!preview && <button className="btn" onClick={() => setWriting(true)}><F.FaPenToSquare /> Write a Review</button>}
        </div>

        <div className="rv-box">
          <div className="rv-summary">
            <div className="rv-score">
              <b>{d.count ? d.avg.toFixed(1) : '-'} <F.FaStar /></b>
              <small>{d.count.toLocaleString('en-IN')} Rating{d.count === 1 ? '' : 's'} &amp; Review{d.count === 1 ? '' : 's'}</small>
            </div>
            <div className="rv-bars">
              {[5, 4, 3, 2, 1].map(s => {
                const n = d.dist[s] || 0
                return <div key={s} className="rv-bar">
                  <span>{s} <F.FaStar /></span>
                  <i><em className={`rb-${tone(s)}`} style={{ width: d.count ? `${(n / d.count) * 100}%` : 0 }} /></i>
                  <small>{n}</small>
                </div>
              })}
            </div>
            {allPhotos.length > 0 && <div className="rv-gallery">
              <small>Customer photos ({d.photoCount})</small>
              <div>{allPhotos.slice(0, 6).map((p, i) => (
                <button key={p} onClick={() => setViewer({ list: allPhotos, i })} aria-label="View photo">
                  <img src={uploadUrl(p)} alt="" loading="lazy" />
                  {i === 5 && d.photoCount > 6 && <span>+{d.photoCount - 6}</span>}
                </button>))}</div>
            </div>}
          </div>

          {d.count > 0 && all && <div className="rv-tools">
            <label>Sort by <select value={sort} onChange={e => setSort(e.target.value)}>
              {Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select></label>
            <button className={`chip ${withPhotos ? 'on' : ''}`} onClick={() => setWithPhotos(!withPhotos)}><F.FaCamera /> With photos</button>
          </div>}

          {!d.count && <p className="rv-empty">No reviews yet. Be the first to share your experience!</p>}
          {(all ? list.items : list.items.slice(0, limit)).map(r => (
            <article key={r.id} className="rv-item">
              <div className="rv-line"><Badge r={r.rating} />{r.title && <b>{r.title}</b>}</div>
              <p>{r.text}</p>
              {r.photos.length > 0 && <div className="rv-imgs">
                {r.photos.map((p, i) => <button key={p} onClick={() => setViewer({ list: r.photos, i })} aria-label="View photo"><img src={uploadUrl(p)} alt="" loading="lazy" /></button>)}
              </div>}
              <div className="rv-meta">
                <span className="rv-who">
                  <span className="rv-av">{r.photo ? <img src={uploadUrl(r.photo)} alt="" loading="lazy" /> : (r.name || '?')[0]}</span>
                  <span><b>{r.name}</b>{r.business && <>, {r.business}</>}</span>
                  {r.verified && <span className="rv-ver"><F.FaCircleCheck /> Verified Customer</span>}
                  <span className="rv-date">{date(r.created)}</span>
                </span>
                <button className={`rv-help ${voted.includes(r.id) ? 'on' : ''}`} onClick={() => helpful(r)} aria-label="Mark helpful">
                  <F.FaThumbsUp /> {r.helpful || 0}
                </button>
              </div>
            </article>
          ))}
          {withPhotos && !list.loading && !list.items.length && <p className="rv-empty">No reviews with photos yet.</p>}
          {!all && (list.items.length > limit || list.more) && <button className="rv-more" onClick={() => setAll(true)}>Show all {d.count} reviews <F.FaChevronDown /></button>}
          {all && list.more && <button className="rv-more" disabled={list.loading} onClick={() => load(list.page + 1)}>
            {list.loading ? 'Loading...' : <>Show more reviews <F.FaChevronDown /></>}</button>}
        </div>

      {viewer && <div className="rv-viewer" onClick={() => setViewer(null)}>
        <button className="rv-vx" aria-label="Close"><F.FaXmark /></button>
        {viewer.list.length > 1 && <button className="rv-nav l" aria-label="Previous" onClick={e => { e.stopPropagation(); setViewer({ ...viewer, i: (viewer.i - 1 + viewer.list.length) % viewer.list.length }) }}><F.FaChevronLeft /></button>}
        <img src={uploadUrl(viewer.list[viewer.i])} alt="" onClick={e => e.stopPropagation()} />
        {viewer.list.length > 1 && <button className="rv-nav r" aria-label="Next" onClick={e => { e.stopPropagation(); setViewer({ ...viewer, i: (viewer.i + 1) % viewer.list.length }) }}><F.FaChevronRight /></button>}
        <small>{viewer.i + 1} / {viewer.list.length}</small>
      </div>}

      {writing && <WriteReview card={card} onClose={() => { setWriting(false); load(1) }} />}
    </Wrap>
  )
}

const SiteWrap = ({ children }) => <section id="reviews" className="s-sec"><div className="wrap">{children}</div></section>
const CardWrap = ({ children }) => <div className="rv-card">{children}</div>

function WriteReview({ card, onClose }) {
  useEffect(() => { const k = e => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  // kept as a draft on this phone until submitted; _photos = picked photos as data URLs
  const [f, setF, clearDraft] = useDraft(`review:${card || 'site'}`, { rating: 0, title: '', text: '', name: '', business: '', _photos: [] })
  const photos = f._photos
  const setPhotos = p => setF(v => ({ ...v, _photos: typeof p === 'function' ? p(v._photos) : p }))
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function add(files) {
    const room = 4 - photos.length
    const picked = []
    for (const file of [...files].slice(0, room)) {
      const s = await shrink(file, 1200)
      if (s) picked.push(await fileToData(s))
    }
    setPhotos(p => [...p, ...picked])
  }
  async function send(e) {
    e.preventDefault()
    if (!f.rating) return setMsg({ err: 'Please tap the stars to rate us' })
    setBusy(true); setMsg(null)
    const fd = new FormData()
    const { _photos, ...fields } = f
    Object.entries({ ...fields, ...(card ? { slug: card } : {}) }).forEach(([k, v]) => fd.append(k, v))
    for (const [i, p] of _photos.entries()) fd.append('photos[]', await dataToFile(p), `photo${i}.webp`)
    try { await api.post('testimonial', fd); clearDraft(); setMsg({ ok: true }) } catch (x) { setMsg({ err: x.message }) }
    setBusy(false)
  }

  return (
    <div className="auth-bg" onClick={onClose}>
      <form className="auth wr" onClick={e => e.stopPropagation()} onSubmit={send}>
        <button type="button" className="auth-x" onClick={onClose} aria-label="Close"><F.FaXmark /></button>
        {msg?.ok ? <div className="wr-done">
          <F.FaCircleCheck />
          <h2>Thank you for your review!</h2>
          <p>Your review is now live. Thank you for sharing your experience.</p>
          <button type="button" className="btn" onClick={onClose}>Done</button>
        </div> : <>
          <h2 className="wr-title">Rate & review us</h2>
          <div className="wr-stars">
            {[1, 2, 3, 4, 5].map(i => <button type="button" key={i} aria-label={`${i} star`} className={f.rating >= i ? `on rb-${tone(f.rating)}` : ''}
              onClick={() => setF({ ...f, rating: i })}><F.FaStar /></button>)}
            <span className={f.rating ? `wr-label t-${tone(f.rating)}` : 'wr-label'}>{LABELS[f.rating] || 'Tap to rate'}</span>
          </div>
          <label className="f"><span>Review title</span><input maxLength={120} placeholder="e.g. Very useful card" value={f.title} onChange={set('title')} /></label>
          <label className="f"><span>Your review *</span><textarea required rows={4} maxLength={1000} placeholder="What did you like? How has it helped your business?" value={f.text} onChange={set('text')} /></label>
          <div className="f"><span>Add photos (up to 4)</span>
            <div className="wr-photos">
              {photos.map((p, i) => <div key={i} className="wr-ph"><img src={p} alt="" />
                <button type="button" aria-label="Remove photo" onClick={() => setPhotos(photos.filter((_, j) => j !== i))}><F.FaXmark /></button></div>)}
              {photos.length < 4 && <label className="wr-add"><F.FaCamera /><small>Add</small>
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={e => { add(e.target.files); e.target.value = '' }} /></label>}
            </div>
          </div>
          <div className="wr-grid">
            <label className="f"><span>Your name *</span><input required maxLength={80} value={f.name} onChange={set('name')} /></label>
            <label className="f"><span>Business / city</span><input maxLength={120} value={f.business} onChange={set('business')} /></label>
          </div>
          {msg?.err && <div className="alert err">{msg.err}</div>}
          <button className="btn full big" disabled={busy}>{busy ? 'Submitting...' : 'Submit Review'}</button>
        </>}
      </form>
    </div>
  )
}
