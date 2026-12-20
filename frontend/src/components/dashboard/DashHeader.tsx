import type { ReactNode } from 'react'

type DashHeaderProps = {
  kicker: string
  title: string
  lead: string
  actions?: ReactNode
}

export function DashHeader({ kicker, title, lead, actions }: DashHeaderProps) {
  return (
    <div className="gg-dash__top">
      <div>
        <p className="gg-dash__crumb">
          <span className="gg-hero__badge-dot" aria-hidden />
          {kicker}
        </p>
        <h1 className="gg-dash__title">{title}</h1>
        <p className="gg-dash__lead">{lead}</p>
      </div>
      {actions && <div className="gg-dash__actions">{actions}</div>}
    </div>
  )
}
