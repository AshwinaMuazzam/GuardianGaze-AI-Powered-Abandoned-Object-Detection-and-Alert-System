import { ArrowUpRight } from '@phosphor-icons/react'
import { Link, useParams } from 'react-router-dom'
import { DashHeader } from '../../components/dashboard/DashHeader'
import { dashModules, modulesForRole } from '../../components/dashboard/modules'
import { useAuth } from '../../context/AuthContext'

/** Page shell for a console section that hasn't been built yet. */
export function DashboardPlaceholder({ path }: { path: string }) {
  const module = dashModules.find((m) => m.path === path)
  if (!module) return null
  const { label, icon: ModuleIcon, summary } = module

  return (
    <>
      <DashHeader kicker="Console" title={label} lead={summary} />
      <div className="gg-dash__empty">
        <span className="gg-chip">
          <ModuleIcon />
        </span>
        <span className="gg-dash__soon">In development</span>
        <p>{label} will appear here as we build the remaining GuardianGaze modules.</p>
      </div>
    </>
  )
}

export function DashboardOverviewPage() {
  const { username } = useParams()
  const { user } = useAuth()
  const base = `/${username}/dashboard`

  return (
    <>
      <DashHeader
        kicker="Overview"
        title={`Welcome back, ${user?.username ?? username}`}
        lead="Your GuardianGaze console hub. Live monitoring, alerts, cameras, and reports will appear here as we build the remaining modules."
      />
      <div className="gg-dash__grid gg-dash__grid--3">
        {modulesForRole(user?.role)
          .filter((m) => m.path)
          .map(({ path, label, icon: ModuleIcon, summary }) => (
            <Link
              key={path}
              to={`${base}/${path}`}
              className="gg-card gg-invert gg-pad-4 gg-dash__module"
            >
              <span className="gg-chip">
                <ModuleIcon />
              </span>
              <h2 className="gg-dash__module-title">{label}</h2>
              <p>{summary}</p>
              <span className="gg-dash__module-go">
                Open
                <ArrowUpRight />
              </span>
            </Link>
          ))}
      </div>
    </>
  )
}
