// The Oracle reads a wish written in everyday words and turns it into the four answers.
// No AI: just keyword rules, so every result can be explained. English and Vietnamese
// (with or without accents) both work. Anything it does not recognise is simply ignored.

// "Phở bò, hơi cay" → "pho bo, hoi cay": lowercase, no accents, so one rule matches both.
const fold = text => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd')

// Does any of these words / phrases appear as whole words in the text?
const has = (text, words) => words.some(word => new RegExp(`(^|[^a-z])${word}($|[^a-z])`).test(text))

const CATEGORY_WORDS = [
  ['noodle-soup', ['soup', 'soupy', 'noodles?', 'broth', 'pho', 'bun', 'mi', 'hu tieu', 'mon nuoc']],
  ['rice', ['rice', 'com']],
  ['fast-food', ['fast ?food', 'burgers?', 'pizza', 'fries', 'fried chicken', 'sandwich(es)?', 'do an nhanh']],
  ['hotpot-grill', ['hot ?pot', 'grill(ed)?', 'bbq', 'barbecue', 'lau', 'nuong']],
  ['street-snack', ['snacks?', 'street ?food', 'an vat', 'nibbles?']],
]
// Checked in this order: the first group that matches wins ("not spicy" must beat "spicy").
const SPICE_WORDS = [
  [0, ['no spice', 'not spicy', 'non ?spicy', 'without chili', 'khong cay', 'ko cay', 'k cay']],
  [1, ['a bit spicy', 'a little spicy', 'slightly spicy', 'mild(ly)?( spicy)?', 'medium', 'hoi cay', 'cay vua', 'cay nhe']],
  [2, ['very spicy', 'spicy', 'hot', 'fiery', 'cay', 'rat cay', 'cay lam']],
]
const HUNGER_WORDS = [
  [1, ['not too full', 'light', 'a little hungry', 'not very hungry', 'small', 'nhe', 'nhe bung', 'hoi doi', 'an nhe']],
  [3, ['starving', 'very hungry', 'so hungry', 'filling', 'full', 'big', 'huge', 'doi lam', 'doi qua', 'no cang', 'that no']],
  [2, ['hungry', 'normal', 'doi', 'vua']],
]

// "under 60k", "60.000đ", "60 nghìn" → 60000. Clamped to the slider: 20.000–300.000, steps of 5.000.
function readBudget(text) {
  const match = text.match(/(\d+(?:[.,]\d{3})*)\s*(k|nghin|ngan|ng)?\s*(d|vnd|dong)?(?![a-z0-9])/)
  if (!match) return null
  let value = Number(match[1].replace(/[.,]/g, ''))
  if (match[2]) value *= 1000 // "60k", "60 nghìn" 
  if (value < 1000) return null // "2 people" is not a budget
  return Math.min(300000, Math.max(20000, Math.round(value / 5000) * 5000))
}

export function readWish(raw) {
  const text = fold(raw)
  // "bánh mì" is a sandwich, not a noodle ("mì"): rename it before matching food types.
  const foodText = text.replace(/banh mi/g, 'sandwich')
  const categories = CATEGORY_WORDS.filter(([, words]) => has(foodText, words)).map(([key]) => key)
  // "hot pot" is food, not spice: remove it before looking for spice words.
  const spiceText = text.replace(/hot ?pot/g, ' ')
  const spicy = SPICE_WORDS.find(([, words]) => has(spiceText, words))?.[0] ?? null
  const fullness = HUNGER_WORDS.find(([, words]) => has(text, words))?.[0] ?? null
  const budget = readBudget(text)
  return { budget, categories, spicy, fullness }
}
