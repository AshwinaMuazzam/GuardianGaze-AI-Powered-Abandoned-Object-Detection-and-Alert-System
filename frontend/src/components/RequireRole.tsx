import { Navigate, Outlet, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import type { Role } from '../lib/auth'

/** Blocks a group of routes unless the logged-in user has one of the allowed roles. */
export function RequireRole({ roles }: { roles: Role[] }) {
  const { user } = useAuth()
  const { username } = useParams()

  if (!user || !roles.includes(user.role)) {
    return <Navigate to={`/${username ?? user?.username ?? ''}/dashboard`} replace />
  }
  return <Outlet />
}
