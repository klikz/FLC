import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import Logo from '../components/Logo'
import { useAuth } from '../contexts/AuthContext'

function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, clearLoggingOut, isAuthenticated } = useAuth()
  const location = useLocation()

  useEffect(() => {
    clearLoggingOut()
  }, [clearLoggingOut])

  const redirectTo = location.state?.fromLogout
    ? '/'
    : location.state?.from?.pathname || '/'

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)

    try {
      await login(username, password, redirectTo)
    } catch {
      // toast interceptor shows backend error
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-layout">
      <div className="auth-card">
        <div className="auth-brand">
          <Logo variant="hero" />
          <p>Yuklar, marshrutlar va yetkazib berishni yagona tizimda boshqaring.</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <Logo variant="compact" />
          <h2>Tizimga kirish</h2>

          <label htmlFor="username">Foydalanuvchi nomi</label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Foydalanuvchi nomini kiriting"
            required
          />

          <label htmlFor="password">Parol</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Parolni kiriting"
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? 'Tekshirilmoqda...' : 'Kirish'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default LoginPage
