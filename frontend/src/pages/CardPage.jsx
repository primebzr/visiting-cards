import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { APP, api } from '../api'
import { emptyCard, themeVars } from '../themes'
import CardView from '../components/CardView'

export default function CardPage() {
  const { slug = APP.slug } = useParams()
  const [s, setS] = useState({ loading: true })

  useEffect(() => {
    api.get('card', { slug })
      .then(d => setS({ card: { ...emptyCard(d.card.theme), ...d.card }, stats: d.stats }))
      .catch(e => setS({ error: e.status === 404 ? 'This card was not found or is not live yet.' : e.message }))
  }, [slug])

  useEffect(() => {
    if (!s.card) return
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', themeVars(s.card)['--p'])
  }, [s.card])

  if (s.loading) return <div className="center-screen"><div className="spinner" /></div>
  if (s.error) return <div className="center-screen"><div className="box narrow"><h2>Card unavailable</h2><p>{s.error}</p></div></div>
  return (
    <div className="card-page" style={themeVars(s.card)}>
      {s.card.status !== 'approved' && <div className="admin-flag">Admin preview - this card is {s.card.status}</div>}
      <CardView card={s.card} stats={s.stats} url={s.card.url} />
    </div>
  )
}
