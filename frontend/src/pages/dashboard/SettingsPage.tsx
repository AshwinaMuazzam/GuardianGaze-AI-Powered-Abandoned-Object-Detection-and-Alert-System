import { BellRinging, CaretDown, Plugs, PlugsConnected, UserGear } from '@phosphor-icons/react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CameraSpecs, StatusPill } from '../../components/dashboard/CameraBits'
import { DashHeader } from '../../components/dashboard/DashHeader'
import { api, ApiError } from '../../lib/api'
import {
  notificationPermission,
  requestNotificationPermission,
} from '../../lib/notifications'
import { useCameras } from '../../lib/useCameras'
import { CamerasState } from './CamerasState'

type Note = { tone: 'success' | 'error'; text: string }

const permissionText: Record<string, string> = {
  granted: 'On — this browser will show desktop alerts.',
  denied: 'Blocked — allow notifications for this site in your browser settings.',
  default: 'Not enabled yet.',
  unsupported: 'This browser does not support desktop notifications.',
}

export function SettingsPage() {
  const [params, setParams] = useSearchParams()
  const { cameras, upsert, loading, error, reload } = useCameras()
  const [busy, setBusy] = useState<'connect' | 'disconnect' | null>(null)
  const [note, setNote] = useState<Note | null>(null)
  const [permission, setPermission] = useState(notificationPermission)
  const [alertNote, setAlertNote] = useState<Note | null>(null)

  const selectedId = params.get('camera') ?? cameras[0]?.id ?? ''
  const selected = cameras.find((c) => c.id === selectedId) ?? cameras[0]

  async function run(action: 'connect' | 'disconnect') {
    if (!selected) return
    setBusy(action)
    setNote(null)
    try {
      const camera =
        action === 'connect'
          ? await api.connectCamera(selected.id)
          : await api.disconnectCamera(selected.id)
      upsert(camera)
      setNote({
        tone: 'success',
        text:
          action === 'connect'
            ? `${camera.label} connected — capture and detection are running.`
            : `${camera.label} disconnected — the device has been released.`,
      })
    } catch (err) {
      setNote({ tone: 'error', text: err instanceof ApiError ? err.message : String(err) })
      void reload()
    } finally {
      setBusy(null)
    }
  }

  async function testAlert() {
    setAlertNote(null)
    try {
      await api.sendTestAlert(selected?.id ?? 'camera01')
      setAlertNote({ tone: 'success', text: 'Test alert sent — watch for the notification.' })
    } catch (err) {
      setAlertNote({ tone: 'error', text: err instanceof ApiError ? err.message : String(err) })
    }
  }

  return (
    <>
      <DashHeader
        kicker="Console"
        title="Settings"
        lead="Connect or disconnect cameras and manage desktop alerts."
      />

      <div className="gg-dash__stack">
        <section className="gg-dash__panel" aria-labelledby="camera-settings">
          <div className="gg-dash__panel-head">
            <span className="gg-chip">
              <PlugsConnected />
            </span>
            <div>
              <h2 id="camera-settings" className="gg-dash__panel-title">
                Camera connection
              </h2>
              <p className="gg-dash__panel-lead">
                Disconnecting releases the webcam so other apps can use it; connecting starts
                capture, detection and alerts again.
              </p>
            </div>
          </div>

          <CamerasState loading={loading} error={error} empty={cameras.length === 0}>
            {selected && (
              <>
                <div className="gg-dash__field">
                  <label htmlFor="camera-select">Camera</label>
                  <div className="gg-dash__select-wrap">
                    <select
                      id="camera-select"
                      className="gg-dash__select"
                      value={selected.id}
                      onChange={(e) => {
                        setNote(null)
                        setParams({ camera: e.target.value }, { replace: true })
                      }}
                    >
                      {cameras.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label} — {c.name}
                        </option>
                      ))}
                    </select>
                    <CaretDown aria-hidden />
                  </div>
                </div>

                <div className="gg-dash__selected">
                  <div className="gg-cam__head">
                    <div className="min-w-0">
                      <p className="gg-cam__title">{selected.label}</p>
                      <p className="gg-cam__name">{selected.name}</p>
                    </div>
                    <StatusPill status={busy === 'connect' ? 'connecting' : selected.status} />
                  </div>
                  <CameraSpecs camera={selected} />
                  {selected.error && !note && <p className="gg-cam__error">{selected.error}</p>}
                </div>

                <div className="gg-cam__actions">
                  <button
                    type="button"
                    className="gg-dash__btn gg-dash__btn--primary"
                    onClick={() => run('connect')}
                    disabled={busy !== null || selected.connected}
                  >
                    <PlugsConnected />
                    {busy === 'connect' ? 'Connecting…' : 'Connect'}
                  </button>
                  <button
                    type="button"
                    className="gg-dash__btn gg-dash__btn--ghost"
                    onClick={() => run('disconnect')}
                    disabled={busy !== null || !selected.connected}
                  >
                    <Plugs />
                    {busy === 'disconnect' ? 'Disconnecting…' : 'Disconnect'}
                  </button>
                </div>

                {note && (
                  <p className="gg-dash__note" data-tone={note.tone} role="status">
                    {note.text}
                  </p>
                )}
              </>
            )}
          </CamerasState>
        </section>

        <section className="gg-dash__panel" aria-labelledby="alert-settings">
          <div className="gg-dash__panel-head">
            <span className="gg-chip">
              <BellRinging />
            </span>
            <div>
              <h2 id="alert-settings" className="gg-dash__panel-title">
                Desktop alerts
              </h2>
              <p className="gg-dash__panel-lead">
                While any GuardianGaze tab is open, an abandoned bag on any connected camera
                raises one notification — clicking it opens that camera live.
              </p>
            </div>
          </div>
          <p className="gg-dash__kv">
            <span>Status</span>
            {permissionText[permission]}
          </p>
          <div className="gg-cam__actions">
            {permission === 'default' && (
              <button
                type="button"
                className="gg-dash__btn gg-dash__btn--primary"
                onClick={async () => setPermission(await requestNotificationPermission())}
              >
                Enable alerts
              </button>
            )}
            <button type="button" className="gg-dash__btn gg-dash__btn--ghost" onClick={testAlert}>
              Send test alert
            </button>
          </div>
          {alertNote && (
            <p className="gg-dash__note" data-tone={alertNote.tone} role="status">
              {alertNote.text}
            </p>
          )}
        </section>

        <section className="gg-dash__empty">
          <span className="gg-chip">
            <UserGear />
          </span>
          <span className="gg-dash__soon">Later</span>
          <p>Account and system preferences will be configured here.</p>
        </section>
      </div>
    </>
  )
}
