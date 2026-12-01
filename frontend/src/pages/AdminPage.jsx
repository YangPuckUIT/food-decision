import { useEffect, useState } from 'react'
import { checkAdmin, createFood, deleteFood, getFoods, updateFood } from '../api/foods'
import { categories, categoryLabel, formatPrice } from '../foodPresentation'
import './AdminPage.css'

// The Royal Kitchen: the admin page. Add, edit and delete dishes.
// It is locked with one shared key (ADMIN_KEY on the server). The key is kept in
// sessionStorage, so it is forgotten when the browser tab is closed.
const KEY_STORE = 'admin:key'
const readKey = () => { try { return sessionStorage.getItem(KEY_STORE) || '' } catch { return '' } }
const saveKey = key => { try { key ? sessionStorage.setItem(KEY_STORE, key) : sessionStorage.removeItem(KEY_STORE) } catch { /* storage blocked: key lives only in memory */ } }

const SPICY = ['Not spicy', 'Medium', 'Hot']
const FULLNESS = ['Light', 'Filling', 'Very filling']
const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack']
const EMPTY = { name: '', price: 30000, category: 'rice', spicy: 0, fullness: 2, calories: 500, description: '', cuisine: 'Vietnamese', meal: ['Lunch', 'Dinner'], tags: '', imageUrl: '' }

// food from the API → form values (tags become one comma-separated text)
const toForm = food => ({ ...EMPTY, ...food, tags: (food.tags || []).join(', '), imageUrl: food.imageUrl || '' })
// form values → request body for the API
const toBody = form => ({
  name: form.name, price: Number(form.price), category: form.category, spicy: form.spicy, fullness: form.fullness,
  calories: Number(form.calories), description: form.description, cuisine: form.cuisine, meal: form.meal,
  tags: form.tags.split(',').map(tag => tag.trim()).filter(Boolean), imageUrl: form.imageUrl.trim(),
})
// Fold accents so "pho" finds "Phở".
const fold = text => text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()

export default function AdminPage({ onNavigate }) {
  const [key, setKey] = useState(readKey)
  const [unlocked, setUnlocked] = useState(false)
  const [keyInput, setKeyInput] = useState('')
  const [foods, setFoods] = useState([])
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null) // id of the dish in the form, or null for a new dish
  const [form, setForm] = useState(EMPTY)
  const [confirmId, setConfirmId] = useState(null) // dish waiting for "yes, delete"
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null) // { kind: 'ok' | 'error', text }

  // A saved key from earlier in this tab: check it is still right.
  useEffect(() => {
    if (!key || unlocked) return
    const controller = new AbortController()
    checkAdmin(key, { signal: controller.signal }).then(result => {
      if (controller.signal.aborted) return
      if (result.error) { setKey(''); saveKey('') } else setUnlocked(true)
    })
    return () => controller.abort()
  }, [key, unlocked])

  // Load the dish list once unlocked.
  useEffect(() => {
    if (!unlocked) return
    const controller = new AbortController()
    getFoods({ signal: controller.signal }).then(result => {
      if (controller.signal.aborted) return
      if (result.error) setMessage({ kind: 'error', text: result.error.message })
      else setFoods(result.data)
    })
    return () => controller.abort()
  }, [unlocked])

  // Every API answer goes through here: a wrong key locks the page again.
  function handleError(error) {
    if (error.code === 'UNAUTHORIZED') { lock(); setMessage({ kind: 'error', text: 'Your key is no longer valid. Please unlock again.' }); return }
    setMessage({ kind: 'error', text: error.message })
  }

  async function unlock(event) {
    event.preventDefault()
    const typed = keyInput.trim()
    if (!typed) return
    setBusy(true)
    const result = await checkAdmin(typed)
    setBusy(false)
    if (result.error) { setMessage({ kind: 'error', text: result.error.message }); return }
    saveKey(typed); setKey(typed); setKeyInput(''); setMessage(null); setUnlocked(true)
  }

  function lock() { saveKey(''); setKey(''); setUnlocked(false); setFoods([]) }

  function startNew() { setEditing(null); setForm(EMPTY); setMessage(null) }
  function startEdit(food) { setEditing(food._id); setForm(toForm(food)); setConfirmId(null); setMessage(null) }
  const set = (field, value) => setForm(current => ({ ...current, [field]: value }))
  const toggleMeal = meal => set('meal', form.meal.includes(meal) ? form.meal.filter(m => m !== meal) : [...form.meal, meal])

  async function save(event) {
    event.preventDefault()
    if (form.meal.length === 0) { setMessage({ kind: 'error', text: 'Pick at least one meal.' }); return }
    setBusy(true)
    const body = toBody(form)
    const result = editing ? await updateFood(editing, body, key) : await createFood(body, key)
    setBusy(false)
    if (result.error) { handleError(result.error); return }
    const saved = result.data
    setFoods(list => (editing ? list.map(food => food._id === saved._id ? saved : food) : [...list, saved]).sort((a, b) => a.price - b.price || a.name.localeCompare(b.name)))
    setMessage({ kind: 'ok', text: editing ? `Saved changes to ${saved.name}.` : `${saved.name} joined the kingdom.` })
    setEditing(saved._id); setForm(toForm(saved))
  }

  async function remove(food) {
    setBusy(true)
    const result = await deleteFood(food._id, key)
    setBusy(false)
    setConfirmId(null)
    if (result.error) { handleError(result.error); return }
    setFoods(list => list.filter(item => item._id !== food._id))
    if (editing === food._id) startNew()
    setMessage({ kind: 'ok', text: `${food.name} was removed.` })
  }

  // ---------- Locked: ask for the key ----------
  if (!unlocked) {
    return (
      <main id="main-content" className="ad">
        <form className="ad-gate" onSubmit={unlock}>
          <span className="ad-kick">Staff only</span>
          <h1 data-page-title tabIndex={-1}>The Royal Kitchen</h1>
          <p className="ad-muted">This is where new dishes join the kingdom. Enter the kitchen key to continue.</p>
          <label className="ad-field">
            <span>Kitchen key</span>
            <input type="password" autoComplete="current-password" value={keyInput} onChange={event => setKeyInput(event.target.value)} required />
          </label>
          {message && <p className={`ad-msg ad-msg--${message.kind}`} role="alert">{message.text}</p>}
          <div className="ad-acts">
            <button type="submit" className="ad-btn" disabled={busy || !keyInput.trim()}>{busy ? 'Checking…' : 'Unlock'}</button>
            <button type="button" className="ad-link" onClick={() => onNavigate('home')}>← Back to the map</button>
          </div>
        </form>
      </main>
    )
  }

  // ---------- Unlocked: list on the left, form on the right ----------
  const shown = foods.filter(food => fold(food.name).includes(fold(query.trim())))
  return (
    <main id="main-content" className="ad">
      <div className="ad-book">
        <section className="ad-page ad-page--left">
          <div className="ad-between">
            <button type="button" className="ad-link ad-back" onClick={() => onNavigate('home')}>← Back to the map</button>
            <button type="button" className="ad-link ad-back" onClick={lock}>Lock the kitchen</button>
          </div>
          <div className="ad-between">
            <h1 data-page-title tabIndex={-1}>The Royal Kitchen</h1>
            <span className="ad-muted">{foods.length} dishes</span>
          </div>
          <label className="ad-field">
            <span>Find a dish</span>
            <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="e.g. pho" />
          </label>
          <ul className="ad-list">
            {shown.map(food => (
              <li key={food._id} className={editing === food._id ? 'is-on' : ''}>
                <span className="ad-name"><b>{food.name}</b><small>{categoryLabel(food.category)} · {formatPrice(food.price)}</small></span>
                {confirmId === food._id ? (
                  <span className="ad-confirm" role="group" aria-label={`Delete ${food.name}?`}>
                    <span>Delete?</span>
                    <button type="button" className="ad-danger" disabled={busy} onClick={() => remove(food)}>Yes</button>
                    <button type="button" className="ad-link" onClick={() => setConfirmId(null)}>No</button>
                  </span>
                ) : (
                  <span className="ad-row-acts">
                    <button type="button" className="ad-link" onClick={() => startEdit(food)} aria-label={`Edit ${food.name}`}>Edit</button>
                    <button type="button" className="ad-link ad-del" onClick={() => setConfirmId(food._id)} aria-label={`Delete ${food.name}`}>Delete</button>
                  </span>
                )}
              </li>
            ))}
            {shown.length === 0 && <li className="ad-muted">No dish matches “{query}”.</li>}
          </ul>
        </section>

        <section className="ad-page ad-page--right">
          <div className="ad-between">
            <h2>{editing ? `Edit: ${foods.find(food => food._id === editing)?.name || form.name}` : 'Add a new dish'}</h2>
            {editing && <button type="button" className="ad-link" onClick={startNew}>+ New dish</button>}
          </div>
          {message && <p className={`ad-msg ad-msg--${message.kind}`} role={message.kind === 'error' ? 'alert' : 'status'}>{message.text}</p>}
          <form className="ad-form" onSubmit={save}>
            <label className="ad-field ad-wide"><span>Name</span>
              <input value={form.name} onChange={event => set('name', event.target.value)} maxLength={80} required /></label>
            <label className="ad-field"><span>Price (VND)</span>
              <input type="number" min={1000} max={5000000} step={1000} value={form.price} onChange={event => set('price', event.target.value)} required /></label>
            <label className="ad-field"><span>Type</span>
              <select value={form.category} onChange={event => set('category', event.target.value)}>
                {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select></label>
            <fieldset className="ad-field"><legend>Spice</legend>
              <div className="ad-chips">{SPICY.map((label, i) => <label key={label} className="ad-chip"><input type="radio" name="spicy" checked={form.spicy === i} onChange={() => set('spicy', i)} />{label}</label>)}</div></fieldset>
            <fieldset className="ad-field"><legend>How full</legend>
              <div className="ad-chips">{FULLNESS.map((label, i) => <label key={label} className="ad-chip"><input type="radio" name="fullness" checked={form.fullness === i + 1} onChange={() => set('fullness', i + 1)} />{label}</label>)}</div></fieldset>
            <fieldset className="ad-field ad-wide"><legend>Good for</legend>
              <div className="ad-chips">{MEALS.map(meal => <label key={meal} className="ad-chip"><input type="checkbox" checked={form.meal.includes(meal)} onChange={() => toggleMeal(meal)} />{meal}</label>)}</div></fieldset>
            <label className="ad-field"><span>Calories</span>
              <input type="number" min={0} max={5000} step={10} value={form.calories} onChange={event => set('calories', event.target.value)} required /></label>
            <label className="ad-field"><span>Cuisine</span>
              <input value={form.cuisine} onChange={event => set('cuisine', event.target.value)} maxLength={40} required /></label>
            <label className="ad-field ad-wide"><span>Field notes (description)</span>
              <textarea value={form.description} onChange={event => set('description', event.target.value)} maxLength={300} rows={3} required /></label>
            <label className="ad-field ad-wide"><span>Tags <small>(optional, separated by commas)</small></span>
              <input value={form.tags} onChange={event => set('tags', event.target.value)} placeholder="street-food, sweet" /></label>
            <label className="ad-field ad-wide"><span>Picture path <small>(optional, a file in public/images/foods)</small></span>
              <input value={form.imageUrl} onChange={event => set('imageUrl', event.target.value)} placeholder="/images/foods/banh-trang-tron.jpg" /></label>
            <div className="ad-acts ad-wide">
              <button type="submit" className="ad-btn" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add to the kingdom'}</button>
              {editing && <button type="button" className="ad-link" onClick={startNew}>Cancel</button>}
            </div>
          </form>
        </section>
      </div>
    </main>
  )
}
