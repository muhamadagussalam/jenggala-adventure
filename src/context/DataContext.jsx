import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from './AuthContext'

const DataContext = createContext(null)

export function DataProvider({ children }) {
  const { token, logout } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    if (!token) return null
    setLoading(true)
    try {
      const result = await api.load(token)
      setData(result)
      setError('')
      return result
    } catch (err) {
      if (err.status === 401) {
        logout()
        return null
      }
      setError(err.message || 'Gagal memuat data.')
      return null
    } finally {
      setLoading(false)
    }
  }, [token, logout])

  useEffect(() => {
    refresh()
  }, [refresh])

  const run = useCallback(
    async (operation) => {
      const result = await operation()
      await refresh()
      return result
    },
    [refresh],
  )

  const value = useMemo(
    () => ({
      data,
      loading,
      error,
      refresh,
      save: (table, row) => run(() => api.save(token, table, row)),
      remove: (table, id) => run(() => api.remove(token, table, id)),
      saveSettings: (values) => run(() => api.saveSettings(token, values)),
      createSewa: (payload) => run(() => api.createSewa(token, payload)),
      createPengembalian: (payload) => run(() => api.createPengembalian(token, payload)),
      resetDemo: () => run(() => api.resetDemo(token)),
    }),
    [data, loading, error, refresh, run, token],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const context = useContext(DataContext)
  if (!context) throw new Error('useData harus dipakai di dalam DataProvider')
  return context
}
