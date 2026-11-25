import { useEffect, useRef } from 'react'
import { Photo } from '../pages/FoodRollPage'
import { categoryLabel, formatPrice } from '../foodPresentation'
import './FoodRollOverlay.css'

const FALL_MS = 3100 // matches the CSS timeline below (star falls, flashes, rings)
const STARS = [[8, 11], [24, 26], [41, 7], [64, 19], [79, 9], [91, 31], [16, 68], [84, 75], [55, 88], [33, 52], [70, 46], [6, 90]]
const SPARKS = [[-180, -90], [170, -120], [220, 40], [-210, 70], [-40, -200], [60, 190], [130, 150], [-140, 160]]

// Full-screen night sky. While `status` is rolling/waiting the star falls;
// after FALL_MS we tell the hook the animation is done (onComplete), and it shows the result.
export default function FoodRollOverlay({ status, food, error, budget, skipped, runId, onSkip, onClose, onComplete, onRetry }) {
  const skyRef = useRef(null)
  const pending = status === 'rolling' || status === 'waiting'
  const failed = status === 'empty' || status === 'error'

  // Start the timer for each new roll. Reduced motion: no animation, finish at once.
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(onComplete, reduce ? 0 : FALL_MS)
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
  useEffect(() => { skyRef.current?.querySelector('button')?.focus() }, [status])

  const message = status === 'result' ? `The star chose ${food.name}, ${formatPrice(food.price)}`
    : status === 'empty' ? `No dish under ${formatPrice(budget)}` : status === 'error' ? error : 'Calling a shooting star'

  return (
    <div className={`sky ${failed ? 'sky--fizzle' : ''}`} ref={skyRef} role="dialog" aria-modal="true" aria-label="Shooting star" key={runId}>
      <p className="sr-only" role="status" aria-live="polite">{message}</p>
      {STARS.map(([x, y], i) => <span key={i} className="sky-star" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i * 0.37) % 2}s` }} />)}

      {pending && !skipped && (
        <div aria-hidden="true">
          <div className="sky-meteor"><div className="sky-tail" /><div className="sky-head" /></div>
          <div className="sky-ring" /><div className="sky-ring sky-ring--2" />
          {SPARKS.map(([dx, dy], i) => <span key={i} className="sky-spark" style={{ '--dx': `${dx}px`, '--dy': `${dy}px` }} />)}
          <div className="sky-flash" />
        </div>
      )}
      {pending && <button type="button" className="sky-skip" onClick={onSkip}>Skip ›</button>}

      {status === 'result' && (
        <div className="sky-reveal">
          <div className="sky-pillar" aria-hidden="true" />
          <div className="sky-card">
            <span className="st-tape" />
            <Photo food={food} />
            <b>{food.name}</b>
            <span>{categoryLabel(food.category)} · {formatPrice(food.price)}</span>
          </div>
          <div className="sky-acts">
            <button type="button" className="sky-link" onClick={onClose}>Back to the tower</button>
            <button type="button" className="sky-btn" onClick={onRetry}>Roll again</button>
          </div>
        </div>
      )}

      {failed && (
        <div className="sky-reveal">
          <div className="sky-meteor sky-meteor--fade" aria-hidden="true"><div className="sky-tail" /><div className="sky-head" /></div>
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
