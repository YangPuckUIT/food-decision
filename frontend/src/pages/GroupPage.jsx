import { useEffect, useRef, useState } from 'react'
import FoodPhoto from '../components/FoodPhoto'
import { getFoods, getGroupDecision } from '../api/foods'
import { categories, categoryLabel, formatPrice, ready, toggle } from '../foodPresentation'
import useSessionState from '../hooks/useSessionState'
import { budgetDraft, categoryList, ids, optionalFood, snapshotValid } from '../state/session'
import './GroupPage.css'

const MIN_DISHES = 2
const MAX_DISHES = 12
const WHY = { OVER_BUDGET: 'Over budget', TOO_SPICY: 'Too spicy', AVOIDED_CATEGORY: 'The group wants to avoid this' }
// Search ignores Vietnamese accents: "bun bo" finds "Bún Bò Huế".
const fold = text => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function GroupPage({ onHome }) {
  // The menu, loaded once from GET /api/foods
  const [foods, setFoods] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reload, setReload] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    getFoods({ signal: controller.signal }).then(response => {
      if (controller.signal.aborted) return
      if (response.error) setLoadError(response.error.message)
      else setFoods(response.data.filter(ready))
      setLoading(false)
    })
    return () => controller.abort()
  }, [reload])

  // The table's choices (kept when you switch pages)
  const [selected, setSelected] = useSessionState('group:selected', [], ids)
  const [budget, setBudget] = useSessionState('group:budget', 70000, budgetDraft)
  const [noSpicy, setNoSpicy] = useSessionState('group:noSpicy', false, value => typeof value === 'boolean')
  const [avoided, setAvoided] = useSessionState('group:avoided', [], categoryList)
  const [snapshot, setSnapshot] = useSessionState('group:result', null, snapshotValid('group'))
  const [winner, setWinner] = useSessionState('group:winner', null, optionalFood)
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sel, setSel] = useState(0) // finalist in the middle of the arc
  const [spinning, setSpinning] = useState(false)
  const timers = useRef([])
  const request = useRef(null)
  useEffect(() => () => { timers.current.forEach(clearTimeout); request.current?.abort() }, [])

  const money = Math.min(300000, Math.max(20000, Number(budget) || 70000))
  const onTable = selected.map(id => foods.find(food => food._id === id)).filter(Boolean)
  const input = { foodIds: onTable.map(food => food._id), budget: money, noSpicy, avoidCategories: avoided }
  const inputKey = JSON.stringify(input)
  const result = snapshot?.input === inputKey ? snapshot.data : null // only show results for the current table
  const finalists = result?.finalists || []
  const shownWinner = winner && finalists.some(food => food._id === winner._id) ? winner : null
  const current = finalists[Math.min(sel, finalists.length - 1)]

  const q = fold(query.trim())
  const suggestions = q ? foods.filter(food => fold(food.name).includes(q) && !selected.includes(food._id)).slice(0, 5) : []
  const full = onTable.length >= MAX_DISHES

  // Any change to the table clears the old verdict.
  const change = action => { action(); setWinner(null); setError('') }
  const add = food => { change(() => setSelected([...selected, food._id])); setQuery('') }

  async function seat() {
    if (busy) return
    const controller = new AbortController()
    request.current = controller
    setBusy(true); setError(''); setWinner(null)
    const response = await getGroupDecision(input, { signal: controller.signal })
    if (controller.signal.aborted) return
    if (response.error) setError(response.error.message)
    else { setSnapshot({ input: inputKey, data: response.data }); setSel(Math.floor(response.data.finalists.length / 2)) }
    setBusy(false)
  }

  // Roll: the arc steps through the finalists, slowing down, and stops on a random one.
  function spin() {
    const n = finalists.length
    if (n < 2 || spinning) return
    const target = Math.floor(Math.random() * n)
    setWinner(null)
    if (reduceMotion()) { setSel(target); setWinner(finalists[target]); return }
    const steps = n * 2 + ((target - sel + n) % n)
    let time = 0
    setSpinning(true)
    for (let i = 1; i <= steps; i++) {
      const p = i / steps
      time += 60 + 420 * p * p * p // each step waits a little longer: ease-out
      const index = (sel + i) % n
      timers.current.push(setTimeout(() => setSel(index), time))
    }
    timers.current.push(setTimeout(() => { setSpinning(false); setWinner(finalists[target]) }, time + 350))
  }
  const move = step => { if (!spinning) { setSel((sel + step + finalists.length) % finalists.length); setWinner(null) } }

  return (
    <main id="main-content" className="rt">
      <div className="rt-book">
        <section className="rt-page rt-page--left">
          <button type="button" className="rt-link rt-back" onClick={onHome}>← Back to the map</button>
          <h1 tabIndex={-1} data-page-title>Round Table</h1>
          <p className="rt-lead">Everyone adds their idea. {MIN_DISHES}–{MAX_DISHES} dishes.</p>

          {loading ? <p className="rt-muted">Fetching the menu…</p>
            : loadError ? <p className="rt-notice">{loadError} <button type="button" className="rt-link" onClick={() => { setLoading(true); setLoadError(''); setReload(r => r + 1) }}>Try again</button></p>
              : (
                <>
                  <label className="rt-small" htmlFor="rt-search">Add a dish</label>
                  <input id="rt-search" className="rt-search" autoComplete="off" disabled={full || busy}
                    placeholder={full ? `The table is full (${MAX_DISHES} dishes)` : 'Type a dish, e.g. bun bo'} value={query}
                    onChange={event => setQuery(event.target.value)}
                    onKeyDown={event => { if (event.key === 'Enter' && suggestions[0]) { event.preventDefault(); add(suggestions[0]) } }} />
                  {q && !full && (
                    <div className="rt-suggest">
                      {suggestions.map(food => (
                        <button type="button" key={food._id} onClick={() => add(food)}>+ {food.name} <small>{categoryLabel(food.category)} · {formatPrice(food.price)}</small></button>
                      ))}
                      {!suggestions.length && <p className="rt-muted">No dish matches “{query}”.</p>}
                    </div>
                  )}

                  <div className="rt-between"><b className="rt-label">On the table</b><span className="rt-muted">{onTable.length} / {MAX_DISHES}</span></div>
                  <ul className="rt-list">
                    {onTable.map(food => (
                      <li key={food._id}><span>{food.name} <small>{categoryLabel(food.category)} · {formatPrice(food.price)}</small></span>
                        <button type="button" className="rt-x" aria-label={`Remove ${food.name}`} disabled={busy} onClick={() => change(() => setSelected(selected.filter(id => id !== food._id)))}>×</button></li>
                    ))}
                    {!onTable.length && <li className="rt-muted">Nothing yet. Search above to add dishes.</li>}
                  </ul>

                  <label className="rt-between" htmlFor="rt-budget"><span>Budget per person</span><b className="rt-money">{formatPrice(money)}</b></label>
                  <input id="rt-budget" type="range" min="20000" max="300000" step="5000" value={money} disabled={busy} onChange={event => change(() => setBudget(Number(event.target.value)))} />
                  <label className="rt-check"><input type="checkbox" checked={noSpicy} disabled={busy} onChange={event => change(() => setNoSpicy(event.target.checked))} />Someone can’t eat very spicy food</label>
                  <div className="rt-small">Avoid</div>
                  <div className="rt-chips">{categories.filter(([key]) => key !== 'other').map(([key, label]) => (
                    <button type="button" key={key} className="rt-chip" aria-pressed={avoided.includes(key)} disabled={busy} onClick={() => change(() => setAvoided(toggle(avoided, key)))}>{label}</button>
                  ))}</div>

                  {onTable.length < MIN_DISHES && <p className="rt-notice" role="status">Add at least {MIN_DISHES} dishes.</p>}
                  <button type="button" className="rt-btn rt-seat" disabled={busy || onTable.length < MIN_DISHES} onClick={seat}>{busy ? 'Seating…' : 'Seat the dishes'}</button>
                </>
              )}
        </section>

        <section className="rt-page rt-page--right" aria-live="polite" aria-busy={busy}>
          {error ? <div className="rt-empty"><p>{error}</p><button type="button" className="rt-link" onClick={seat}>Try again</button></div>
            : !result ? (
              <div className="rt-empty"><img src="/images/art/spot-tavern.webp" alt="" /><p>Seat the dishes to see who survives.</p></div>
            ) : (
              <>
                <h2>Finalists</h2>
                {!finalists.length ? <div className="rt-empty"><p>Everyone got kicked off the table. Loosen the rules and try again.</p></div> : (
                  <>
                    <div className="rt-arc" tabIndex={0} aria-label="Finalists. Use left and right arrow keys."
                      onKeyDown={event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1) } }}>
                      <svg aria-hidden="true"><circle cx="50%" cy="660" r="530" /></svg>
                      {finalists.map((food, i) => {
                        const d = i - sel
                        const a = Math.abs(d)
                        return (
                          <div className="rt-arm" key={food._id} style={{ transform: `rotate(${d * 15}deg)`, opacity: a > 2 ? 0 : 1 - 0.18 * a, zIndex: 10 - a }}>
                            <button type="button" className={`rt-card ${d === 0 ? 'is-on' : ''}`} style={{ transform: `scale(${d === 0 ? 1.16 : 1 - 0.09 * a})` }}
                              aria-pressed={d === 0} aria-label={food.name} tabIndex={-1} onClick={() => { if (!spinning) { setSel(i); setWinner(null) } }}>
                              <span className="rt-tape" /><FoodPhoto food={food} />{food.name}
                            </button>
                          </div>
                        )
                      })}
                    </div>
                    <div className="rt-between rt-current">
                      <button type="button" className="rt-arrow" aria-label="Previous dish" onClick={() => move(-1)}>←</button>
                      <div><b>{current.name}</b><span className="rt-muted">{categoryLabel(current.category)} · {formatPrice(current.price)}</span></div>
                      <button type="button" className="rt-arrow" aria-label="Next dish" onClick={() => move(1)}>→</button>
                    </div>
                    <div className="rt-verdict-zone" role="status">
                      {shownWinner ? <div className="rt-verdict">Tonight we eat: {shownWinner.name}</div>
                        : <p className="rt-muted">{spinning ? 'The table is rolling…' : finalists.length > 1 ? 'Can’t agree? Let the table roll.' : 'Only one dish survived.'}</p>}
                    </div>
                    <div className="rt-acts">
                      {shownWinner ? <button type="button" className="rt-link" onClick={() => setWinner(null)}>Back to finalists</button>
                        : <button type="button" className="rt-link" disabled={spinning} onClick={() => setWinner(current)}>We’ll take this one</button>}
                      <button type="button" className="rt-btn" disabled={spinning || finalists.length < 2} onClick={spin}>{shownWinner ? 'Roll again' : 'Roll the finalists'}</button>
                    </div>
                  </>
                )}
                {result.eliminated.length > 0 && (
                  <div className="rt-out">
                    <b className="rt-label">Kicked off the table</b>
                    {result.eliminated.map(item => <div key={item.food._id}><s>{item.food.name}</s><span>{WHY[item.reason] || item.reason}</span></div>)}
                  </div>
                )}
              </>
            )}
        </section>
      </div>
    </main>
  )
}
