import { useEffect, useState } from 'react'
import * as F from 'react-icons/fa6'
import { api, shrink } from '../api'
import SeoPreview from '../components/SeoPreview'

const PAGES = { home: 'Home page', create: 'Create My Card', customers: 'Customers page', blog: 'Blog', how: 'How it works', about: 'About us', contact: 'Contact us', faq: 'FAQ', privacy: 'Privacy Policy', terms: 'Terms & Conditions', refund: 'Refund Policy' }
const TABS = [['pages', 'Pages', F.FaFileLines], ['google', 'Google & tracking', F.FaGoogle], ['business', 'Business info', F.FaStore], ['faq', 'FAQ', F.FaCircleQuestion]]
const ORG = [['name', 'Business name'], ['phone', 'Phone'], ['email', 'Email'], ['address', 'Address'], ['city', 'City'], ['state', 'State'], ['pincode', 'PIN code'],
  ['instagram', 'Instagram page link'], ['facebook', 'Facebook page link'], ['youtube', 'YouTube channel link'], ['linkedin', 'LinkedIn page link']]
const fits = (s, lo, hi) => s.length >= lo && s.length <= hi

// Admin -> SEO: Google texts for every website page, verification + Analytics, business details and FAQ (used for Google's rich results)
export default function AdminSeo() {
  const [d, setD] = useState(null) // { seo, defaults, urls, site, ogUrl }
  const [s, setS] = useState(null)
  const [tab, setTab] = useState('pages')
  const [og, setOg] = useState(null) // new share image: { file, url }
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const load = () => api.get('seoGet').then(r => { setD(r); setS(r.seo); setOg(null) }).catch(e => setMsg({ err: e.message }))
  useEffect(() => { load() }, [])
  if (!s) return msg?.err ? <div className="alert err">{msg.err}</div> : <div className="spinner" />

  const set = (k, v) => setS({ ...s, [k]: v })
  const setPage = (p, k, v) => setS({ ...s, pages: { ...s.pages, [p]: { ...s.pages[p], [k]: v } } })
  const setFaq = (i, j, v) => set('faq', s.faq.map((f, n) => n === i ? (j ? [f[0], v] : [v, f[1]]) : f))
  async function save() {
    setBusy(true); setMsg(null)
    const fd = new FormData()
    fd.append('seo', JSON.stringify(s))
    if (og?.file) fd.append('ogImage', og.file, 'share.webp')
    try { await api.post('seoSave', fd); setMsg({ ok: 'SEO settings saved - live on the website now.' }); load() } catch (x) { setMsg({ err: x.message }) }
    setBusy(false)
  }

  const checks = [
    [!s.noindex, 'Google is allowed to show the website'],
    [!!s.google, 'Google Search Console connected (verification code added)'],
    [!!s.ga, 'Google Analytics connected'],
    [Object.values(s.pages).every(p => fits(p.title, 30, 60)), 'Every page title is 30-60 characters'],
    [Object.values(s.pages).every(p => fits(p.description, 70, 160)), 'Every page description is 70-160 characters'],
    [!!s.pages.home.keywords, 'Home page keywords added'],
    [!!(s.org.address && s.org.city), 'Business address and city added (helps local search)'],
    [!!(s.ogImage || og), 'Share image added (shows when the link is shared on WhatsApp / Facebook)'],
    [s.faq.length >= 4, 'At least 4 FAQ questions (can show in Google results)'],
    [!!(s.org.instagram || s.org.facebook || s.org.youtube), 'Social media pages linked'],
  ]
  const score = Math.round(checks.filter(c => c[0]).length / checks.length * 100)

  return <div className="seo">
    <div className="seo-top">
      <div className="seo-score" style={{ '--p': score }}><b>{score}</b><small>SEO score</small></div>
      <ul className="seo-checks">{checks.map(([ok, t]) => <li key={t} className={ok ? 'ok' : ''}>{ok ? <F.FaCircleCheck /> : <F.FaCircleExclamation />} {t}</li>)}</ul>
    </div>

    <div className="adm-chips">
      {TABS.map(([k, l, I]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><I /> {l}</button>)}
    </div>

    {tab === 'pages' && Object.entries(PAGES).map(([p, label]) => <section key={p} className="panel seo-page">
      <h3><F.FaFileLines /> {label} <a href={d.urls[p]}>Open</a></h3>
      {p === 'home' && <label className="f"><span>Main heading (H1) - shown at the top of the home page</span><input maxLength={120} value={s.h1} onChange={e => set('h1', e.target.value)} /></label>}
      <label className="f"><span>Google title</span><input maxLength={120} placeholder={d.defaults.pages[p].title} value={s.pages[p].title} onChange={e => setPage(p, 'title', e.target.value)} /></label>
      <label className="f"><span>Google description</span><textarea rows={3} maxLength={320} placeholder={d.defaults.pages[p].description} value={s.pages[p].description} onChange={e => setPage(p, 'description', e.target.value)} /></label>
      <label className="f"><span>Keywords (comma separated)</span><input maxLength={300} placeholder="e.g. nfc visiting card delhi, digital business card" value={s.pages[p].keywords} onChange={e => setPage(p, 'keywords', e.target.value)} /></label>
      <SeoPreview title={s.pages[p].title} description={s.pages[p].description} url={d.urls[p]} />
    </section>)}

    {tab === 'google' && <>
      <section className="panel">
        <h3><F.FaGoogle /> Google Search Console</h3>
        <p className="hint">1. Open <a href="https://search.google.com/search-console">Google Search Console</a> and add your website (URL prefix).
          2. Choose <b>HTML tag</b>, copy it and paste it below, then Save. 3. Click Verify in Search Console. 4. Under <b>Sitemaps</b> submit the sitemap link below.</p>
        <label className="f"><span>Google verification (paste the whole tag or just the code)</span><input value={s.google} placeholder='<meta name="google-site-verification" content="...">' onChange={e => set('google', e.target.value)} /></label>
        <label className="f"><span>Bing verification (optional)</span><input value={s.bing} placeholder='<meta name="msvalidate.01" content="...">' onChange={e => set('bing', e.target.value)} /></label>
        <div className="seo-links">
          <span><b>Sitemap:</b> <a href={`${d.site}sitemap.xml`}>{d.site}sitemap.xml</a></span>
          <span><b>Robots:</b> <a href={`${d.site}robots.txt`}>{d.site}robots.txt</a></span>
        </div>
        <p className="hint">The sitemap updates itself: every live card is added automatically.</p>
      </section>
      <section className="panel">
        <h3><F.FaChartLine /> Google Analytics</h3>
        <p className="hint">Create a GA4 property at <a href="https://analytics.google.com">analytics.google.com</a> and paste its Measurement ID (starts with G-) or Google tag ID (starts with GTM- or GT-). Only the ID, not the whole code.</p>
        <label className="f"><span>Measurement ID</span><input value={s.ga} placeholder="G-XXXXXXXXXX or GTM-XXXXXXX" onChange={e => set('ga', e.target.value.trim().toUpperCase())} /></label>
      </section>
      <section className="panel">
        <h3><F.FaImage /> Share image</h3>
        <p className="hint">Shown when your website link is shared on WhatsApp, Facebook or X. Best size 1200 × 630.</p>
        <div className="seo-og">
          {(og?.url || d.ogUrl) ? <img src={og?.url || d.ogUrl} alt="" /> : <span><F.FaImage /></span>}
          <label className="btn sm light">{og || d.ogUrl ? 'Change image' : 'Upload image'}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async e => { const f = e.target.files[0] && await shrink(e.target.files[0], 1200); if (f) setOg({ file: f, url: URL.createObjectURL(f) }); e.target.value = '' }} /></label>
        </div>
      </section>
      <section className="panel">
        <h3><F.FaCode /> Advanced</h3>
        <label className="check"><input type="checkbox" checked={!s.nofest} onChange={e => set('nofest', !e.target.checked)} /> Festival decorations: greeting bar, lights and falling diyas / snow on festival days (automatic)</label>
        <label className="check"><input type="checkbox" checked={s.noindex} onChange={e => set('noindex', e.target.checked)} /> Hide the whole website from Google (only while testing - keep this OFF when live)</label>
        <label className="f"><span>Extra code for the &lt;head&gt; of every public page (e.g. Facebook Pixel) - only paste code you trust</span>
          <textarea rows={4} value={s.headCode} onChange={e => set('headCode', e.target.value)} placeholder="<script>...</script>" /></label>
      </section>
    </>}

    {tab === 'business' && <section className="panel">
      <h3><F.FaStore /> Your business (for Google)</h3>
      <p className="hint">Sent to Google as your business details - fill in your real address and city to show up in local searches.</p>
      <div className="grid">{ORG.map(([k, l]) => <label key={k} className="f"><span>{l}</span><input value={s.org[k]} onChange={e => set('org', { ...s.org, [k]: e.target.value })} /></label>)}</div>
    </section>}

    {tab === 'faq' && <section className="panel">
      <h3><F.FaCircleQuestion /> Questions people ask</h3>
      <p className="hint">Shown on the home page and sent to Google - they can appear as drop-down answers in search results.</p>
      {s.faq.map((f, i) => <div key={i} className="seo-faq">
        <span className="seo-faq-n">{i + 1}</span>
        <div>
          <input placeholder="Question" value={f[0]} onChange={e => setFaq(i, 0, e.target.value)} />
          <textarea rows={2} placeholder="Answer" value={f[1]} onChange={e => setFaq(i, 1, e.target.value)} />
        </div>
        <div className="seo-faq-acts">
          <button type="button" disabled={!i} onClick={() => { const a = [...s.faq];[a[i - 1], a[i]] = [a[i], a[i - 1]]; set('faq', a) }} aria-label="Move up"><F.FaArrowUp /></button>
          <button type="button" onClick={() => set('faq', s.faq.filter((_, n) => n !== i))} aria-label="Remove"><F.FaTrash /></button>
        </div>
      </div>)}
      {s.faq.length < 20 && <button type="button" className="btn sm light" onClick={() => set('faq', [...s.faq, ['', '']])}><F.FaPlus /> Add question</button>}
    </section>}

    {msg && <div className={`alert ${msg.ok ? 'ok' : 'err'}`}>{msg.ok || msg.err}</div>}
    <button className="btn full big save-btn" disabled={busy} onClick={save}>{busy ? 'Saving...' : <><F.FaFloppyDisk /> Save SEO settings</>}</button>
  </div>
}
