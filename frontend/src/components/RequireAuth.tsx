import { Navigate, Outlet, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function RequireAuth() {
  const { user } = useAuth()
  const { username } = useParams()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (username && user.username !== username) {
    return <Navigate to={`/${user.username}/dashboard`} replace />
  }

  return <Outlet />
}
