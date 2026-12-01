import './FoodPhoto.css'

// "Phở Bò" → "pho-bo": the file name rule for dish photos in public/images/foods/.
const photoSlug = name => name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// A dish photo inside a dashed frame.
// The database has no image paths yet, so when imageUrl is empty we look for
// /images/foods/<slug>.webp, then <slug>.jpg. If none exists, the first letter shows instead.
export default function FoodPhoto({ food, className = '' }) {
  const base = `/images/foods/${photoSlug(food.name)}`
  // Try the database path first, then <slug>.webp (your own art), then <slug>.jpg (stock photo).
  const tries = [food.imageUrl, `${base}.webp`, `${base}.jpg`].filter(Boolean)
  function next(event) {
    const img = event.currentTarget
    const i = Number(img.dataset.try || 0) + 1
    if (i < tries.length) { img.dataset.try = i; img.src = tries[i] } else img.remove()
  }
  return (
    <div className={`food-photo ${className}`} aria-hidden="true">
      <b>{food.name.charAt(0)}</b>
      <img key={food.name} src={tries[0]} alt="" loading="lazy" onError={next} />
    </div>
  )
}
