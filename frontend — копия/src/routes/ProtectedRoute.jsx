import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

function ProtectedRoute() {
  const { isAuthenticated, isLoggingOut } = useAuth()
  const location = useLocation()
  const hasToken = isAuthenticated || Boolean(localStorage.getItem('token'))

  if (!hasToken) {
    if (isLoggingOut()) {
      return null
    }

    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}

export default ProtectedRoute
