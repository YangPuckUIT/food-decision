import { useEffect, useRef, useState } from 'react'
import FoodPhoto from '../components/FoodPhoto'
import FindNearby from '../components/FindNearby'
import { getRecommendations } from '../api/foods'
import { categories, categoryLabel, formatPrice, toggle } from '../foodPresentation'
import { readWish } from '../oracleWords'
import useSessionState from '../hooks/useSessionState'
import { budgetDraft, categoryList, snapshotValid } from '../state/session'
import './OraclePage.css'

const SPICE = ['None', 'Medium', 'Hot']
const HUNGER = ['A little', 'Hungry', 'Starving']
const GAZE_MS = 1400 // the ball swirls at least this long, even if the API is faster

// The Oracle turns the backend's reason codes into a prophecy.
function prophecy(item, index) {
  const bits = []
  const r = item.reasons
  if (r.includes('CATEGORY_MATCH')) bits.push(`thy heart longs for ${categoryLabel(item.food.category).toLowerCase()}`)
  if (r.includes('SPICY_MATCH')) bits.push('its fire matches thine')
  else if (r.includes('SPICY_CLOSE')) bits.push('its fire is close to thy wish')
  if (r.includes('FULLNESS_MATCH')) bits.push('it fills thee just right')
  else if (r.includes('FULLNESS_CLOSE')) bits.push('it fills thee nearly as wished')
  if (!bits.length) bits.push('the ball is cloudy, yet it fits thy purse')
  const text = bits.join(', ')
  return (index === 0 ? 'Destiny. ' : '') + text.charAt(0).toUpperCase() + text.slice(1) + '.'
}

export default function OraclePage({ onHome }) {
  const [budget, setBudget] = useSessionState('oracle:budget', 80000, budgetDraft)
  const [cats, setCats] = useSessionState('oracle:preferred', [], categoryList)
  const [spicy, setSpicy] = useSessionState('oracle:spicy', 1, value => [0, 1, 2].includes(value))
  const [fullness, setFullness] = useSessionState('oracle:fullness', 2, value => [1, 2, 3].includes(value))
  const [snapshot, setSnapshot] = useSessionState('oracle:result', null, snapshotValid('oracle'))
  const [gazing, setGazing] = useState(false)
  const [error, setError] = useState('')
  const [reading, setReading] = useState(0) // which card's prophecy is shown
  const [wish, setWish] = useState('') // what the visitor typed in their own words
  const [heard, setHeard] = useState(null) // what the Oracle understood from it, shown under the box
  const request = useRef(null)
  useEffect(() => () => request.current?.abort(), [])

  const money = Math.min(300000, Math.max(20000, Number(budget) || 80000))
  const input = { budget: money, categories: cats, spicy, fullness }
  const inputKey = JSON.stringify(input)
  const result = snapshot?.input === inputKey ? snapshot.data : null // answers only for the current questions

  // Changing any answer clears the old prophecy.
  const change = action => { action(); setError('') }

  // "Or tell the Oracle": read the typed wish and fill in the four answers below.
  // Only the answers it recognised change; the visitor can still adjust them by hand.
  function readTypedWish(event) {
    event.preventDefault()
    if (!wish.trim()) return
    const found = readWish(wish)
    const parts = []
    change(() => {
      if (found.budget !== null) { setBudget(found.budget); parts.push(formatPrice(found.budget)) }
      if (found.categories.length) { setCats(found.categories); parts.push(found.categories.map(categoryLabel).join(' or ')) }
      if (found.spicy !== null) { setSpicy(found.spicy); parts.push(`${SPICE[found.spicy]} spice`) }
      if (found.fullness !== null) { setFullness(found.fullness); parts.push(HUNGER[found.fullness - 1]) }
    })
    setHeard(parts)
  }

  async function ask() {
    if (gazing) return
    const controller = new AbortController()
    request.current = controller
    setGazing(true); setError('')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Run the API call and the minimum gazing time together; wait for both.
    const [response] = await Promise.all([
      getRecommendations(input, { signal: controller.signal }),
      new Promise(resolve => setTimeout(resolve, reduce ? 0 : GAZE_MS)),
    ])
    if (controller.signal.aborted) return
    if (response.error) setError(response.error.message)
    else { setSnapshot({ input: inputKey, data: response.data }); setReading(0) }
    setGazing(false)
  }

  return (
    <main id="main-content" className="or">
      <div className="or-book">
        <section className="or-page or-page--left">
          <button type="button" className="or-link or-back" onClick={onHome}>← Back to the map</button>
          <h1 tabIndex={-1} data-page-title>Oracle’s Tent</h1>
          <p className="or-quote">“Answer four questions, traveler, and the crystal ball shall reveal thy meal.”</p>

          {/* Shortcut: describe the wish in your own words; the Oracle fills in the answers below */}
          <form className="or-wish" onSubmit={readTypedWish}>
            <label htmlFor="or-wish-input">Or tell the Oracle in your own words</label>
            <div>
              <input id="or-wish-input" type="text" value={wish} maxLength={120} disabled={gazing} autoComplete="off"
                placeholder="e.g. something soupy, a bit spicy, under 60k" onChange={event => setWish(event.target.value)} />
              <button type="submit" className="or-link" disabled={gazing || !wish.trim()}>Read my wish</button>
            </div>
            {heard && <p className="or-heard" role="status">{heard.length
              ? <>The Oracle heard: <b>{heard.join(' · ')}</b>. Check the answers below, then ask.</>
              : 'The Oracle could not make out thy wish. Try words like soup, rice, spicy, light or 60k.'}</p>}
          </form>

          <fieldset className="or-q" disabled={gazing}>
            <legend><span>I</span>How much can you spend?</legend>
            <div className="or-budget"><input type="range" min="20000" max="300000" step="5000" value={money} aria-label="Budget per person"
              onChange={event => change(() => setBudget(Number(event.target.value)))} /><b>{formatPrice(money)}</b></div>
          </fieldset>
          <fieldset className="or-q" disabled={gazing}>
            <legend><span>II</span>What are you craving? <small>(none = anything)</small></legend>
            <div className="or-chips">{categories.filter(([key]) => key !== 'other').map(([key, label]) => (
              <button type="button" key={key} className="or-chip" aria-pressed={cats.includes(key)} onClick={() => change(() => setCats(toggle(cats, key)))}>{label}</button>
            ))}</div>
          </fieldset>
          <fieldset className="or-q" disabled={gazing}>
            <legend><span>III</span>How spicy?</legend>
            <div className="or-chips">{SPICE.map((label, i) => (
              <button type="button" key={label} className="or-chip" aria-pressed={spicy === i} onClick={() => change(() => setSpicy(i))}>{label}</button>
            ))}</div>
          </fieldset>
          <fieldset className="or-q" disabled={gazing}>
            <legend><span>IV</span>How hungry?</legend>
            <div className="or-chips">{HUNGER.map((label, i) => (
              <button type="button" key={label} className="or-chip" aria-pressed={fullness === i + 1} onClick={() => change(() => setFullness(i + 1))}>{label}</button>
            ))}</div>
          </fieldset>

          <button type="button" className="or-btn" disabled={gazing} onClick={ask}>{gazing ? 'The ball is swirling…' : 'Ask the crystal ball'}</button>
        </section>

        <section className="or-page or-page--right" aria-live="polite" aria-busy={gazing}>
          <div className="or-between"><h2>{result?.length && !gazing ? 'The Oracle foresees…' : 'The crystal ball'}</h2></div>
          <div className={`or-ball ${gazing ? 'is-gazing' : ''}`} aria-hidden="true"><i /><span className="or-stand" /></div>

          {/* Three fortune cards: face down until the Oracle answers, then they flip one by one */}
          <ol className="or-cards">
            {[0, 1, 2].map(i => {
              const item = !gazing && result ? result[i] : null
              return (
                <li key={i}>
                  <button type="button" className={`or-card ${item ? 'is-up' : ''} ${item && reading === i ? 'is-reading' : ''}`} style={{ '--d': `${i * 0.18}s` }}
                    disabled={!item} aria-label={item ? `${item.food.name}, ${item.score}% match` : 'Face-down card'} onClick={() => setReading(i)}>
                    <span className="or-face or-back"><span>✦</span></span>
                    <span className="or-face or-front">
                      {item && <>
                        <span className="or-rank">{['I', 'II', 'III'][i]}</span>
                        <FoodPhoto food={item.food} small />
                        <b>{item.food.name}</b>
                        <span className="or-meta">{formatPrice(item.food.price)}</span>
                        <span className="or-score">{item.score}%</span>
                      </>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>

          <div className="or-prophecy">
            {gazing ? <p>The mist is moving…</p>
              : error ? <p>“The spirits are silent: {error}” <button type="button" className="or-link" onClick={ask}>Ask again</button></p>
                : result && !result.length ? <p>“Thy purse is too light for any dish I know. Raise thy budget, traveler.”</p>
                  : result ? <><b>{result[reading].food.name} · {categoryLabel(result[reading].food.category)}</b><p>“{prophecy(result[reading], reading)}”</p><FindNearby food={result[reading].food} className="or-link" /><span className="or-small">Tap a card to read its prophecy.</span></>
                    : <p>The cards lie face down until you ask.</p>}
          </div>
        </section>
      </div>
    </main>
  )
}
