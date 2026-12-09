import { createContext, useContext, useMemo, useState } from 'react'
import { api, clearSession, getStoredToken, getStoredUser, persistSession } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken())
  const [user, setUser] = useState(() => getStoredUser())

  const login = async (username, password) => {
    const result = await api.login(username, password)
    persistSession(result.token, result.user)
    setToken(result.token)
    setUser(result.user)
    return result.user
  }

  const logout = () => {
    clearSession()
    setToken('')
    setUser(null)
  }

  const value = useMemo(
    () => ({
      token,
      user,
      login,
      logout,
      isAuthenticated: Boolean(token && user),
      role: user?.peran || '',
      can: (roles = []) => roles.includes(user?.peran),
    }),
    [token, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth harus dipakai di dalam AuthProvider')
  return context
}
