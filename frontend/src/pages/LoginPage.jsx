import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import Logo from '../components/Logo'
import { useAuth } from '../contexts/AuthContext'
import { Button, Field } from '../ui'

function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, clearLoggingOut, isAuthenticated } = useAuth()
  const location = useLocation()

  useEffect(() => {
    clearLoggingOut()
  }, [clearLoggingOut])

  const redirectTo = location.state?.fromLogout ? '/' : location.state?.from?.pathname || '/'

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    try {
      await login(username, password, redirectTo)
    } catch {
      // toast interceptor xatoni ko'rsatadi
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="ui-auth">
      <div className="ui-auth__card">
        <div className="ui-auth__brand">
          <Logo className="ui-auth__logo" />
          <p>Yuklar, marshrutlar va yetkazib berishni yagona tizimda boshqaring.</p>
        </div>

        <form onSubmit={handleSubmit} className="ui-auth__form">
          <div className="ui-stack">
            <h1 className="ui-page__title">Tizimga kirish</h1>
            <p className="ui-muted">Login va parolingizni kiriting</p>
          </div>
          <Field label="Foydalanuvchi nomi">
            <input
              id="username"
              type="text"
              className="ui-input ui-input--lg"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="login"
              autoComplete="username"
              autoFocus
              required
            />
          </Field>
          <Field label="Parol">
            <input
              id="password"
              type="password"
              className="ui-input ui-input--lg"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </Field>
          <Button type="submit" variant="primary" size="lg" block disabled={loading}>
            {loading ? 'Tekshirilmoqda...' : 'Kirish'}
          </Button>
        </form>
      </div>
    </div>
  )
}

export default LoginPage
