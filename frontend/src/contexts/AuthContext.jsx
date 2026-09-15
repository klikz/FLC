import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { loginRequest, registerUnauthorizedHandler } from '../services/api'

const AuthContext = createContext(null)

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

export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const isLoggingOutRef = useRef(false)
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [user, setUser] = useState(readStoredUser)

  const login = useCallback(async (username, password, redirectTo = '/') => {
    const data = await loginRequest(username, password)
    if (!data?.token) {
      throw new Error('invalid login response')
    }

    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    setToken(data.token)
    setUser(data.user)
    navigate(redirectTo, { replace: true })
  }, [navigate])

  const logout = useCallback(() => {
    isLoggingOutRef.current = true
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setToken(null)
    setUser(null)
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

  const isLoggingOut = useCallback(() => isLoggingOutRef.current, [])

  const clearLoggingOut = useCallback(() => {
    isLoggingOutRef.current = false
  }, [])

  const isAdmin = user?.role === 'admin'
  const isAuthenticated = Boolean(token || localStorage.getItem('token'))

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated,
      isAdmin,
      login,
      logout,
      isLoggingOut,
      clearLoggingOut,
    }),
    [token, user, isAuthenticated, isAdmin, login, logout, isLoggingOut, clearLoggingOut],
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
