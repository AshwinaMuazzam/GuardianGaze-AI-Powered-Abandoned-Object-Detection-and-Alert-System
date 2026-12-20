import { CircleNotch, PlugsConnected, WarningCircle } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { API_BASE } from '../../lib/api'

type Props = {
  loading: boolean
  error: string | null
  empty: boolean
  children: ReactNode
}

/** Loading / backend-offline / no-cameras states shared by the camera pages. */
export function CamerasState({ loading, error, empty, children }: Props) {
  if (loading) {
    return (
      <div className="gg-dash__empty">
        <span className="gg-chip">
          <CircleNotch className="gg-spin" />
        </span>
        <p>Looking for cameras…</p>
      </div>
    )
  }

  if (error && empty) {
    return (
      <div className="gg-dash__empty" role="alert">
        <span className="gg-chip gg-chip--danger">
          <WarningCircle />
        </span>
        <p>{error}</p>
        <p className="gg-dash__hint">
          Start it from <code>backend/</code> with{' '}
          <code>uvicorn app.main:app --reload --port 8000</code> — the console expects it at{' '}
          <code>{API_BASE}</code>.
        </p>
      </div>
    )
  }

  if (empty) {
    return (
      <div className="gg-dash__empty">
        <span className="gg-chip">
          <PlugsConnected />
        </span>
        <p>
          No cameras detected. Plug in a webcam, close any app that is using it, then use
          “Refresh detection” on the Cameras page.
        </p>
      </div>
    )
  }

  return (
    <>
      {error && (
        <p className="gg-dash__note" data-tone="error" role="alert">
          {error}
        </p>
      )}
      {children}
    </>
  )
}
