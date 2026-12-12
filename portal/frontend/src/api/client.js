const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1'

export function getStoredTokens() {
  return {
    access: localStorage.getItem('stayease_access_token'),
    refresh: localStorage.getItem('stayease_refresh_token'),
  }
}

export function setStoredTokens(access, refresh) {
  if (access) localStorage.setItem('stayease_access_token', access)
  if (refresh) localStorage.setItem('stayease_refresh_token', refresh)
}

export function clearStoredTokens() {
  localStorage.removeItem('stayease_access_token')
  localStorage.removeItem('stayease_refresh_token')
}

let refreshPromise = null

async function tryRefreshToken() {
  const { refresh } = getStoredTokens()
  if (!refresh) return false

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refresh }),
    })
      .then(async (res) => {
        if (!res.ok) return false
        const payload = await res.json()
        if (payload?.success && payload?.data?.access_token) {
          setStoredTokens(payload.data.access_token, payload.data.refresh_token)
          return true
        }
        return false
      })
      .catch(() => false)
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

export async function apiRequest(path, options = {}, _retried = false) {
  const { access } = getStoredTokens()
  const isFormData = options.body instanceof FormData
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  }
  if (access) {
    headers.Authorization = `Bearer ${access}`
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (res.status === 401 && !_retried && !path.startsWith('/auth/login') && !path.startsWith('/auth/refresh')) {
    const refreshed = await tryRefreshToken()
    if (refreshed) {
      return apiRequest(path, options, true)
    }
    clearStoredTokens()
  }

  const payload = await res.json().catch(() => ({ success: false, message: 'Server returned non-JSON response' }))
  if (!res.ok || payload?.success === false) {
    throw new Error(payload?.message || payload?.detail || `Request failed (${res.status})`)
  }
  return payload
}

export async function downloadProtectedFile(path, filename) {
  const { access } = getStoredTokens()
  const res = await fetch(`${API_BASE}${path}`, {
    headers: access ? { Authorization: `Bearer ${access}` } : {},
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || `Download failed (${res.status})`)
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

export function formatDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatDateTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
