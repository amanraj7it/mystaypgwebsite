import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { apiRequest } from '../api/client'
import { useAuth } from './AuthContext'

const PropertyScopeContext = createContext(null)
const STORAGE_KEY = 'stayease_selected_property'

export function PropertyScopeProvider({ children }) {
  const { user } = useAuth()
  const [properties, setProperties] = useState([])
  const [selectedPropertyId, setSelectedPropertyId] = useState(
    () => localStorage.getItem(STORAGE_KEY) || '',
  )
  const [loading, setLoading] = useState(false)

  const reloadProperties = useCallback(async () => {
    if (!user || user.role === 'student') {
      setProperties([])
      return
    }
    setLoading(true)
    try {
      const res = await apiRequest('/properties')
      const list = res.data || []
      setProperties(list)
      setSelectedPropertyId((prev) => {
        if (prev && !list.some((p) => p.id === prev)) {
          localStorage.removeItem(STORAGE_KEY)
          return ''
        }
        return prev
      })
    } catch {
      setProperties([])
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    reloadProperties()
  }, [reloadProperties])

  const selectProperty = (id) => {
    setSelectedPropertyId(id)
    if (id) {
      localStorage.setItem(STORAGE_KEY, id)
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  const selectedProperty = properties.find((p) => p.id === selectedPropertyId) || null

  return (
    <PropertyScopeContext.Provider
      value={{
        properties,
        selectedPropertyId,
        selectedProperty,
        selectProperty,
        reloadProperties,
        loading,
      }}
    >
      {children}
    </PropertyScopeContext.Provider>
  )
}

export function usePropertyScope() {
  const ctx = useContext(PropertyScopeContext)
  if (!ctx) throw new Error('usePropertyScope must be used inside PropertyScopeProvider')
  return ctx
}
