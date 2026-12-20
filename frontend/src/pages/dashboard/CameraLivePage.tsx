import {
  ArrowClockwise,
  ArrowLeft,
  ArrowsIn,
  ArrowsOut,
  VideoCameraSlash,
} from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { StatusPill } from '../../components/dashboard/CameraBits'
import { LogoMark } from '../../components/site/Logo'
import {
  api,
  ApiError,
  cameraLabel,
  describeResolution,
  isCameraId,
  streamUrl,
  type Camera,
} from '../../lib/api'
import { useTicket } from '../../lib/useTicket'
import '../../styles/site.css'
import '../../styles/dashboard.css'

const POLL_MS = 4000

/** Full-bleed live view at /:username/dashboard/cameraNN (opened in its own tab). */
export function CameraLivePage() {
  const { username = '', cameraId } = useParams()
  const validId = isCameraId(cameraId)
  const id = validId ? cameraId : ''
  const [camera, setCamera] = useState<Camera | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [streamKey, setStreamKey] = useState(0)
  const [streamFailed, setStreamFailed] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const ticket = useTicket(id ? `camera:${id}` : null)
  // The stream only checks the ticket when it connects, so a renewed ticket must not
  // restart the video: the ticket is kept for the current camera + reconnect key.
  const [frozen, setFrozen] = useState<{ id: string; key: number; ticket: string } | null>(null)
  const current = frozen && frozen.id === id && frozen.key === streamKey ? frozen : null
  useEffect(() => {
    if (ticket && id && !current) setFrozen({ id, key: streamKey, ticket })
  }, [ticket, id, streamKey, current])
  const feedSrc = current ? `${streamUrl(id, current.ticket)}&k=${streamKey}` : null

  useEffect(() => {
    const html = document.documentElement
    html.classList.add('gg-root')
    return () => html.classList.remove('gg-root')
  }, [])

  useEffect(() => {
    if (!id) return
    document.title = `${cameraLabel(id)} · Live — GuardianGaze`
    let alive = true
    let wasConnected = false

    const load = async () => {
      try {
        const cam = await api.getCamera(id)
        if (!alive) return
        setCamera(cam)
        setError(null)
        // Reconnected elsewhere (e.g. Settings): restart the stream.
        if (cam.connected && !wasConnected) {
          setStreamFailed(false)
          setStreamKey((k) => k + 1)
        }
        wasConnected = cam.connected
      } catch (err) {
        if (!alive) return
        setCamera(null)
        setError(err instanceof ApiError ? err.message : String(err))
        wasConnected = false
      }
    }

    void load()
    const timer = window.setInterval(load, POLL_MS)
    return () => {
      alive = false
      window.clearInterval(timer)
      document.title = 'GuardianGaze'
    }
  }, [id])

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stageRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  if (!validId) return <Navigate to={`/${username}/dashboard`} replace />

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void stageRef.current?.requestFullscreen?.()
  }

  const livePath = `/${username}/dashboard/live-monitoring`
  const showFeed = camera?.connected && !streamFailed
  const problem = error
    ? error
    : camera && !camera.connected
      ? camera.error || `${camera.label} is disconnected. Connect it in Settings to watch it live.`
      : streamFailed
        ? 'The stream stopped. The camera may have been disconnected or taken by another app.'
        : null

  return (
    <div className="gg-site gg-live">
      <header className="gg-live__bar">
        <div className="gg-live__id">
          <LogoMark className="gg-live__mark" />
          <div className="min-w-0">
            <h1 className="gg-live__title">{camera?.label ?? cameraLabel(id)}</h1>
            <p className="gg-live__meta">
              {camera ? `${camera.name} · ${describeResolution(camera)}` : id}
            </p>
          </div>
          {camera && <StatusPill status={camera.status} />}
        </div>
        <div className="gg-live__controls">
          <Link to={livePath} className="gg-dash__btn gg-dash__btn--ghost">
            <ArrowLeft />
            <span className="gg-live__hide-sm">Live Monitoring</span>
          </Link>
          {showFeed && (
            <button
              type="button"
              className="gg-dash__btn gg-dash__btn--primary"
              onClick={toggleFullscreen}
            >
              {fullscreen ? <ArrowsIn /> : <ArrowsOut />}
              <span className="gg-live__hide-sm">{fullscreen ? 'Exit full screen' : 'Full screen'}</span>
            </button>
          )}
        </div>
      </header>

      <div className="gg-live__stage" ref={stageRef}>
        {showFeed && !feedSrc ? (
          <p className="gg-live__starting">Starting camera…</p>
        ) : showFeed ? (
          <img
            key={streamKey}
            className="gg-live__feed"
            src={feedSrc ?? undefined}
            alt={`${camera.label} live annotated feed`}
            onError={() => setStreamFailed(true)}
          />
        ) : problem ? (
          <div className="gg-live__problem" role="alert">
            <span className="gg-chip gg-chip--danger">
              <VideoCameraSlash />
            </span>
            <h2>{error?.startsWith('Unknown camera') ? 'Camera not found' : 'Live feed unavailable'}</h2>
            <p>{problem}</p>
            <div className="gg-cam__actions">
              <Link to={livePath} className="gg-dash__btn gg-dash__btn--primary">
                <ArrowLeft />
                Back to Live Monitoring
              </Link>
              {camera?.connected && (
                <button
                  type="button"
                  className="gg-dash__btn gg-dash__btn--ghost"
                  onClick={() => {
                    setStreamFailed(false)
                    setStreamKey((k) => k + 1)
                  }}
                >
                  <ArrowClockwise />
                  Retry
                </button>
              )}
            </div>
          </div>
        ) : (
          <p className="gg-live__loading">Connecting to {cameraLabel(id)}…</p>
        )}
      </div>
    </div>
  )
}
