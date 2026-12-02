import { useEffect, useRef, useState } from 'react'
import FoodPhoto from '../components/FoodPhoto'
import FindNearby from '../components/FindNearby'
import { getFood, getFoods } from '../api/foods'
import { categories, categoryLabel, formatPrice } from '../foodPresentation'
import useSessionState from '../hooks/useSessionState'
import { category, id, ids, readSession, text, writeSession } from '../state/session'
import './LibraryPage.css'

const SORTS = [['none', 'Default'], ['asc', 'Cheapest first'], ['desc', 'Priciest first']]
const SPICE = ['Not spicy', 'Medium', 'Hot']
const HUNGER = ['', 'Light', 'Filling', 'Very filling']
const fold = value => value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')
const number = i => 'No. ' + String(i + 1).padStart(3, '0')

// Library: every dish, like a field guide. Search, filter and sort happen here in the
// browser (GET /api/foods once); the detail page loads one dish (GET /api/foods/:id).
export default function LibraryPage({ onNavigate }) {
  const [foods, setFoods] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reload, setReload] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    getFoods({ signal: controller.signal }).then(response => {
      if (controller.signal.aborted) return
      if (response.error) setLoadError(response.error.message)
      else setFoods(response.data)
      setLoading(false)
    })
    return () => controller.abort()
  }, [reload])

  const [query, setQuery] = useSessionState('codex:query', '', text)
  const [cat, setCat] = useSessionState('codex:category', '', value => value === '' || category(value))
  const [sort, setSort] = useSessionState('codex:sort', 'none', value => SORTS.some(([key]) => key === value))
  const [openId, setOpenId] = useSessionState('codex:open', null, value => value === null || id(value))
  // Open the first dish so the right page is never empty.
  useEffect(() => { if (!openId && foods[0]) setOpenId(foods[0]._id) }, [foods, openId, setOpenId])

  const q = fold(query.trim())
  let list = foods.filter(food => (!cat || food.category === cat) && (!q || fold(food.name).includes(q)))
  if (sort !== 'none') list = [...list].sort((a, b) => sort === 'asc' ? a.price - b.price : b.price - a.price)
  const openIndex = foods.findIndex(food => food._id === openId)

  // Detail: fetch the full record of the chosen dish.
  const [detail, setDetail] = useState(null)
  const [detailError, setDetailError] = useState('')
  const detailRef = useRef(null)
  useEffect(() => {
    if (!openId) return
    const controller = new AbortController()
    getFood(openId, { signal: controller.signal }).then(response => {
      if (controller.signal.aborted) return
      if (response.error) { setDetailError(response.error.message); setDetail(null) }
      else { setDetail(response.data); setDetailError('') }
    })
    return () => controller.abort()
  }, [openId])
  const shown = detail && detail._id === openId ? detail : foods[openIndex] // show list data while the detail loads

  function open(food) {
    setOpenId(food._id)
    if (window.innerWidth <= 860) requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  function toTower(food) {
    writeSession('roll:budget', Math.min(300000, Math.max(20000, Math.ceil(food.price / 5000) * 5000)), () => true)
    onNavigate('roll')
  }
  function toTable(food) {
    const current = readSession('group:selected', [], ids)
    if (!current.includes(food._id) && current.length < 12) writeSession('group:selected', [...current, food._id], ids)
    onNavigate('group')
  }

  return (
    <main id="main-content" className="lb">
      <div className="lb-book">
        <section className="lb-page lb-page--left">
          <button type="button" className="lb-link lb-back" onClick={() => onNavigate('home')}>← Back to the map</button>
          <div className="lb-between"><h1 tabIndex={-1} data-page-title>Library</h1><span className="lb-muted">{foods.length} dishes recorded</span></div>

          <label className="lb-small" htmlFor="lb-search">Search a dish</label>
          <input id="lb-search" className="lb-search" autoComplete="off" placeholder="e.g. pho" value={query} onChange={event => setQuery(event.target.value)} />
          <div className="lb-chips" role="group" aria-label="Category">
            {[['', 'All']].concat(categories).map(([key, label]) => (
              <button type="button" key={key || 'all'} className="lb-chip" aria-pressed={cat === key} onClick={() => setCat(key)}>{label}</button>
            ))}
          </div>
          <div className="lb-chips lb-sort" role="group" aria-label="Sort by price">
            <span className="lb-small">Sort</span>
            {SORTS.map(([key, label]) => <button type="button" key={key} className="lb-chip" aria-pressed={sort === key} onClick={() => setSort(key)}>{label}</button>)}
          </div>

          {loading ? <p className="lb-muted">Opening the book…</p>
            : loadError ? <p className="lb-notice">{loadError} <button type="button" className="lb-link" onClick={() => { setLoading(true); setLoadError(''); setReload(r => r + 1) }}>Try again</button></p>
              : !list.length ? (
                <div className="lb-empty"><p>{foods.length ? `No dish matches “${query}”.` : 'The book is still empty.'}</p>
                  {(query || cat) && <button type="button" className="lb-link" onClick={() => { setQuery(''); setCat('') }}>Clear the search</button>}</div>
              ) : (
                <div className="lb-grid">
                  {list.map((food, i) => (
                    <button type="button" key={food._id} className="lb-card" aria-pressed={food._id === openId} style={{ '--tilt': `${[-2, 1.5, -1, 2, -1.5, 1][i % 6]}deg` }} onClick={() => open(food)}>
                      <span className="lb-tape" />
                      <FoodPhoto food={food} small />
                      <span className="lb-no">{number(foods.indexOf(food))}</span>
                      <span className="lb-name">{food.name}</span>
                      <span className="lb-price">{formatPrice(food.price)}</span>
                    </button>
                  ))}
                </div>
              )}
        </section>

        <section className="lb-page lb-page--right" ref={detailRef} aria-live="polite">
          {!shown ? (
            <div className="lb-empty"><p>Pick a dish to read its field notes.</p></div>
          ) : (
            <>
              <span className="lb-muted">{number(openIndex)} · {categoryLabel(shown.category)}</span>
              <h2>{shown.name}</h2>
              <b className="lb-money">{formatPrice(shown.price)}</b>
              <div className="lb-photo"><span className="lb-tape" /><FoodPhoto food={shown} /></div>
              <div className="lb-stat"><span>Spicy</span><span className="lb-bar"><i style={{ width: `${shown.spicy / 2 * 100}%` }} /></span><small>{SPICE[shown.spicy]}</small></div>
              <div className="lb-stat"><span>Fullness</span><span className="lb-bar"><i style={{ width: `${shown.fullness / 3 * 100}%` }} /></span><small>{HUNGER[shown.fullness]}</small></div>
              <div className="lb-stat"><span>Price</span><span className="lb-bar"><i style={{ width: `${Math.min(100, Math.round(shown.price / 300000 * 100))}%` }} /></span><small>{formatPrice(shown.price)}</small></div>
              <b className="lb-label">Field notes</b>
              <p className="lb-notes">{shown.description || 'No notes yet. This creature is still a mystery.'}</p>
              {detailError && <p className="lb-notice">{detailError}</p>}
              <div className="lb-acts">
                <button type="button" className="lb-link" onClick={() => toTower(shown)}>Roll at this price</button>
                <FindNearby food={shown} className="lb-link" />
                <button type="button" className="lb-btn" onClick={() => toTable(shown)}>Bring to Round Table</button>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  )
}
