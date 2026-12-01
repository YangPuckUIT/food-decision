const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

async function request(path, options = {}) {
  const controller = new AbortController()
  let timedOut = false
  const timer = window.setTimeout(() => { timedOut = true; controller.abort() }, 15000)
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
    options.signal?.removeEventListener('abort', cancel)
  }
}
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
