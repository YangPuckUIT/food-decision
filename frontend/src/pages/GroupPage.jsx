import { useEffect, useRef, useState } from 'react'
import FoodPhoto from '../components/FoodPhoto'
import FindNearby from '../components/FindNearby'
import { getFoods, getGroupDecision } from '../api/foods'
import { categories, categoryLabel, formatPrice, ready, toggle } from '../foodPresentation'
import useSessionState from '../hooks/useSessionState'
import { budgetDraft, categoryList, ids } from '../state/session'
import './GroupPage.css'

const MIN_DISHES = 2
const MAX_DISHES = 12
const WHY = { OVER_BUDGET: 'Over budget', TOO_SPICY: 'Too spicy', AVOIDED_CATEGORY: 'The group wants to avoid this' }
const SPICE = ['Not spicy', 'Medium', 'Hot']
// Search ignores Vietnamese accents: "bun bo" finds "Bún Bò Huế".
const fold = text => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const priceText = food => food.price == null ? 'price unknown' : formatPrice(food.price)

// Dishes the group types in themselves are not in the database, so the backend cannot judge them.
// The browser judges them with the same three rules as POST /api/group-decision, in the same order.
function judgeLocally(food, { budget, noSpicy, avoidCategories }) {
  if (food.price != null && food.price > budget) return 'OVER_BUDGET'
  if (noSpicy && food.spicy === 2) return 'TOO_SPICY'
  if (avoidCategories.includes(food.category)) return 'AVOIDED_CATEGORY'
  return null
}
const customList = value => Array.isArray(value) && value.length <= MAX_DISHES && value.every(f => f && typeof f.id === 'string' && typeof f.name === 'string')
const looseResult = value => value === null || (value && typeof value.input === 'string' && Array.isArray(value.finalists) && Array.isArray(value.eliminated))
const looseWinner = value => value === null || (value && typeof value.name === 'string')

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
  const [custom, setCustom] = useSessionState('group:custom', [], customList)
  const [budget, setBudget] = useSessionState('group:budget', 70000, budgetDraft)
  const [noSpicy, setNoSpicy] = useSessionState('group:noSpicy', false, value => typeof value === 'boolean')
  const [avoided, setAvoided] = useSessionState('group:avoided', [], categoryList)
  const [result, setResult] = useSessionState('group:outcome', null, looseResult)
  const [winner, setWinner] = useSessionState('group:pick', null, looseWinner)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false) // suggestion list visible
  const [draft, setDraft] = useState(null) // new dish being typed in
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sel, setSel] = useState(0) // finalist in the middle of the arc
  const [spinning, setSpinning] = useState(false)
  const timers = useRef([])
  const request = useRef(null)
  useEffect(() => () => { timers.current.forEach(clearTimeout); request.current?.abort() }, [])

  const money = Math.min(300000, Math.max(20000, Number(budget) || 70000))
  const realOnTable = selected.map(id => foods.find(food => food._id === id)).filter(Boolean)
  const onTable = [...realOnTable.map(f => ({ ...f, id: f._id })), ...custom.map(f => ({ ...f, custom: true }))]
  const rules = { budget: money, noSpicy, avoidCategories: avoided }
  const inputKey = JSON.stringify({ ids: onTable.map(f => f.id), ...rules })
  const current = result?.input === inputKey ? result : null // only show results for the current table
  const finalists = current?.finalists || []
  const shownWinner = winner && finalists.some(f => f.id === winner.id) ? winner : null
  const centre = finalists[Math.min(sel, finalists.length - 1)]
  const full = onTable.length >= MAX_DISHES

  const q = fold(query.trim())
  const suggestions = foods.filter(f => !selected.includes(f._id) && (!q || fold(f.name).includes(q))).slice(0, q ? 6 : 8)
  const exact = q && (foods.some(f => fold(f.name) === q) || custom.some(f => fold(f.name) === q))

  // Any change to the table clears the old verdict.
  const change = action => { action(); setWinner(null); setError('') }
  const add = food => { change(() => setSelected([...selected, food._id])); setQuery(''); setOpen(false) }
  const remove = dish => change(() => dish.custom ? setCustom(custom.filter(f => f.id !== dish.id)) : setSelected(selected.filter(id => id !== dish.id)))
  function saveDraft() {
    const raw = String(draft.price || '').replace(/[^0-9]/g, '')
    const price = raw ? Number(raw) : null
    if (raw && (price < 1000 || price > 2000000)) { setDraft({ ...draft, err: 'That price looks off. Enter VND per person, like 60000, or leave it empty.' }); return }
    const name = draft.name.charAt(0).toUpperCase() + draft.name.slice(1)
    change(() => setCustom([...custom, { id: `custom-${Date.now()}`, name, price, spicy: draft.spicy, fullness: 2, category: draft.category }]))
    setDraft(null); setQuery(''); setOpen(false)
  }

  async function seat() {
    if (busy) return
    setBusy(true); setError(''); setWinner(null)
    const fin = [], out = []
    // Dishes from the menu: the backend judges them (it needs at least 2).
    if (realOnTable.length >= MIN_DISHES) {
      const controller = new AbortController()
      request.current = controller
      const response = await getGroupDecision({ foodIds: realOnTable.map(f => f._id), ...rules }, { signal: controller.signal })
      if (controller.signal.aborted) return
      if (response.error) { setError(response.error.message); setBusy(false); return }
      response.data.finalists.forEach(f => fin.push({ ...f, id: f._id }))
      response.data.eliminated.forEach(e => out.push({ food: { ...e.food, id: e.food._id }, reason: e.reason }))
    } else {
      // Only one menu dish: judge it here with the same rules.
      realOnTable.forEach(f => { const r = judgeLocally(f, rules); if (r) out.push({ food: { ...f, id: f._id }, reason: r }); else fin.push({ ...f, id: f._id }) })
    }
    custom.forEach(f => { const r = judgeLocally(f, rules); if (r) out.push({ food: f, reason: r }); else fin.push(f) })
    setResult({ input: inputKey, finalists: fin, eliminated: out })
    setSel(Math.floor(fin.length / 2))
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
              : draft ? (
                <div className="rt-draft">
                  <span className="rt-tape" />
                  <b className="rt-label">New dish: {draft.name}</b>
                  <label className="rt-small" htmlFor="rt-price">Price per person in VND (leave empty if unsure)</label>
                  <input id="rt-price" className="rt-search" inputMode="numeric" placeholder="e.g. 60000" value={draft.price} autoFocus
                    onChange={event => setDraft({ ...draft, price: event.target.value, err: '' })} onKeyDown={event => { if (event.key === 'Enter') saveDraft() }} />
                  {draft.err && <p className="rt-notice">{draft.err}</p>}
                  <div className="rt-chips"><span className="rt-small">Spice</span>{SPICE.map((label, i) => <button type="button" key={label} className="rt-chip" aria-pressed={draft.spicy === i} onClick={() => setDraft({ ...draft, spicy: i })}>{label}</button>)}</div>
                  <div className="rt-chips"><span className="rt-small">Type</span>{categories.map(([key, label]) => <button type="button" key={key} className="rt-chip" aria-pressed={draft.category === key} onClick={() => setDraft({ ...draft, category: key })}>{label}</button>)}</div>
                  <div className="rt-acts rt-acts--left"><button type="button" className="rt-link" onClick={() => setDraft(null)}>Cancel</button><button type="button" className="rt-btn" onClick={saveDraft}>Add to table</button></div>
                </div>
              ) : (
                <>
                  <label className="rt-small" htmlFor="rt-search">Add a dish</label>
                  <div className="rt-combo">
                    <input id="rt-search" className="rt-search" autoComplete="off" disabled={full || busy} role="combobox" aria-expanded={open} aria-controls="rt-suggest"
                      placeholder={full ? `The table is full (${MAX_DISHES} dishes)` : 'Tap to see dishes, or type one'} value={query}
                      onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
                      onChange={event => { setQuery(event.target.value); setOpen(true) }}
                      onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); if (suggestions[0] && q) add(suggestions[0]); else if (q && !exact) setDraft({ name: query.trim(), price: '', spicy: 0, category: 'other' }) } if (event.key === 'Escape') setOpen(false) }} />
                    {open && !full && (
                      <div className="rt-suggest" id="rt-suggest" role="listbox">
                        {!q && <span className="rt-small rt-suggest-head">From the menu</span>}
                        {suggestions.map(food => (
                          <button type="button" role="option" aria-selected="false" key={food._id} onMouseDown={event => event.preventDefault()} onClick={() => add(food)}>
                            + {food.name} <small>{categoryLabel(food.category)} · {formatPrice(food.price)}</small></button>
                        ))}
                        {q && !exact && (
                          <button type="button" className="rt-new" onMouseDown={event => event.preventDefault()} onClick={() => setDraft({ name: query.trim(), price: '', spicy: 0, category: 'other' })}>+ Add “{query.trim()}” as a new dish</button>
                        )}
                        {!q && <span className="rt-small rt-suggest-foot">Not on the menu? Type its name to add it.</span>}
                      </div>
                    )}
                  </div>

                  <div className="rt-between"><b className="rt-label">On the table</b><span className="rt-muted">{onTable.length} / {MAX_DISHES}</span></div>
                  <ul className="rt-list">
                    {onTable.map(dish => (
                      <li key={dish.id}><span>{dish.name}{dish.custom && <i className="rt-tag">new</i>} <small>{categoryLabel(dish.category)} · {priceText(dish)}</small></span>
                        <button type="button" className="rt-x" aria-label={`Remove ${dish.name}`} disabled={busy} onClick={() => remove(dish)}>×</button></li>
                    ))}
                    {!onTable.length && <li className="rt-muted">Nothing yet. Tap the box above to pick dishes.</li>}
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
            : !current ? (
              <>
                <h2>The table</h2>
                {/* Seen from above: every dish added sits at a seat around the table */}
                <div className="rt-top" aria-hidden="true">
                  <div className="rt-wood"><span>{onTable.length ? `${onTable.length} dish${onTable.length > 1 ? 'es' : ''} on the table` : 'An empty table'}</span></div>
                  {Array.from({ length: MAX_DISHES }, (_, i) => {
                    const dish = onTable[i]
                    const a = (i / MAX_DISHES) * Math.PI * 2 - Math.PI / 2
                    return (
                      <span key={i} className={`rt-seat-spot ${dish ? 'is-taken' : ''}`} style={{ left: `${50 + Math.cos(a) * 44}%`, top: `${50 + Math.sin(a) * 44}%` }}>
                        {dish && <><b>{dish.name.charAt(0)}</b><small>{dish.name}</small></>}
                      </span>
                    )
                  })}
                </div>
                <p className="rt-muted rt-center">{onTable.length < MIN_DISHES ? 'Pick dishes on the left. Each one takes a seat.' : 'Ready? Seat the dishes to see who survives.'}</p>
              </>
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
                          <div className="rt-arm" key={food.id} style={{ transform: `rotate(${d * 15}deg)`, opacity: a > 2 ? 0 : 1 - 0.18 * a, zIndex: 10 - a }}>
                            <button type="button" className={`rt-card ${d === 0 ? 'is-on' : ''}`} style={{ transform: `scale(${d === 0 ? 1.16 : 1 - 0.09 * a})` }}
                              aria-pressed={d === 0} aria-label={food.name} tabIndex={-1} onClick={() => { if (!spinning) { setSel(i); setWinner(null) } }}>
                              <span className="rt-tape" /><FoodPhoto food={food} small />{food.name}
                            </button>
                          </div>
                        )
                      })}
                    </div>
                    <div className="rt-between rt-current">
                      <button type="button" className="rt-arrow" aria-label="Previous dish" onClick={() => move(-1)}>←</button>
                      <div><b>{centre.name}</b><span className="rt-muted">{categoryLabel(centre.category)} · {priceText(centre)}</span></div>
                      <button type="button" className="rt-arrow" aria-label="Next dish" onClick={() => move(1)}>→</button>
                    </div>
                    <div className="rt-verdict-zone" role="status">
                      {shownWinner ? <><div className="rt-verdict">Tonight we eat: {shownWinner.name}</div><FindNearby food={shownWinner} className="rt-link" /></>
                        : <p className="rt-muted">{spinning ? 'The table is rolling…' : finalists.length > 1 ? 'Can’t agree? Let the table roll.' : 'Only one dish survived.'}</p>}
                    </div>
                    <div className="rt-acts">
                      {shownWinner ? <button type="button" className="rt-link" onClick={() => setWinner(null)}>Back to finalists</button>
                        : <button type="button" className="rt-link" disabled={spinning} onClick={() => setWinner(centre)}>We’ll take this one</button>}
                      <button type="button" className="rt-btn" disabled={spinning || finalists.length < 2} onClick={spin}>{shownWinner ? 'Roll again' : 'Roll the finalists'}</button>
                    </div>
                  </>
                )}
                {current.eliminated.length > 0 && (
                  <div className="rt-out">
                    <b className="rt-label">Kicked off the table</b>
                    {current.eliminated.map(item => <div key={item.food.id}><s>{item.food.name}</s><span>{WHY[item.reason] || item.reason}</span></div>)}
                  </div>
                )}
              </>
            )}
        </section>
      </div>
    </main>
  )
}
