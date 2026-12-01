export const categories = [
  ['noodle-soup', 'Noodle Soup'], ['rice', 'Rice'], ['fast-food', 'Fast Food'],
  ['hotpot-grill', 'Hotpot & Grill'], ['street-snack', 'Street Snack'], ['other', 'Other'],
]
export const categoryLabel = category => categories.find(([key]) => key === category)?.[1] || category || 'Uncategorized'
export const formatPrice = value => Number(value).toLocaleString('vi-VN') + 'đ'
export const ready = food => categories.some(([key]) => key === food.category) && [0, 1, 2].includes(food.spicy) &&
  [1, 2, 3].includes(food.fullness) && Number.isSafeInteger(food.price) && food.price >= 0
export const toggle = (items, item) => items.includes(item) ? items.filter(value => value !== item) : [...items, item]
