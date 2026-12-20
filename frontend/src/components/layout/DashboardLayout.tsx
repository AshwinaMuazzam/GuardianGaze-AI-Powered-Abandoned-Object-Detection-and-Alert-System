import { ArrowUpRight, SignOut } from '@phosphor-icons/react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { roleLabel } from '../../lib/auth'
import { modulesForRole } from '../dashboard/modules'
import { NotifyBanner } from '../dashboard/NotifyBanner'
import { Logo } from '../site/Logo'
import '../../styles/site.css'
import '../../styles/dashboard.css'
import '../../styles/users.css'

export function DashboardLayout() {
  const { username } = useParams()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const base = `/${username}/dashboard`
  const name = user?.username ?? username ?? ''

  // Same dark olive page background as the marketing site (covers overscroll too).
  useEffect(() => {
    const html = document.documentElement
    html.classList.add('gg-root')
    return () => html.classList.remove('gg-root')
  }, [])

  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <div className="gg-site gg-dash">
      <aside className="gg-dash__side">
        <div className="gg-dash__brand">
          <Logo />
          <button
            type="button"
            onClick={handleLogout}
            className="gg-dash__logout gg-dash__logout--icon"
            aria-label="Log out"
          >
            <SignOut size={18} />
          </button>
        </div>

        <nav className="gg-dash__nav" aria-label="Console">
          {modulesForRole(user?.role).map(({ path, label, icon: ModuleIcon, end }) => (
            <NavLink
              key={path || 'overview'}
              to={path ? `${base}/${path}` : base}
              end={end}
              className={({ isActive }) => `gg-dash__link ${isActive ? 'is-active' : ''}`}
            >
              <ModuleIcon weight="regular" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="gg-dash__user">
          <div className="flex min-w-0 items-center gap-3">
            <span className="gg-dash__avatar" aria-hidden>
              {name.charAt(0)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[15px] leading-tight font-medium text-[var(--t-bright)]">
                @{name}
              </p>
              {user?.email && (
                <p className="truncate text-[13px] leading-snug text-[var(--t-muted-extra)]">
                  {user.email}
                </p>
              )}
              {user && <p className="gg-dash__role">{roleLabel(user.role)}</p>}
            </div>
          </div>
          <div className="flex gap-2">
            <Link to="/" className="gg-dash__logout flex-1">
              Website
              <ArrowUpRight size={14} />
            </Link>
            <button type="button" onClick={handleLogout} className="gg-dash__logout flex-1">
              Log out
              <SignOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      <main className="gg-dash__main gg-light">
        <NotifyBanner />
        <Outlet />
      </main>
    </div>
  )
}
