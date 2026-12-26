import { Link } from 'react-router-dom'
import * as F from 'react-icons/fa6'
import { APP } from '../api'
import Brand from './Brand'
import WhatsAppFab from './WhatsAppFab'
import '../pages/landing.css'

// "not found" screen for a missing page or a card that is not live: logo + a way back, never a dead end
// code: the big number on top (404 = not found); null for other problems (no internet...)
export default function Lost({ title = 'Page not found', text = 'This page does not exist or was moved.', code = 404 }) {
  return <div className="site lp center-screen lost">
    <div className="box narrow lost-box">
      <Brand />
      {code && <b className="lost-code" aria-hidden="true">{code}</b>}
      <h1>{title}</h1>
      <p>{text}</p>
      <div className="lost-acts">
        <Link className="btn" to="/"><F.FaHouse /> Home</Link>
        <a className="btn light" href={APP.base + 'cards'}><F.FaAddressCard /> Browse cards</a>
        <Link className="btn light" to="/create-my-card"><F.FaPlus /> Create My Card</Link>
      </div>
    </div>
    <WhatsAppFab />
  </div>
}
