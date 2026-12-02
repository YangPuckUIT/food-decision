import { useEffect, useRef } from 'react'
import FoodPhoto from './FoodPhoto'
import FindNearby from './FindNearby'
import { categoryLabel, formatPrice } from '../foodPresentation'
import './FoodRollOverlay.css'

// Timeline (first roll, ~3s):           re-rolls skip the clouds (~2.4s)
// 0.0  clouds part, a swirl opens        |
// 0.5  a star streaks across, shards     | 0.0
// 1.8  impact: flash, lens flare, rainbow| 1.2
// 2.1  streaks rain down                 | 1.5
// 2.9  the dish card flips in            | 2.3
const FULL_MS = 2900
const QUICK_MS = 2300 // keep in sync with --cut in FoodRollOverlay.css
const STARS = [[8, 11], [24, 26], [41, 7], [64, 19], [79, 9], [91, 31], [16, 48], [84, 55], [55, 38], [33, 22], [70, 33], [6, 30]]
const SHARDS = [[46, -34, 0], [92, -70, 0.08], [150, -118, 0.16], [70, -38, 0.24], [125, -84, 0.12], [190, -150, 0.2]]
const RAIN = [[38, 0, 'blue'], [52, 0.12, 'gold'], [63, 0.05, 'blue']]

export default function FoodRollOverlay({ status, food, error, budget, skipped, runId, onSkip, onClose, onComplete, onRetry }) {
  const skyRef = useRef(null)
  const pending = status === 'rolling' || status === 'waiting'
  const failed = status === 'empty' || status === 'error'
  const quick = runId > 1 // second roll onwards: shorter, no clouds

  // Tell the hook when the animation is over. Reduced motion: at once.
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(onComplete, reduce ? 0 : quick ? QUICK_MS : FULL_MS)
    return () => window.clearTimeout(timer)
  }, [runId]) // eslint-disable-line react-hooks/exhaustive-deps -- restart only when a new roll begins

  // Esc closes the sky; when it closes, focus goes back to where it was.
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })
  useEffect(() => {
    const sky = skyRef.current
    const previous = document.activeElement
    const onKey = event => { if (event.key === 'Escape') { event.preventDefault(); closeRef.current() } }
    sky.addEventListener('keydown', onKey)
    return () => { sky.removeEventListener('keydown', onKey); if (previous?.isConnected) previous.focus() }
  }, [])
  // Put focus on the main button (Roll again) so Enter rolls again; fall back to the first button.
  useEffect(() => { (skyRef.current?.querySelector('.sky-btn') || skyRef.current?.querySelector('button'))?.focus() }, [status])

  const message = status === 'result' ? `The star chose ${food.name}, ${formatPrice(food.price)}`
    : status === 'empty' ? `No dish under ${formatPrice(budget)}` : status === 'error' ? error : 'Calling a shooting star'

  return (
    <div className={`sky ${quick ? 'sky--quick' : ''} ${failed ? 'sky--fizzle' : ''}`} ref={skyRef} role="dialog" aria-modal="true" aria-label="Shooting star" key={runId}>
      <p className="sr-only" role="status" aria-live="polite">{message}</p>
      {STARS.map(([x, y], i) => <span key={i} className="sky-star" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i * 0.37) % 2}s` }} />)}
      <div className="sky-horizon" aria-hidden="true" />

      {pending && !skipped && (
        <div className="sky-show" aria-hidden="true">
          <div className="sky-meteor">
            <div className="sky-tail" /><div className="sky-head" />
            {SHARDS.map(([x, y, d], i) => <span key={i} className="sky-shard" style={{ '--x': `${x}px`, '--y': `${y}px`, '--sd': `${d}s` }} />)}
          </div>
          <div className="sky-flare"><i /><b /><span className="sky-rainbow" /></div>
          <div className="sky-rays" />
          <div className="sky-flash" />
          {RAIN.map(([x, d, tone], i) => <span key={i} className={`sky-rain sky-rain--${tone}`} style={{ left: `${x}%`, '--rd': `${d}s` }} />)}
          {!quick && <div className="sky-clouds"><span className="sky-cloud sky-cloud--l" /><span className="sky-cloud sky-cloud--r" /><span className="sky-swirl" /></div>}
        </div>
      )}
      {pending && <button type="button" className="sky-skip" onClick={onSkip}>Skip ›</button>}

      {status === 'result' && (
        <div className="sky-reveal">
          <div className="sky-pillar" aria-hidden="true" />
          <div className="sky-card">
            <span className="st-tape" />
            <FoodPhoto food={food} />
            <b>{food.name}</b>
            <span>{categoryLabel(food.category)} · {formatPrice(food.price)}</span>
          </div>
          <div className="sky-acts">
            <button type="button" className="sky-link" onClick={onClose}>Back to the tower</button>
            <FindNearby food={food} className="sky-link" />
            <button type="button" className="sky-btn" onClick={onRetry}>Roll again</button>
          </div>
        </div>
      )}

      {failed && (
        <div className="sky-reveal">
          <p className="sky-msg">{status === 'empty' ? `The star found nothing under ${formatPrice(budget)}. Try a bigger budget.` : error}</p>
          <div className="sky-acts">
            <button type="button" className="sky-link" onClick={onClose}>Back to the tower</button>
            {status === 'error' && <button type="button" className="sky-btn" onClick={onRetry}>Try again</button>}
          </div>
        </div>
      )}
    </div>
  )
}
