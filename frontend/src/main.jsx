import { Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { APP } from './api'
import CardPage from './pages/CardPage'
import OfflineBar from './components/OfflineBar'
import Lost from './components/Lost'
import './styles.css'
import './fx.css'
import './components/pick.css'
import { startFx } from './fx'

startFx()

// creator & admin pages load separately so card pages stay light on mobile data
const Home = lazy(() => import('./pages/Home'))
const Admin = lazy(() => import('./pages/Admin'))
const OwnerFill = lazy(() => import('./pages/OwnerFill'))
const Login = lazy(() => import('./pages/Login'))
const Start = lazy(() => import('./pages/Start'))
const Designs = lazy(() => import('./pages/Designs'))
const Pay = lazy(() => import('./pages/Pay'))

// keep the install prompt for our own "Add to Home Screen" button
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault()
  window.__bip = e
  window.dispatchEvent(new Event('bip'))
})
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(APP.base + 'sw.js', { scope: APP.base }).catch(() => {})
}

const NotFound = () => <Lost />
const Loading = () => <div className="center-screen"><div className="spinner" /></div>

createRoot(document.getElementById('root')).render(
  <BrowserRouter basename={APP.base.replace(/\/$/, '') || '/'}>
    <OfflineBar />
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={APP.slug ? <CardPage /> : <Home />} />
        <Route path="/c/:slug" element={<CardPage />} />
        <Route path="/admin/*" element={<Admin />} />
        <Route path="/account" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Login />} />
        <Route path="/fill/:token" element={<OwnerFill />} />
        <Route path="/dashboard/*" element={<Navigate to="/" replace />} />
        <Route path="/create-my-card" element={<Start />} />
        <Route path="/customers" element={<Designs />} />
        <Route path="/payment" element={<Pay />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  </BrowserRouter>
)
