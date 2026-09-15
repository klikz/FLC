import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

function AdminRoute() {
  const { isAdmin } = useAuth()
  const location = useLocation()

  if (!isAdmin) {
    return <Navigate to="/404" replace state={{ from: location }} />
  }

  return <Outlet />
}

export default AdminRoute
