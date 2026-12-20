import { Bell } from '@phosphor-icons/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { DashHeader } from '../../components/dashboard/DashHeader'
import {
  api,
  ApiError,
  type AlertRecord,
  openAlertsSocket,
  type AlertStatus,
} from '../../lib/api'
import '../../styles/alerts.css'

const PAGE_SIZE = 20

const statusLabels: Record<AlertStatus, string> = {
  open: 'Open',
  under_investigation: 'Under investigation',
  resolved: 'Resolved',
  false_alarm: 'False alarm',
}

// Reuses the camera status pill colours: red / amber / green / grey.
const pillTone: Record<AlertStatus, string> = {
  open: 'error',
  under_investigation: 'connecting',
  resolved: 'connected',
  false_alarm: 'disconnected',
}

const filters: Array<{ key: AlertStatus | 'all'; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'under_investigation', label: 'Under investigation' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'false_alarm', label: 'False alarm' },
]

function objectName(label: string) {
  const text = label === 'handbag' ? 'Handbag' : label.charAt(0).toUpperCase() + label.slice(1)
  return text
}

function formatDuration(seconds: number | null) {
  if (seconds == null) return null
  const s = Math.round(seconds)
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`
}

function AlertSnapshot({ alert }: { alert: AlertRecord }) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!alert.has_snapshot) return
    let objectUrl: string | null = null
    let cancelled = false
    api
      .alertSnapshot(alert.id)
      .then((blob) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      })
      .catch(() => {})
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [alert.id, alert.has_snapshot])

  return (
    <div className="gg-alerts__thumb">
      {url ? <img src={url} alt={`Snapshot of ${alert.object_label} alert`} /> : (
        <span>{alert.has_snapshot ? 'Loading snapshot…' : 'No snapshot'}</span>
      )}
    </div>
  )
}

function AlertCard({ alert, onChanged }: { alert: AlertRecord; onChanged: (a: AlertRecord) => void }) {
  const [pending, setPending] = useState<AlertStatus | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState<AlertRecord | null>(null)
  const [showHistory, setShowHistory] = useState(false)

  const targets: AlertStatus[] =
    alert.status === 'resolved' || alert.status === 'false_alarm'
      ? ['open']
      : (['under_investigation', 'resolved', 'false_alarm'] as AlertStatus[]).filter(
          (s) => s !== alert.status,
        )

  async function confirm() {
    if (!pending) return
    setBusy(true)
    setError('')
    try {
      const updated = await api.setAlertStatus(alert.id, pending, note.trim() || undefined)
      onChanged(updated)
      setHistory(updated)
      setPending(null)
      setNote('')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  async function toggleHistory() {
    const next = !showHistory
    setShowHistory(next)
    if (next) {
      try {
        setHistory(await api.getAlert(alert.id))
      } catch {
        // history is optional
      }
    }
  }

  const duration = formatDuration(alert.unattended_seconds)
  const actions = history?.actions ?? []

  return (
    <article className="gg-card gg-invert gg-pad-4 gg-alerts__card">
      <AlertSnapshot alert={alert} />

      <div className="min-w-0">
        <div className="gg-alerts__head">
          <p className="gg-alerts__title">
            {objectName(alert.object_label)} left unattended
            {alert.is_test && <span className="gg-alerts__test">TEST</span>}
          </p>
          <span className="gg-dash__status" data-status={pillTone[alert.status]}>
            <span className="gg-dash__status-dot" aria-hidden />
            {statusLabels[alert.status]}
          </span>
        </div>

        <p className="gg-alerts__meta">
          {alert.camera_name}
          {alert.location_name ? ` · ${alert.location_name}` : ''}
          <br />
          {new Date(alert.created_at).toLocaleString()}
          {duration ? ` · unattended ${duration}` : ''}
          {alert.handled_by_name ? ` · last handled by ${alert.handled_by_name}` : ''}
        </p>

        {!pending && (
          <div className="gg-alerts__actions">
            {targets.map((status) => (
              <button
                key={status}
                type="button"
                className="gg-dash__btn gg-dash__btn--ghost"
                onClick={() => setPending(status)}
              >
                {status === 'open' ? 'Reopen' : `Mark ${statusLabels[status].toLowerCase()}`}
              </button>
            ))}
            <button type="button" className="gg-dash__btn gg-dash__btn--ghost" onClick={() => void toggleHistory()}>
              {showHistory ? 'Hide history' : 'History'}
            </button>
          </div>
        )}

        {pending && (
          <div className="gg-alerts__note">
            <input
              className="gg-dash__input"
              placeholder={`Note (optional) — ${statusLabels[pending].toLowerCase()}`}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <button type="button" className="gg-dash__btn gg-dash__btn--primary" disabled={busy} onClick={() => void confirm()}>
              {busy ? 'Saving…' : 'Confirm'}
            </button>
            <button type="button" className="gg-dash__btn gg-dash__btn--ghost" disabled={busy} onClick={() => setPending(null)}>
              Cancel
            </button>
          </div>
        )}

        {error && (
          <p className="gg-dash__note" data-tone="error" role="alert">
            {error}
          </p>
        )}

        {showHistory && (
          <div className="gg-alerts__history">
            {actions.length === 0 ? (
              <p>No actions yet.</p>
            ) : (
              actions.map((a) => (
                <p key={a.id}>
                  {new Date(a.created_at).toLocaleString()} — {a.user_name ?? 'Unknown'} set{' '}
                  {statusLabels[a.to_status].toLowerCase()}
                  {a.note ? ` — “${a.note}”` : ''}
                </p>
              ))
            )}
          </div>
        )}
      </div>
    </article>
  )
}

export function AlertsPage() {
  const [filter, setFilter] = useState<AlertStatus | 'all'>('all')
  const [includeTest, setIncludeTest] = useState(true)
  const [alerts, setAlerts] = useState<AlertRecord[]>([])
  const [total, setTotal] = useState(0)
  const [counts, setCounts] = useState<Record<AlertStatus, number> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const status = filter === 'all' ? undefined : filter

  // Always holds the latest query so the live-update socket can reload it.
  const reloadRef = useRef<() => void>(() => {})

  const load = useCallback(
    async (append = false, offset = 0) => {
      try {
        const data = await api.listAlerts({ status, includeTest, limit: PAGE_SIZE, offset })
        setAlerts((prev) => (append ? [...prev, ...data.alerts] : data.alerts))
        setTotal(data.total)
        setCounts(data.counts)
        setError('')
      } catch (err) {
        setError(err instanceof ApiError ? err.message : String(err))
      } finally {
        setLoading(false)
      }
    },
    [status, includeTest],
  )

  useEffect(() => {
    reloadRef.current = () => void load()
    void load()
  }, [load])

  // New alerts appear without refreshing the page.
  useEffect(() => {
    let socket: WebSocket | null = null
    let retry = 0
    let closed = false
    const again = () => {
      if (!closed) retry = window.setTimeout(connect, 3000)
    }
    const connect = () => {
      openAlertsSocket()
        .then((ws) => {
          if (closed) {
            ws.close()
            return
          }
          socket = ws
          ws.onmessage = (m) => {
            try {
              if (JSON.parse(m.data)?.type === 'abandoned_object') reloadRef.current()
            } catch {
              // ignore
            }
          }
          ws.onclose = again
        })
        .catch(again)
    }
    connect()
    return () => {
      closed = true
      window.clearTimeout(retry)
      socket?.close()
    }
  }, [])

  function handleChanged(updated: AlertRecord) {
    // Keep the card in place; refresh the counts and, if the filter no longer matches, the list.
    setAlerts((list) => list.map((a) => (a.id === updated.id ? { ...a, ...updated } : a)))
    reloadRef.current()
  }

  const countFor = (key: AlertStatus | 'all') =>
    counts ? (key === 'all' ? Object.values(counts).reduce((a, b) => a + b, 0) : counts[key]) : null

  return (
    <>
      <DashHeader
        kicker="Console"
        title="Alerts"
        lead="Review abandoned-object alerts and record what was done. Every change is saved with your name and the time."
      />

      <div className="gg-alerts__filters" role="group" aria-label="Filter alerts">
        {filters.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            className="gg-alerts__chip"
            aria-pressed={filter === key}
            onClick={() => {
              setLoading(true)
              setFilter(key)
            }}
          >
            {label}
            {countFor(key) != null && <span>{countFor(key)}</span>}
          </button>
        ))}
        <label className="gg-alerts__toggle">
          <input
            type="checkbox"
            checked={includeTest}
            onChange={(e) => {
              setLoading(true)
              setIncludeTest(e.target.checked)
            }}
          />
          Show test alerts
        </label>
      </div>

      {error && (
        <p className="gg-dash__note" data-tone="error" role="alert">
          {error}
        </p>
      )}

      {loading && alerts.length === 0 && <p className="gg-dash__panel-lead">Loading alerts…</p>}

      {!loading && !error && alerts.length === 0 && (
        <div className="gg-dash__empty">
          <span className="gg-chip">
            <Bell />
          </span>
          <p>No alerts here yet. New alerts appear automatically when a bag is left unattended.</p>
        </div>
      )}

      <div className="gg-dash__list">
        {alerts.map((alert) => (
          <AlertCard key={alert.id} alert={alert} onChanged={handleChanged} />
        ))}
      </div>

      {alerts.length < total && (
        <div className="gg-alerts__more">
          <button
            type="button"
            className="gg-dash__btn gg-dash__btn--ghost"
            onClick={() => void load(true, alerts.length)}
          >
            Load more
          </button>
        </div>
      )}
    </>
  )
}
