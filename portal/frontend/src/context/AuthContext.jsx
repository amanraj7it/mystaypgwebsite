import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { apiRequest, clearStoredTokens, getStoredTokens, setStoredTokens } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchMe = useCallback(async () => {
    const { access } = getStoredTokens()
    if (!access) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const res = await apiRequest('/auth/me')
      setUser(res.data)
    } catch {
      clearStoredTokens()
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchMe()
  }, [fetchMe])

  const login = async (email, password) => {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    setStoredTokens(res.data.access_token, res.data.refresh_token)
    setUser(res.data.user)
    return res.data.user
  }

  const logout = () => {
    clearStoredTokens()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser: fetchMe, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
