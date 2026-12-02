import { useEffect, useState } from 'react'
import FoodRollOverlay from '../components/FoodRollOverlay'
import FoodPhoto from '../components/FoodPhoto'
import FindNearby from '../components/FindNearby'
import useFoodRoll from '../hooks/useFoodRoll'
import useSessionState from '../hooks/useSessionState'
import { getFoods } from '../api/foods'
import { budgetDraft } from '../state/session'
import { categoryLabel, formatPrice } from '../foodPresentation'
import './FoodRollPage.css'

const MIN = 20000
const MAX = 300000
const STEP = 5000
const PRESETS = [30000, 50000, 100000, 200000]

// Each dish gets a fixed spot in the sky, worked out from its id (same id → same spot every time).
function spotOf(id) {
  let h = 2166136261
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const r = n => ((h = Math.imul(h ^ (h >>> 13), 1274126177)) >>> 0) % n
  return { x: 6 + r(88), y: 8 + r(78), size: 1 + r(3) }
}

// Star Tower: pick a budget, call a shooting star, get one random dish within budget.
// All API + timing logic lives in useFoodRoll; this file is only the page layout.
export default function FoodRollPage({ onHome }) {
  const { status, restored, food, error, overlayOpen, skipped, runId, inFlight, roll, skip, finishAnimation, closeOverlay } = useFoodRoll()
  const [stored, setBudget] = useSessionState('roll:budget', 50000, budgetDraft)
  const budget = Math.min(MAX, Math.max(MIN, Number(stored) || 50000))

  // The whole menu, only to draw the sky (the roll itself is done by the backend)
  const [foods, setFoods] = useState([])
  useEffect(() => {
    const controller = new AbortController()
    getFoods({ signal: controller.signal }).then(response => { if (!controller.signal.aborted && response.data) setFoods(response.data) })
    return () => controller.abort()
  }, [])
  const inBudget = foods.filter(f => f.price <= budget)
  const labelled = new Set(inBudget.slice(0, 10).map(f => f._id))
  if (food) labelled.add(food._id)
  const chain = inBudget.slice(0, 7).map(f => spotOf(f._id)).sort((a, b) => a.x - b.x)

  return (
    <main id="main-content" className="st">
      <div className="st-book">
        <section className="st-page st-page--left">
          <button type="button" className="st-link st-back" onClick={onHome}>← Back to the map</button>
          <h1 tabIndex={-1} data-page-title>Star Tower</h1>
          <p className="st-lead">Set your budget. Let a falling star decide.</p>

          <div className="st-purse">
            <span className="st-small">Budget per person</span>
            <b className="st-money">{formatPrice(budget)}</b>
            <input id="st-budget" type="range" min={MIN} max={MAX} step={STEP} value={budget} disabled={inFlight}
              aria-label="Budget per person" onChange={event => setBudget(Number(event.target.value))} />
            <div className="st-presets" role="group" aria-label="Quick budgets">
              {PRESETS.map(value => (
                <button type="button" key={value} className="st-chip" aria-pressed={budget === value} disabled={inFlight} onClick={() => setBudget(value)}>{value / 1000}k</button>
              ))}
            </div>
          </div>

          <ol className="st-steps">
            <li><span>I</span>Slide to the most you want to spend.</li>
            <li><span>II</span>Call the star. It falls for about three seconds.</li>
            <li><span>III</span>It lands on one dish that fits your budget.</li>
          </ol>

          <button type="button" className="st-btn st-call" disabled={inFlight || overlayOpen} onClick={() => roll(budget)}>Call a shooting star</button>
        </section>

        <section className="st-page st-page--right" aria-live="polite">
          <div className="st-between"><h2>Tonight’s sky</h2><span className="st-small">{foods.length ? `${inBudget.length} of ${foods.length} dishes could fall` : ''}</span></div>
          <div className="st-sky" aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="st-chain"><polyline points={chain.map(s => `${s.x},${s.y}`).join(' ')} /></svg>
            {foods.map((f, i) => {
              const s = spotOf(f._id)
              const on = f.price <= budget
              const chosen = food && f._id === food._id
              return (
                <span key={f._id} className={`st-star ${on ? 'is-on' : ''} ${chosen ? 'is-chosen' : ''} ${s.x < 16 ? 'is-left' : s.x > 84 ? 'is-right' : ''}`}
                  style={{ left: `${s.x}%`, top: `${s.y}%`, '--s': `${on ? 4 + s.size * 2 : 3}px`, animationDelay: `${(i % 7) * 0.4}s` }}>
                  {on && labelled.has(f._id) && <small>{f.name}</small>}
                </span>
              )
            })}
            {!foods.length && <p className="st-sky-empty">The sky is loading its stars…</p>}
          </div>

          {food ? (
            <div className="st-result">
              <span className="st-tape" />
              <FoodPhoto food={food} small />
              <div>
                <span className="st-small">{restored ? 'Your last star' : 'The star chose'}</span>
                <b>{food.name}</b>
                <span className="st-meta">{categoryLabel(food.category)} · {formatPrice(food.price)}</span>
                <span className="st-row">
                  <button type="button" className="st-link" disabled={inFlight} onClick={() => roll(budget)}>Roll again</button>
                  <FindNearby food={food} className="st-link" />
                </span>
              </div>
            </div>
          ) : <p className="st-hint">Brighter stars are dishes within your budget. Slide the budget and watch the sky change.</p>}
        </section>
      </div>

      {overlayOpen && (
        <FoodRollOverlay status={status} food={food} error={error} budget={budget} skipped={skipped} runId={runId}
          onSkip={skip} onClose={closeOverlay} onComplete={finishAnimation} onRetry={() => roll(budget)} />
      )}
    </main>
  )
}
