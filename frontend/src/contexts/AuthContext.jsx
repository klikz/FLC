import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchProfile, loginRequest, registerUnauthorizedHandler } from '../services/api'

const AuthContext = createContext(null)

const emptyFinance = {
  view_tracking_amounts: false,
  view_warehouse_costs: false,
}

function readStoredUser() {
  const savedUser = localStorage.getItem('user')
  if (!savedUser) {
    return null
  }

  try {
    return JSON.parse(savedUser)
  } catch {
    return null
  }
}

function financeFromProfile(profile, role) {
  if (role === 'admin') {
    return {
      view_tracking_amounts: true,
      view_warehouse_costs: true,
    }
  }
  return {
    view_tracking_amounts: Boolean(profile?.finance?.view_tracking_amounts),
    view_warehouse_costs: Boolean(profile?.finance?.view_warehouse_costs),
  }
}

export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const isLoggingOutRef = useRef(false)
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [user, setUser] = useState(readStoredUser)
  const [finance, setFinance] = useState(emptyFinance)
  const [canRenameZayavka, setCanRenameZayavka] = useState(false)

  const applyProfile = useCallback(async () => {
    const profile = await fetchProfile()
    const nextFinance = financeFromProfile(profile, profile.role || user?.role)
    setFinance(nextFinance)
    setCanRenameZayavka(Boolean(profile?.permissions?.zayavka_rename_after_loading))
    setUser((current) => {
      if (!current) return current
      const next = {
        ...current,
        username: profile.username || current.username,
        role: profile.role || current.role,
        finance: nextFinance,
      }
      localStorage.setItem('user', JSON.stringify(next))
      return next
    })
    return nextFinance
  }, [user?.role])

  const login = useCallback(async (username, password, redirectTo = '/') => {
    const data = await loginRequest(username, password)
    if (!data?.token) {
      throw new Error('invalid login response')
    }

    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    setToken(data.token)
    setUser(data.user)
    try {
      const profile = await fetchProfile()
      const nextFinance = financeFromProfile(profile, data.user?.role)
      setFinance(nextFinance)
      const nextUser = { ...data.user, finance: nextFinance }
      localStorage.setItem('user', JSON.stringify(nextUser))
      setUser(nextUser)
    } catch {
      setFinance(data.user?.role === 'admin' ? financeFromProfile(null, 'admin') : emptyFinance)
      setCanRenameZayavka(false)
    }
    navigate(redirectTo, { replace: true })
  }, [navigate])

  const logout = useCallback(() => {
    isLoggingOutRef.current = true
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setToken(null)
    setUser(null)
    setFinance(emptyFinance)
    setCanRenameZayavka(false)
    navigate('/login', { replace: true, state: { fromLogout: true } })
  }, [navigate])

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      if (!localStorage.getItem('token')) {
        return
      }
      logout()
    })
    return () => registerUnauthorizedHandler(null)
  }, [logout])

  useEffect(() => {
    if (!token) {
      setFinance(emptyFinance)
      setCanRenameZayavka(false)
      return
    }
    let active = true
    applyProfile().catch(() => {
      if (active && user?.role === 'admin') {
        setFinance(financeFromProfile(null, 'admin'))
      }
    })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const isLoggingOut = useCallback(() => isLoggingOutRef.current, [])

  const clearLoggingOut = useCallback(() => {
    isLoggingOutRef.current = false
  }, [])

  const isAdmin = user?.role === 'admin'
  const isAuthenticated = Boolean(token || localStorage.getItem('token'))
  const canViewTrackingAmounts = isAdmin || finance.view_tracking_amounts
  const canViewWarehouseCosts = isAdmin || finance.view_warehouse_costs
  const canEditZayavkaNamesAfterLoading = isAdmin || canRenameZayavka

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated,
      isAdmin,
      finance,
      canViewTrackingAmounts,
      canViewWarehouseCosts,
      canEditZayavkaNamesAfterLoading,
      login,
      logout,
      isLoggingOut,
      clearLoggingOut,
      refreshProfile: applyProfile,
    }),
    [
      token,
      user,
      isAuthenticated,
      isAdmin,
      finance,
      canViewTrackingAmounts,
      canViewWarehouseCosts,
      canRenameZayavka,
      login,
      logout,
      isLoggingOut,
      clearLoggingOut,
      applyProfile,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
