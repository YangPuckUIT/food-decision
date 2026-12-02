import { useState } from 'react'
import './FoodPhoto.css'

// "Phở Bò" → "pho-bo": the file name rule for dish photos in public/images/foods/.
const photoSlug = name => name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// A dish photo inside a dashed frame. If no picture loads, the first letter shows instead.
// Files are tried in this order:
//   0. thumbs/<slug>.webp – only when `small` is set: a 280px copy, about 5× lighter, for grids and cards
//   1. <slug>.jpg  – the stock photos (108 dishes have one), so most dishes need one request
//   2. <slug>.webp – your own drawn art, for dishes without a photo
//   3. imageUrl from the database (older seed data points to .png files that do not exist)
export default function FoodPhoto({ food, className = '', small = false }) {
  const slug = photoSlug(food.name)
  const base = `/images/foods/${slug}`
  const tries = [...new Set([small && `/images/foods/thumbs/${slug}.webp`, `${base}.jpg`, `${base}.webp`, food.imageUrl].filter(Boolean))]

  // Which file we are trying, remembered per dish. When the dish changes, we start again at 0.
  // We change React state instead of touching the <img> in the DOM ourselves: removing a node
  // React still manages made React crash later ("removeChild") and left the page blank.
  const [attempt, setAttempt] = useState({ name: food.name, index: 0 })
  const index = attempt.name === food.name ? attempt.index : 0
  const src = tries[index] // undefined once every file failed → only the letter shows

  return (
    <div className={`food-photo ${className}`} aria-hidden="true">
      <b>{food.name.charAt(0)}</b>
      {src && <img key={src} src={src} alt="" loading="lazy" decoding="async" onError={() => setAttempt({ name: food.name, index: index + 1 })} />}
    </div>
  )
}
