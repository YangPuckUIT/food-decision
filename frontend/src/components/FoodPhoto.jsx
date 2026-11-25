import './FoodPhoto.css'

// A dish photo inside a dashed frame. Most dishes have no photo yet,
// so the first letter of the name shows underneath as a fallback.
export default function FoodPhoto({ food, className = '' }) {
  return (
    <div className={`food-photo ${className}`} aria-hidden="true">
      <b>{food.name.charAt(0)}</b>
      {food.imageUrl && <img src={food.imageUrl} alt="" onError={event => { event.currentTarget.remove() }} />}
    </div>
  )
}
