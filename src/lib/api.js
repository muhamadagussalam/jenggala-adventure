import { mockApi } from './mockApi'

// Mode demo hanya boleh aktif saat dev lokal. Build produksi selalu memakai API asli,
// supaya .env.local yang tidak sengaja terikut tidak membuat situs online memakai localStorage.
export const USE_MOCK = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true'

const TOKEN_KEY = 'jenggala_token'
const USER_KEY = 'jenggala_user'

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function persistSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

async function request(action, body, token) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const response = await fetch(`/api/${action}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body || {}),
  })

  let data = {}
  try {
    data = await response.json()
  } catch {
    data = {}
  }

  if (!response.ok) {
    const error = new Error(
      data?.error || `Permintaan gagal (HTTP ${response.status}). Coba lagi sebentar.`,
    )
    error.status = response.status
    throw error
  }
  return data
}

function requireToken(token) {
  if (!token) throw new Error('Sesi berakhir. Silakan masuk kembali.')
}

export const api = {
  async login(username, password) {
    if (USE_MOCK) return mockApi.login(username, password)
    return request('login', { username, password })
  },

  async load(token) {
    requireToken(token)
    if (USE_MOCK) return mockApi.load(token)
    return request('load', {}, token)
  },

  async save(token, table, row) {
    requireToken(token)
    if (USE_MOCK) return mockApi.save(token, table, row)
    const result = await request('save', { table, row }, token)
    return result.row ?? result
  },

  async remove(token, table, id) {
    requireToken(token)
    if (USE_MOCK) return mockApi.remove(token, table, id)
    return request('delete', { table, id }, token)
  },

  async saveSettings(token, values) {
    requireToken(token)
    if (USE_MOCK) return mockApi.saveSettings(token, values)
    const result = await request('saveSettings', { values }, token)
    return result.pengaturan ?? result
  },

  async createSewa(token, payload) {
    requireToken(token)
    if (USE_MOCK) return mockApi.createSewa(token, payload)
    return request('createSewa', payload, token)
  },

  async createPengembalian(token, payload) {
    requireToken(token)
    if (USE_MOCK) return mockApi.createPengembalian(token, payload)
    return request('createPengembalian', payload, token)
  },

  async resetDemo(token) {
    requireToken(token)
    if (USE_MOCK) return mockApi.resetDemo(token)
    return request('resetDemo', {}, token)
  },
}
