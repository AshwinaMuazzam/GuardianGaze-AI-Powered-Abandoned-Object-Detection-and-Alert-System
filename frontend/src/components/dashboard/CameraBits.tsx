import { VideoCameraSlash } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { describeResolution, snapshotUrl, type Camera, type CameraStatus } from '../../lib/api'
import { useTicket } from '../../lib/useTicket'

const statusText: Record<CameraStatus, string> = {
  connected: 'Connected',
  connecting: 'Connecting',
  disconnected: 'Disconnected',
  error: 'Error',
}

export function StatusPill({ status }: { status: CameraStatus }) {
  return (
    <span className="gg-dash__status" data-status={status}>
      <span className="gg-dash__status-dot" aria-hidden />
      {statusText[status]}
    </span>
  )
}

const REFRESH_MS = 350

/**
 * Live-ish thumbnail built from the snapshot endpoint (one request at a time) instead
 * of an MJPEG stream, so a grid of cameras doesn't use up the browser's connection limit.
 */
export function CameraPreview({ camera }: { camera: Camera }) {
  const [bust, setBust] = useState(() => Date.now())
  const [loaded, setLoaded] = useState(false)
  const timer = useRef(0)
  const ticket = useTicket(camera.connected ? `camera:${camera.id}` : null)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const scheduleNext = (delay: number) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      // Don't poll while the tab is hidden.
      if (document.hidden) scheduleNext(1000)
      else setBust(Date.now())
    }, delay)
  }

  if (!camera.connected) {
    return (
      <div className="gg-cam__preview is-off">
        <VideoCameraSlash size={30} aria-hidden />
        <span>{camera.status === 'error' ? 'Unavailable' : 'Disconnected'}</span>
      </div>
    )
  }

  if (!ticket) {
    return (
      <div className="gg-cam__preview">
        <span className="gg-cam__starting">Starting camera…</span>
      </div>
    )
  }

  return (
    <div className="gg-cam__preview">
      <img
        src={snapshotUrl(camera.id, bust, ticket)}
        alt={`${camera.label} live preview`}
        onLoad={() => {
          setLoaded(true)
          scheduleNext(REFRESH_MS)
        }}
        onError={() => scheduleNext(1500)}
        style={{ opacity: loaded ? 1 : 0 }}
      />
      {loaded ? (
        <span className="gg-cam__live">
          <span className="gg-cam__live-dot" aria-hidden />
          Live
        </span>
      ) : (
        <span className="gg-cam__starting">Starting camera…</span>
      )}
    </div>
  )
}

export function CameraSpecs({ camera, full = false }: { camera: Camera; full?: boolean }) {
  return (
    <dl className="gg-cam__specs">
      <div>
        <dt>Camera ID</dt>
        <dd>{camera.id}</dd>
      </div>
      <div>
        <dt>Resolution</dt>
        <dd>{describeResolution(camera)}</dd>
      </div>
      <div>
        <dt>Device index</dt>
        <dd>{camera.index}</dd>
      </div>
      <div>
        <dt>Detection</dt>
        <dd>{camera.detection ? 'YOLO + ByteTrack' : 'Off'}</dd>
      </div>
      {full && (
        <>
          <div>
            <dt>Frame rate</dt>
            <dd>{camera.fps ? `${camera.fps} fps` : 'Not reported'}</dd>
          </div>
          <div>
            <dt>Name source</dt>
            <dd>
              {camera.name_source === 'fallback'
                ? 'Not reported by device'
                : camera.name_source === 'directshow'
                  ? 'DirectShow'
                  : 'Windows'}
            </dd>
          </div>
        </>
      )}
    </dl>
  )
}
