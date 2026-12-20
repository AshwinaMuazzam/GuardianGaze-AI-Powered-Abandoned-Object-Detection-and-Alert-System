import { ArrowUpRight, Warning, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { cameraLivePath, openAlertsSocket, type AbandonedAlert } from '../../lib/api'
import { claimAlert, describeAlert, showAlertNotification } from '../../lib/notifications'

const TOAST_MS = 15000
const MAX_RETRY_MS = 15000

/**
 * Listens to the backend's /ws/alerts while a user is logged in, in every app tab
 * (marketing pages and dashboard). Each abandoned-object event raises one OS
 * notification across all tabs and an in-page toast in each tab.
 */
export function AlertNotifier() {
  const { user } = useAuth()
  const username = user?.username ?? null
  const [toasts, setToasts] = useState<AbandonedAlert[]>([])
  const seen = useRef(new Set<string>())

  useEffect(() => {
    if (!username) return

    let socket: WebSocket | null = null
    let retryTimer = 0
    let retryMs = 1000
    let closed = false

    const onAlert = (alert: AbandonedAlert) => {
      if (seen.current.has(alert.id)) return
      seen.current.add(alert.id)
      if (claimAlert(alert.id)) {
        showAlertNotification(alert, cameraLivePath(username, alert.camera_id))
      }
      setToasts((list) => [alert, ...list].slice(0, 3))
      window.setTimeout(
        () => setToasts((list) => list.filter((t) => t.id !== alert.id)),
        TOAST_MS,
      )
    }

    const retry = () => {
      if (closed) return
      // Backend not running or restarted: retry with backoff.
      retryTimer = window.setTimeout(connect, retryMs)
      retryMs = Math.min(retryMs * 2, MAX_RETRY_MS)
    }

    const connect = () => {
      openAlertsSocket()
        .then((ws) => {
          if (closed) {
            ws.close()
            return
          }
          socket = ws
          ws.onopen = () => {
            retryMs = 1000
          }
          ws.onmessage = (message) => {
            try {
              const data = JSON.parse(message.data)
              if (data?.type === 'abandoned_object') onAlert(data as AbandonedAlert)
            } catch {
              // ignore malformed frames
            }
          }
          ws.onclose = retry
        })
        .catch(retry)
    }

    connect()
    return () => {
      closed = true
      window.clearTimeout(retryTimer)
      socket?.close()
    }
  }, [username])

  if (!username || toasts.length === 0) return null

  return (
    <div
      className="fixed right-4 bottom-4 z-[1000] flex w-[min(380px,calc(100vw-32px))] flex-col gap-3"
      role="region"
      aria-label="Abandoned object alerts"
      aria-live="assertive"
    >
      {toasts.map((alert) => {
        const { title, body } = describeAlert(alert)
        return (
          <div
            key={alert.id}
            className="rounded-[22px] border border-white/10 bg-ink p-5 text-fog shadow-[0_18px_40px_-16px_#000a]"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex size-9 flex-none items-center justify-center rounded-full bg-[#c0563f] text-white">
                <Warning size={18} weight="bold" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="m-0 text-[15px] leading-snug font-semibold text-fog">{title}</p>
                <p className="m-0 mt-1 text-[13px] leading-snug text-fog/70">{body}</p>
                <a
                  href={cameraLivePath(username, alert.camera_id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-sage px-4 py-2 text-[13px] font-medium text-ink no-underline"
                >
                  Open live
                  <ArrowUpRight size={14} />
                </a>
              </div>
              <button
                type="button"
                onClick={() => setToasts((list) => list.filter((t) => t.id !== alert.id))}
                className="inline-flex size-8 flex-none items-center justify-center rounded-full text-fog/60 hover:bg-white/10 hover:text-fog"
                aria-label="Dismiss alert"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
