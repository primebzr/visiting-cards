import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { APP, api } from '../api'
import { emptyCard, themeVars } from '../themes'
import CardView from '../components/CardView'
import Lost from '../components/Lost'

// the card sent with the page (index.php) shows at once - no spinner for visitors or Google; the API call still counts the view
const first = slug => APP.card && APP.card.slug === slug ? { card: { ...emptyCard(APP.card.theme), ...APP.card }, stats: APP.cardStats || {} } : { loading: true }

export default function CardPage() {
  const { slug = APP.slug } = useParams()
  const [s, setS] = useState(() => first(slug))

  useEffect(() => {
    setS(v => v.card && v.card.slug === slug ? v : first(slug))
    api.get('card', { slug })
      .then(d => setS({ card: { ...emptyCard(d.card.theme), ...d.card }, stats: d.stats }))
      .catch(e => setS(v => v.card && v.card.slug === slug && e.status !== 404 ? v : { error: e.status === 404 ? 'This card was not found or is not live yet.' : e.message, code: e.status === 404 ? 404 : null }))
  }, [slug])

  useEffect(() => {
    if (!s.card) return
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', themeVars(s.card)['--p'])
  }, [s.card])

  if (s.loading) return <div className="center-screen"><div className="spinner" /></div>
  if (s.error) return <Lost title="Card not available" text={s.error} code={s.code} />
  return (
    <div className="card-page" style={themeVars(s.card)}>
      {s.card.status && s.card.status !== 'approved' && <div className="admin-flag">Admin preview - this card is {s.card.status}</div>}
      <CardView card={s.card} stats={s.stats} url={s.card.url} />
    </div>
  )
}