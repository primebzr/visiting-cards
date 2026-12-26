import { APP } from '../api'

// How a page shows up in Google: site icon + name, link, title, description and (for cards) the photo / logo thumbnail,
// with length checks (Google cuts titles ~60 and descriptions ~160 characters)
export default function SeoPreview({ title, description, url, image, hint }) {
  const meter = (n, lo, hi) => n === 0 ? 'bad' : n < lo || n > hi ? 'ok' : 'good'
  return <div className="seo-prev">
    <div className="seo-site">
      <img src="brand/emblem-sm.png" alt="" width="26" height="26" />
      <span><b>{APP.siteName}</b><small className="seo-url">{url}</small></span>
    </div>
    <div className="seo-main">
      <div>
        <b className="seo-t">{title || 'No title'}</b>
        <p className="seo-d">{description || 'No description - Google will pick some text from the page.'}</p>
      </div>
      {image && <img className="seo-thumb" src={image} alt="" />}
    </div>
    {hint && <p className="seo-hint">{hint}</p>}
    <div className="seo-len">
      <span className={meter(title.length, 30, 60)}>Title {title.length}/60</span>
      <span className={meter(description.length, 70, 160)}>Description {description.length}/160</span>
    </div>
  </div>
}

// the card's automatic Google title / description (same rules as the server, index.php) - used when admin leaves them empty
export function cardSeo(card) {
  const city = (card.address || '').split(',').pop().trim()
  const biz = card.business && card.business !== card.name ? card.business : ''
  const where = [biz, city && !biz.toLowerCase().includes(city.toLowerCase()) ? city : ''].filter(Boolean).join(', ')
  const text = [card.tagline, card.about].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
  return {
    title: `${card.name || ''}${card.title ? ' - ' + card.title : ''}${where ? ' | ' + where : ''}`,
    description: text.length > 160 ? text.slice(0, 159).trimEnd() + '…' : text,
  }
}
