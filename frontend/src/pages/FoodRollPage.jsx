import FoodRollOverlay from '../components/FoodRollOverlay'
import useFoodRoll from '../hooks/useFoodRoll'
import useSessionState from '../hooks/useSessionState'
import { budgetDraft } from '../state/session'
import { categoryLabel, formatPrice } from '../foodPresentation'
import './FoodRollPage.css'

const MIN = 20000
const MAX = 300000
const STEP = 5000
const PRESETS = [30000, 50000, 100000, 200000]

// Star Tower: pick a budget, call a shooting star, get one random dish within budget.
// All API + timing logic lives in useFoodRoll; this file is only the page layout.
export default function FoodRollPage({ onHome }) {
  const { status, restored, food, error, overlayOpen, skipped, runId, inFlight, roll, skip, finishAnimation, closeOverlay } = useFoodRoll()
  const [stored, setBudget] = useSessionState('roll:budget', 50000, budgetDraft)
  const budget = Math.min(MAX, Math.max(MIN, Number(stored) || 50000))

  return (
    <main id="main-content" className="st">
      <div className="st-book">
        <section className="st-page st-page--left">
          <button type="button" className="st-link st-back" onClick={onHome}>← Back to the map</button>
          <h1 tabIndex={-1} data-page-title>Star Tower</h1>
          <p className="st-lead">Set your budget. Let a falling star decide.</p>
          <img className="st-art" src="/images/art/spot-windmill.webp" alt="" />

          <label className="st-budget-label" htmlFor="st-budget">
            <span>Budget per person</span>
            <span className="st-money">{formatPrice(budget)}</span>
          </label>
          <input id="st-budget" type="range" min={MIN} max={MAX} step={STEP} value={budget} disabled={inFlight}
            onChange={event => setBudget(Number(event.target.value))} />
          <div className="st-presets" role="group" aria-label="Quick budgets">
            {PRESETS.map(value => (
              <button type="button" key={value} className="st-chip" aria-pressed={budget === value} disabled={inFlight} onClick={() => setBudget(value)}>{value / 1000}k</button>
            ))}
          </div>

          <button type="button" className="st-btn st-call" disabled={inFlight || overlayOpen} onClick={() => roll(budget)}>Call a shooting star</button>
        </section>

        <section className="st-page st-page--right" aria-live="polite">
          {food ? (
            <>
              <h2>{restored ? 'Your last star' : 'The star chose'}</h2>
              <div className="st-polaroid">
                <span className="st-tape" />
                <Photo food={food} />
                <b>{food.name}</b>
                <span className="st-meta">{categoryLabel(food.category)} · {formatPrice(food.price)}</span>
              </div>
              {food.description && <p className="st-note">“{food.description}”</p>}
              <button type="button" className="st-link" disabled={inFlight} onClick={() => roll(budget)}>Roll again with {formatPrice(budget)}</button>
            </>
          ) : (
            <>
              <h2>How the tower works</h2>
              <ol className="st-steps">
                <li>Slide to the most you want to spend.</li>
                <li>Call the star. It falls for about three seconds.</li>
                <li>It lands on one dish that fits your budget.</li>
              </ol>
              <div className="st-empty"><span className="st-ball" aria-hidden="true">✦</span><p>No star has fallen yet.</p></div>
            </>
          )}
        </section>
      </div>

      {overlayOpen && (
        <FoodRollOverlay status={status} food={food} error={error} budget={budget} skipped={skipped} runId={runId}
          onSkip={skip} onClose={closeOverlay} onComplete={finishAnimation} onRetry={() => roll(budget)} />
      )}
    </main>
  )
}

// Food photo with a first-letter fallback (most dishes have no photo yet).
export function Photo({ food, className = '' }) {
  return (
    <div className={`st-photo ${className}`} aria-hidden="true">
      <b>{food.name.charAt(0)}</b>
      {food.imageUrl && <img src={food.imageUrl} alt="" onError={event => { event.currentTarget.remove() }} />}
    </div>
  )
}
