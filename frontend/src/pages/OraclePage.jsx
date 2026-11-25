import { useEffect, useRef, useState } from 'react'
import FoodPhoto from '../components/FoodPhoto'
import { getRecommendations } from '../api/foods'
import { categories, categoryLabel, formatPrice, toggle } from '../foodPresentation'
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
  const request = useRef(null)
  useEffect(() => () => request.current?.abort(), [])

  const money = Math.min(300000, Math.max(20000, Number(budget) || 80000))
  const input = { budget: money, categories: cats, spicy, fullness }
  const inputKey = JSON.stringify(input)
  const result = snapshot?.input === inputKey ? snapshot.data : null // answers only for the current questions

  // Changing any answer clears the old prophecy.
  const change = action => { action(); setError('') }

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
    else setSnapshot({ input: inputKey, data: response.data })
    setGazing(false)
  }

  return (
    <main id="main-content" className="or">
      <div className="or-book">
        <section className="or-page or-page--left">
          <button type="button" className="or-link or-back" onClick={onHome}>← Back to the map</button>
          <div className="or-head">
            <img src="/images/art/spot-tent.webp" alt="" />
            <div>
              <h1 tabIndex={-1} data-page-title>Oracle’s Tent</h1>
              <p className="or-quote">“Answer four questions, traveler, and the crystal ball shall reveal thy meal.”</p>
            </div>
          </div>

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
          {result && result.length > 0 && !gazing ? (
            <>
              <h2>The Oracle foresees…</h2>
              <ol className="or-picks">
                {result.map((item, i) => (
                  <li key={item.food._id} className={`or-pick ${i === 0 ? 'is-top' : ''}`} style={{ '--tilt': `${[-1, 1, -0.5][i]}deg`, animationDelay: `${i * 0.15}s` }}>
                    {i === 0 && <span className="or-tape" />}
                    <FoodPhoto food={item.food} />
                    <div className="or-pick-body">
                      <div className="or-pick-top"><b>{item.food.name}</b><span className="or-score">{item.score}%</span></div>
                      <span className="or-meta">{categoryLabel(item.food.category)} · {formatPrice(item.food.price)}</span>
                      <p>“{prophecy(item, i)}”</p>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <div className="or-ball-wrap">
              <h2>The crystal ball</h2>
              <div className={`or-ball ${gazing ? 'is-gazing' : ''}`} aria-hidden="true"><i /><span className="or-stand" /></div>
              <p className="or-ball-text">
                {gazing ? 'The mist is moving…'
                  : error ? <>“The spirits are silent: {error}” <button type="button" className="or-link" onClick={ask}>Ask again</button></>
                    : result ? '“Thy purse is too light for any dish I know. Raise thy budget, traveler.”'
                      : 'It stays clouded until you ask.'}
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
