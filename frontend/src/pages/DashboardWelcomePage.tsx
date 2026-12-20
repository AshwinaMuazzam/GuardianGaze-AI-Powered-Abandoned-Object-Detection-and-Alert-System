import { useEffect } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { LogoMark } from '../components/site/Logo'
import { useAuth } from '../context/AuthContext'
import '../styles/site.css'
import '../styles/dashboard.css'

export function DashboardWelcomePage() {
  const { username } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  // Dark olive page behind the splash so its fade-out never flashes the light body colour.
  useEffect(() => {
    const html = document.documentElement
    html.classList.add('gg-root')
    return () => html.classList.remove('gg-root')
  }, [])

  useEffect(() => {
    if (!user || user.username !== username) return

    const timer = window.setTimeout(() => {
      navigate(`/${username}/dashboard`, { replace: true })
    }, 3000)

    return () => window.clearTimeout(timer)
  }, [user, username, navigate])

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (user.username !== username) {
    return <Navigate to={`/${user.username}/welcome`} replace />
  }

  return (
    <div className="gg-site splash-fade">
      <div className="gg-splash">
        <LogoMark className="gg-splash__mark splash-title" />
        <h1 className="gg-splash__word splash-title">GuardianGaze</h1>
      </div>
    </div>
  )
}
