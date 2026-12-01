import { useEffect, useRef, useState } from 'react'
import './KingdomMap.css'

// Every place on the map. l/t/w are percentages of the map box; ar = image height / width.
// `mode` is the page it opens (see state/navigation.js). Town Square has no page: it is the guide.
const PLACES = [
  { art: 'tent', name: "Oracle's Tent", sub: '3 picks for your taste', mode: 'oracle', l: 13.09, t: 5.5, w: 16.04, ar: 1.094, kind: 'Recommendation', cta: 'Enter the tent', text: 'Tell the Oracle your budget, cravings, spice and hunger. The crystal ball names your three best dishes and tells you why.' },
  { art: 'tavern', name: 'Round Table', sub: 'Decide with friends', mode: 'group', l: 71.48, t: -4.97, w: 14.88, ar: 1.599, kind: 'Group decision', cta: 'Take a seat', text: 'Eating with friends? Everyone puts a dish on the table, the table kicks off what doesn’t fit, then rolls to pick the winner.' },
  { art: 'pavilion', name: 'Town Square', sub: 'Not sure? Start here', mode: null, guide: true, l: 40.82, t: 21.68, w: 18.39, ar: 1.204, kind: 'Visitor’s guide', text: 'Not sure where to go? Pick what fits you right now and the road will take you there.' },
  { art: 'library', name: 'Library', sub: 'Browse all dishes', mode: 'codex', l: 13.67, t: 46.94, w: 16.72, ar: 1.388, kind: 'Explore', cta: 'Open the Library', text: 'Every dish in the kingdom, recorded like creatures in a field guide. Search, filter and read their field notes.' },
  { art: 'windmill', name: 'Star Tower', sub: '1 random dish in budget', mode: 'roll', l: 73.48, t: 36.59, w: 16.21, ar: 1.773, kind: 'Food roll', cta: 'Climb the tower', text: 'Can’t decide at all? Set your budget, call a shooting star, and let fate pick one dish for you.' },
]

// Town Square's guide: a situation → the place that fits it.
// `short` is the same idea in a few words, for the quick guide above the map.
const GUIDE = [
  ['roll', 'I’m alone and can’t choose anything', 'Can’t choose at all'],
  ['oracle', 'I know what I like, suggest something', 'Know what I like'],
  ['group', 'I’m eating with friends', 'Eating with friends'],
  ['codex', 'I just want to look around', 'Just looking around'],
]

// First visit: a "Start here" bubble over Town Square until any place is opened.
const SEEN_KEY = 'map:seen'
function readSeen() { try { return localStorage.getItem(SEEN_KEY) === '1' } catch { return false } }
function writeSeen() { try { localStorage.setItem(SEEN_KEY, '1') } catch { /* storage blocked: bubble shows again next time */ } }

const HEIGHT_PER_WIDTH = 1.6 // map box is 16:10, so 1% of width = 1.6% of height
const indexOfMode = mode => PLACES.findIndex(p => p.mode === mode)
// Bottom-centre of a building, in % of the map box: where its road starts.
const baseOf = p => [p.l + p.w / 2, p.t + p.w * p.ar * HEIGHT_PER_WIDTH * 0.86]

// ---------- Map decoration: a simple treasure-map look drawn in SVG ----------
// Coordinates use a 160 × 100 box (same 16:10 shape as the map), so circles stay round.
const U = 1.6 // 1% of map width = 1.6 units
const roadOf = p => { const [bx, by] = baseOf(p); const [hx, hy] = baseOf(PLACES.find(q => q.guide)); return [hx, hy, (bx + hx) / 2, Math.max(by, hy) + 6, bx, by] }
function blob(cx, cy, rx, ry, seed, bump = 0.12) {
  const pts = []
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2
    const k = 1 + bump * Math.sin(a * 3 + seed) + bump * 0.6 * Math.sin(a * 5 + seed * 2)
    pts.push(`${(cx + Math.cos(a) * rx * k).toFixed(2)} ${(cy + Math.sin(a) * ry * k).toFixed(2)}`)
  }
  return `M${pts.join(' L')} Z`
}
const WAVES = [[8, 34], [40, 8], [60, 92], [100, 95], [140, 62], [150, 20], [6, 92], [118, 8], [36, 90]]
const LABELS = [
  { text: 'Noodle Sea', x: 50, y: 12, r: -4 },
  { text: 'Spice Hills', x: 132, y: 92, r: 3 },
  { text: 'Honey Coast', x: 14, y: 96, r: -2 },
  { text: 'Misty Bay', x: 150, y: 46, r: 90 },
]
function MapDecor() {
  const cx = 99, cy = 13 // compass
  return (
    <svg className="km-deco" viewBox="0 0 160 100" aria-hidden="true">
      {/* rhumb lines from the compass, like old sea charts */}
      {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return <line key={i} className="km-rhumb" x1={cx} y1={cy} x2={cx + Math.cos(a) * 220} y2={cy + Math.sin(a) * 220} /> })}
      {/* sea waves */}
      {WAVES.map(([x, y], i) => <path key={i} className="km-wave" d={`M${x - 3} ${y} q1.5 -1.4 3 0 t3 0`} />)}
      {/* an island under every building */}
      {PLACES.map((p, i) => {
        const [bx, by] = baseOf(p)
        const x = bx * U, y = by, rx = p.w * U * 0.62, ry = rx * 0.42
        return (
          <g key={p.art}>
            <path className="km-coast" d={blob(x, y - ry * 0.35, rx * 1.16, ry * 1.2, i * 1.7)} />
            <path className="km-land" d={blob(x, y - ry * 0.35, rx, ry, i * 1.7)} />
          </g>
        )
      })}
      {/* X marks halfway along each road */}
      {PLACES.filter(p => !p.guide).map(p => {
        const [x0, y0, qx, qy, x1, y1] = roadOf(p)
        const mx = (0.25 * x0 + 0.5 * qx + 0.25 * x1) * U, my = 0.25 * y0 + 0.5 * qy + 0.25 * y1
        return <path key={p.art} className="km-x" d={`M${mx - 1.4} ${my - 1.4} L${mx + 1.4} ${my + 1.4} M${mx + 1.4} ${my - 1.4} L${mx - 1.4} ${my + 1.4}`} />
      })}
      {/* compass rose */}
      <g className="km-compass" transform={`translate(${cx} ${cy})`}>
        <circle r="7" /><circle r="5.2" className="km-compass-inner" />
        <path d="M0 -9 L1.6 0 L0 9 L-1.6 0 Z" /><path d="M-9 0 L0 1.6 L9 0 L0 -1.6 Z" className="km-compass-alt" />
        <text y="-10.2" textAnchor="middle">N</text>
      </g>
      {LABELS.map(l => <text key={l.text} className="km-region" x={l.x} y={l.y} transform={`rotate(${l.r} ${l.x} ${l.y})`} textAnchor="middle">{l.text}</text>)}
    </svg>
  )
}

export default function KingdomMap({ onNavigate }) {
  const [open, setOpen] = useState(null) // index of the place being introduced, or null
  const [seen, setSeen] = useState(readSeen)
  const panelRef = useRef(null)
  const lastSpot = useRef(null)

  const hub = PLACES.find(p => p.guide)
  const [hx, hy] = baseOf(hub)

  // Zoom: move the map so the chosen building sits left of the panel (or on top, on phones).
  let zoom
  if (open !== null) {
    const p = PLACES[open]
    const cx = p.l + p.w / 2
    const cy = p.t + p.w * p.ar * HEIGHT_PER_WIDTH * 0.55
    const narrow = window.innerWidth <= 860
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    zoom = reduce ? undefined : { transformOrigin: `${cx}% ${cy}%`, transform: `translate(${(narrow ? 50 : 32) - cx}%, ${(narrow ? 50 : 52) - cy}%) scale(${narrow ? 1.5 : 1.7})` }
  }

  function openPlace(i, event) {
    if (event && open === null) lastSpot.current = event.currentTarget
    setOpen(i)
    if (!seen) { setSeen(true); writeSeen() }
  }
  function close() {
    setOpen(null)
    if (lastSpot.current) lastSpot.current.focus({ preventScroll: true })
  }

  // When the panel opens or changes, move keyboard focus into it. Esc closes it.
  useEffect(() => {
    if (open === null) return
    panelRef.current?.querySelector('button')?.focus({ preventScroll: true })
    const onKey = event => { if (event.key === 'Escape') { event.preventDefault(); setOpen(null) } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const place = open !== null ? PLACES[open] : null

  return (
    <main id="main-content" className="km">
      <div className="km-sheet"><div className="km-paper">
        <div className="km-top">
        <header className="km-head">
          <span className="km-kick">The Kingdom Map</span>
          <h1 tabIndex={-1} data-page-title>Where to today?</h1>
          <p>Each place decides in its own way. Tap one to learn more.{' '}
            <button type="button" className="km-link" onClick={() => onNavigate('welcome')}>What is this place?</button></p>
        </header>

        {/* Quick guide: pick your situation, the map zooms to the place that fits */}
        <nav className="km-quick" aria-label="Quick guide">
          <span className="km-quick-label">Which place is for me?</span>
          {GUIDE.map(([mode, , short]) => {
            const k = indexOfMode(mode)
            return (
              <button type="button" className={`km-chip ${open === k ? 'is-on' : ''}`} key={mode} onClick={event => openPlace(k, event)}>
                <img src={`/images/art/spot-${PLACES[k].art}.webp`} alt="" />
                <span><b>{short}</b><small>{PLACES[k].name}</small></span>
              </button>
            )
          })}
        </nav>
        {/* Staff entrance: the footer is hidden on computers, so the admin link lives here */}
        <button type="button" className="km-link km-staff" onClick={() => onNavigate('admin')}>Staff: Royal Kitchen →</button>
        </div>

        <div className={`km-view ${open !== null ? 'is-zoomed' : ''}`}>
          <div className="km-art" style={zoom} role="group" aria-label="Kingdom map">
            <MapDecor />
            <svg className="km-roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {PLACES.filter(p => !p.guide).map(p => {
                const [bx, by] = baseOf(p)
                return <path key={p.art} vectorEffect="non-scaling-stroke" d={`M${hx} ${hy} Q${(bx + hx) / 2} ${Math.max(by, hy) + 6} ${bx} ${by}`} />
              })}
            </svg>
            {PLACES.map((p, i) => (
              <button type="button" key={p.art} className={`km-spot ${open === i ? 'is-on' : ''}`}
                style={{ left: `${p.l}%`, top: `${p.t}%`, width: `${p.w}%`, zIndex: i + 1, animationDelay: `${0.15 + i * 0.12}s` }}
                aria-label={`${p.name}, ${p.sub}`} onClick={event => openPlace(i, event)}>
                <img src={`/images/art/spot-${p.art}.webp`} alt="" draggable="false" />
                <span className="km-sign"><b>{p.name}</b><small>{p.sub}</small></span>
                {p.guide && !seen && open === null && <span className="km-start" aria-hidden="true">Start here!</span>}
              </button>
            ))}
          </div>

          {place && (
            <aside className="km-intro" ref={panelRef} role="dialog" aria-modal="false" aria-labelledby="km-intro-title" key={place.art}>
              <img src={`/images/art/spot-${place.art}.webp`} alt="" />
              <span className="km-kind">{place.kind}</span>
              <h2 id="km-intro-title">{place.name}</h2>
              <p>{place.text}</p>
              {place.guide && (
                <div className="km-guide">
                  {GUIDE.map(([mode, label]) => {
                    const k = indexOfMode(mode)
                    return (
                      <button type="button" className="km-option" key={mode} onClick={() => openPlace(k)}>
                        <img src={`/images/art/spot-${PLACES[k].art}.webp`} alt="" />
                        <span><b>{label}</b><small>→ {PLACES[k].name}</small></span>
                      </button>
                    )
                  })}
                </div>
              )}
              <div className="km-acts">
                {place.mode && <button type="button" className="km-btn" onClick={() => onNavigate(place.mode)}>{place.cta}</button>}
                <button type="button" className="km-link" onClick={close}>← Back to the map</button>
              </div>
            </aside>
          )}
        </div>
      </div></div>
    </main>
  )
}
