import './FindNearby.css'

// "Find it nearby": opens Google Maps searching for this dish around the visitor.
// It is a plain Google Maps URL (https://developers.google.com/maps/documentation/urls),
// so there is no API key, no billing and no GPS code here: Google Maps uses the
// visitor's own location. On phones it opens the Google Maps app.
const mapsSearchUrl = name => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} near me`)}`

export default function FindNearby({ food, className = '' }) {
  return (
    <a className={`nearby ${className}`} href={mapsSearchUrl(food.name)} target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21Z" /><circle cx="12" cy="9.8" r="2.4" /></svg>
      Find it nearby<span className="nearby__hint"> (opens Google Maps)</span>
    </a>
  )
}
