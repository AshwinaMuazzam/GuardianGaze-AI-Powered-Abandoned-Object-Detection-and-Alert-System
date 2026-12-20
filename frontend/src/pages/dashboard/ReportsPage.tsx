import { ChartBar } from '@phosphor-icons/react'
import { useEffect, useState, type ReactNode } from 'react'
import { DashHeader } from '../../components/dashboard/DashHeader'
import { api, ApiError, type AlertStatus, type ReportSummary } from '../../lib/api'
import '../../styles/alerts.css'
import '../../styles/reports.css'

const periods = [
  { days: 7, label: 'Last 7 days' },
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
  { days: 0, label: 'All time' },
]

const statusOrder: AlertStatus[] = ['open', 'under_investigation', 'resolved', 'false_alarm']
const statusLabels: Record<AlertStatus, string> = {
  open: 'Open',
  under_investigation: 'Under investigation',
  resolved: 'Resolved',
  false_alarm: 'False alarm',
}

function formatDuration(seconds: number | null): string {
  if (seconds == null) return '—'
  const s = Math.round(seconds)
  if (s < 60) return `${s} s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} min ${s % 60} s`
  return `${Math.floor(m / 60)} h ${m % 60} min`
}

function objectName(label: string): string {
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="gg-card gg-invert gg-pad-4 gg-rep__stat">
      <span className="gg-rep__stat-label">{label}</span>
      <span className="gg-rep__stat-value">{value}</span>
      {hint && <span className="gg-rep__stat-hint">{hint}</span>}
    </div>
  )
}

function Panel({ title, lead, wide, children }: { title: string; lead?: string; wide?: boolean; children: ReactNode }) {
  return (
    <section className={`gg-dash__panel ${wide ? 'gg-rep__wide' : ''}`}>
      <h2 className="gg-dash__panel-title">{title}</h2>
      {lead && <p className="gg-dash__panel-lead">{lead}</p>}
      {children}
    </section>
  )
}

function BarList({ rows }: { rows: Array<{ key: string; label: string; value: number; note?: string }> }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <div className="gg-rep__bars">
      {rows.map((r) => (
        <div key={r.key}>
          <div className="gg-rep__bar-head">
            <span>{r.label}</span>
            <span>
              {r.value}
              {r.note ? ` · ${r.note}` : ''}
            </span>
          </div>
          <div className="gg-rep__track" aria-hidden>
            <span className="gg-rep__fill" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ReportsPage() {
  const [days, setDays] = useState(30)
  const [includeTest, setIncludeTest] = useState(false)
  const [data, setData] = useState<ReportSummary | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    api
      .reportSummary(days, includeTest)
      .then((summary) => {
        if (cancelled) return
        setData(summary)
        setError('')
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : String(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [days, includeTest])

  const maxDay = data ? Math.max(1, ...data.by_day.map((d) => d.count)) : 1
  const noData = data !== null && data.total === 0

  return (
    <>
      <DashHeader
        kicker="Console"
        title="Reports"
        lead="How many alerts happened, where, how fast officers responded, and how many turned out to be false alarms."
      />

      <div className="gg-alerts__filters" role="group" aria-label="Report period">
        {periods.map((p) => (
          <button
            key={p.days}
            type="button"
            className="gg-alerts__chip"
            aria-pressed={days === p.days}
            onClick={() => {
              setLoading(true)
              setDays(p.days)
            }}
          >
            {p.label}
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
          Include test alerts
        </label>
      </div>

      {error && (
        <p className="gg-dash__note" data-tone="error" role="alert">
          {error}
        </p>
      )}
      {loading && !data && <p className="gg-dash__panel-lead">Loading report…</p>}

      {noData && (
        <div className="gg-dash__empty">
          <span className="gg-chip">
            <ChartBar />
          </span>
          <p>
            No alerts in this period yet.
            {data.test_alerts_excluded > 0 &&
              ` ${data.test_alerts_excluded} test alert${data.test_alerts_excluded === 1 ? ' is' : 's are'} hidden — tick “Include test alerts” to count them.`}
          </p>
        </div>
      )}

      {data && data.total > 0 && (
        <>
          <div className="gg-rep__cards">
            <Stat label="Total alerts" value={String(data.total)} hint={`${data.status_counts.open} still open`} />
            <Stat
              label="False-alarm rate"
              value={data.false_alarm_rate == null ? '—' : `${Math.round(data.false_alarm_rate * 100)}%`}
              hint="Of alerts that were closed"
            />
            <Stat
              label="Avg. first response"
              value={formatDuration(data.avg_response_seconds)}
              hint={
                data.median_response_seconds != null
                  ? `Median ${formatDuration(data.median_response_seconds)}`
                  : 'No alert has been responded to yet'
              }
            />
            <Stat
              label="Avg. time to close"
              value={formatDuration(data.avg_time_to_close_seconds)}
              hint="Until resolved or false alarm"
            />
          </div>

          <div className="gg-rep__grid">
            <Panel title="Alerts per day" wide>
              <div className="gg-rep__days" role="img" aria-label="Bar chart of alerts per day">
                {data.by_day.map((d) => (
                  <div key={d.date} className="gg-rep__day" data-zero={d.count === 0} title={`${shortDate(d.date)}: ${d.count}`}>
                    <span style={{ height: `${(d.count / maxDay) * 100}%` }} />
                  </div>
                ))}
              </div>
              <div className="gg-rep__axis">
                <span>{shortDate(data.by_day[0].date)}</span>
                <span>Busiest day: {maxDay} alert{maxDay === 1 ? '' : 's'}</span>
                <span>{shortDate(data.by_day[data.by_day.length - 1].date)}</span>
              </div>
            </Panel>

            <Panel title="Alerts by status">
              <div className="gg-rep__stack" role="img" aria-label="Share of alerts by status">
                {statusOrder.map((s) =>
                  data.status_counts[s] > 0 ? (
                    <span
                      key={s}
                      className="gg-rep__seg"
                      data-tone={s}
                      style={{ width: `${(data.status_counts[s] / data.total) * 100}%` }}
                    />
                  ) : null,
                )}
              </div>
              <div className="gg-rep__legend">
                {statusOrder.map((s) => (
                  <span key={s}>
                    <span className="gg-rep__dot" data-tone={s} />
                    {statusLabels[s]}: {data.status_counts[s]}
                  </span>
                ))}
              </div>
            </Panel>

            <Panel title="Alerts by object type">
              <BarList
                rows={data.by_object.map((o) => ({ key: o.label, label: objectName(o.label), value: o.count }))}
              />
            </Panel>

            <Panel title="Alerts per camera and location" wide>
              <BarList
                rows={data.by_camera.map((c) => ({
                  key: `${c.camera_name}|${c.location_name ?? ''}`,
                  label: c.location_name ? `${c.camera_name} — ${c.location_name}` : c.camera_name,
                  value: c.count,
                  note: c.false_alarms > 0 ? `${c.false_alarms} false alarm${c.false_alarms === 1 ? '' : 's'}` : undefined,
                }))}
              />
            </Panel>
          </div>
        </>
      )}
    </>
  )
}
