const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

// The free Render server falls asleep when nobody uses it, and the first request
// after that can take up to about a minute. So we wait up to 60 s instead of 15 s,
// and after 4 s we tell the page (event "api-slow") so it can show a "waking up" note.
const TIMEOUT_MS = 60000
const SLOW_MS = 4000
let slowCount = 0
const announce = () => window.dispatchEvent(new CustomEvent('api-slow', { detail: slowCount > 0 }))

async function request(path, options = {}) {
  const controller = new AbortController()
  let timedOut = false
  const timer = window.setTimeout(() => { timedOut = true; controller.abort() }, TIMEOUT_MS)
  let slow = false
  const slowTimer = window.setTimeout(() => { slow = true; slowCount++; announce() }, SLOW_MS)
  const cancel = () => controller.abort()
  options.signal?.addEventListener('abort', cancel, { once: true })
  if (options.signal?.aborted) cancel()
  try {
    const response = await fetch(`${BASE}/api${path}`, {
      ...options,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    })
    const payload = await response.json()
    if (!response.ok) return { error: payload.error || { code: 'REQUEST_FAILED', message: 'The request could not be completed.' } }
    return payload
  } catch {
    return { error: { code: timedOut ? 'REQUEST_TIMEOUT' : controller.signal.aborted ? 'REQUEST_ABORTED' : 'NETWORK_ERROR', message: timedOut ? 'The server took too long to answer. Please try again.' : controller.signal.aborted ? 'The request was cancelled.' : 'Cannot reach the server. Check that the backend is running, then try again.' } }
  } finally {
    window.clearTimeout(timer)
    window.clearTimeout(slowTimer)
    if (slow) { slowCount--; announce() }
    options.signal?.removeEventListener('abort', cancel)
  }
}
// Called once when the site opens: wakes the server while the visitor is still reading.
export const wakeServer = () => request('/health')
export const getRandomFood = (maxPrice, options = {}) => request(`/foods/random?maxPrice=${encodeURIComponent(maxPrice)}`, options)
export const getFoods = (options = {}) => request('/foods', options)
export const getFood = (id, options = {}) => request(`/foods/${encodeURIComponent(id)}`, options)
export const getRecommendations = (input, options = {}) => request('/recommendations', { ...options, method: 'POST', body: JSON.stringify(input) })
export const getGroupDecision = (input, options = {}) => request('/group-decision', { ...options, method: 'POST', body: JSON.stringify(input) })

// Admin (The Royal Kitchen): every call sends the kitchen key in the X-Admin-Key header.
const admin = (key, options = {}) => ({ ...options, headers: { ...options.headers, 'X-Admin-Key': key } })
export const checkAdmin = (key, options = {}) => request('/admin/check', admin(key, options))
export const createFood = (food, key, options = {}) => request('/foods', admin(key, { ...options, method: 'POST', body: JSON.stringify(food) }))
export const updateFood = (id, food, key, options = {}) => request(`/foods/${encodeURIComponent(id)}`, admin(key, { ...options, method: 'PUT', body: JSON.stringify(food) }))
export const deleteFood = (id, key, options = {}) => request(`/foods/${encodeURIComponent(id)}`, admin(key, { ...options, method: 'DELETE' }))
