import { useEffect, useRef, useState } from 'react'
import { wakeServer } from './api/foods'
import FoodRollPage from './pages/FoodRollPage'
import KingdomMap from './pages/KingdomMap'
import WelcomePage from './pages/WelcomePage'
import OraclePage from './pages/OraclePage'
import GroupPage from './pages/GroupPage'
import LibraryPage from './pages/LibraryPage'
import AdminPage from './pages/AdminPage'
import Icon from './components/Icon'
import ErrorBoundary from './components/ErrorBoundary'
import { useLocationSearch, modeFromSearch, updateRoute } from './state/navigation'
import './styles/shell.css'
import './styles/theme.css'

const tabs = [
  ['home', 'map', 'Map'], ['roll', 'star', 'Star Tower'], ['oracle', 'oracle', 'Oracle'],
  ['group', 'group', 'Round Table'], ['codex', 'book', 'Library'],
]

export default function App() {
  const search = useLocationSearch()
  const mode = modeFromSearch(search)
  // Server waking up? (see api/foods.js) Show a small note so visitors know to wait.
  const [waking, setWaking] = useState(false)
  useEffect(() => {
    wakeServer()
    const onSlow = event => setWaking(event.detail)
    window.addEventListener('api-slow', onSlow)
    return () => window.removeEventListener('api-slow', onSlow)
  }, [])
  const previousMode = useRef(mode)
  const pendingNavigation = useRef(false)
  useEffect(() => {
    if (previousMode.current === mode) return
    previousMode.current = mode
    pendingNavigation.current = true
    window.scrollTo(0, 0)
    if (pendingNavigation.current) {
      const title = document.querySelector(`[data-route="${mode}"] [data-page-title]`)
      if (title) { title.focus({ preventScroll: true }); pendingNavigation.current = false }
    }
  }, [mode])

  function navigate(next) {
    if (next === mode) return
    pendingNavigation.current = true
    updateRoute({ page: next }, { clear: true })
  }

  return <div className={`kingdom kingdom--${mode}`}>
    <a className="skip-link" href="#main-content">Skip to main content</a>
    <header className="site-header"><div className="site-header__inner">
      <a className="brand" href="?page=welcome" onClick={event => { event.preventDefault(); navigate('welcome') }} aria-label="The Kingdom of What-to-Eat, go to the welcome page"><span className="brand__crest"><Icon name="crest" /></span><span><span className="brand__overline">The Kingdom of</span><span className="brand__name">What-to-Eat</span></span></a>
      <nav aria-label="Food selection navigation">{tabs.map(([key, icon, label]) => <button type="button" key={key} aria-current={mode === key ? 'page' : undefined} onClick={() => navigate(key)}><Icon name={icon} /><span>{label}</span></button>)}</nav>
    </div></header>
    <div key={mode} className="route-stage" data-route={mode}>
      <ErrorBoundary onHome={() => navigate('home')}>
      {mode === 'welcome' ? <WelcomePage onNavigate={navigate} /> : mode === 'home' ? <KingdomMap onNavigate={navigate} /> : mode === 'roll' ? <FoodRollPage onHome={() => navigate('home')} /> : mode === 'oracle' ? <OraclePage onHome={() => navigate('home')} /> : mode === 'group' ? <GroupPage onHome={() => navigate('home')} /> : mode === 'codex' ? <LibraryPage onNavigate={navigate} /> : mode === 'admin' ? <AdminPage onNavigate={navigate} /> : null}
      </ErrorBoundary>
    </div>
    {waking && <p className="waking-note" role="status">The kingdom's kitchen is waking up… the first answer can take up to a minute.</p>}
    <footer className="site-footer"><Icon name="bowl" /><span>The Kingdom of What-to-Eat</span><span aria-hidden="true">·</span><a className="site-footer__link" href="?page=admin" onClick={event => { event.preventDefault(); navigate('admin') }}>Royal Kitchen (staff)</a></footer>
  </div>
}
