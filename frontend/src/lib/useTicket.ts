import { useEffect, useState } from 'react'
import { api } from './api'

/**
 * A short-lived pass for one camera's video. Fetched when needed and renewed before it
 * expires, so the video never stops. Pass null to do nothing.
 */
export function useTicket(scope: string | null): string | null {
  const [state, setState] = useState<{ scope: string; ticket: string } | null>(null)

  useEffect(() => {
    if (!scope) return
    let alive = true
    let timer = 0

    const fetchTicket = async () => {
      try {
        const { ticket, expires_in } = await api.ticket(scope)
        if (!alive) return
        setState({ scope, ticket })
        // Renew at 80% of its lifetime.
        timer = window.setTimeout(fetchTicket, Math.max(10, expires_in * 0.8) * 1000)
      } catch {
        if (alive) timer = window.setTimeout(fetchTicket, 5000)
      }
    }

    void fetchTicket()
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [scope])

  return scope && state?.scope === scope ? state.ticket : null
}
