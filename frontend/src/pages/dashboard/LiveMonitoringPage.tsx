import { ArrowUpRight, Gear } from '@phosphor-icons/react'
import { Link, useParams } from 'react-router-dom'
import { CameraPreview, CameraSpecs, StatusPill } from '../../components/dashboard/CameraBits'
import { DashHeader } from '../../components/dashboard/DashHeader'
import { cameraLivePath } from '../../lib/api'
import { useCameras } from '../../lib/useCameras'
import { CamerasState } from './CamerasState'

export function LiveMonitoringPage() {
  const { username = '' } = useParams()
  const { cameras, loading, error } = useCameras()
  const connected = cameras.filter((c) => c.connected).length

  return (
    <>
      <DashHeader
        kicker="Console"
        title="Live Monitoring"
        lead={
          cameras.length
            ? `${connected} of ${cameras.length} camera${cameras.length === 1 ? '' : 's'} streaming with detection and abandonment tracking.`
            : 'Camera feeds with detection and tracking overlays.'
        }
      />

      <CamerasState loading={loading} error={error} empty={cameras.length === 0}>
        <div className="gg-dash__grid">
          {cameras.map((camera) => (
            <article key={camera.id} className="gg-card gg-invert gg-cam">
              <CameraPreview camera={camera} />
              <div className="gg-cam__body">
                <div className="gg-cam__head">
                  <div className="min-w-0">
                    <h2 className="gg-cam__title">{camera.label}</h2>
                    <p className="gg-cam__name">{camera.name}</p>
                  </div>
                  <StatusPill status={camera.status} />
                </div>
                <CameraSpecs camera={camera} />
                {camera.error && <p className="gg-cam__error">{camera.error}</p>}
                <div className="gg-cam__actions">
                  {camera.connected ? (
                    <a
                      href={cameraLivePath(username, camera.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="gg-dash__btn gg-dash__btn--primary"
                    >
                      Open Live
                      <ArrowUpRight />
                    </a>
                  ) : (
                    <Link
                      to={`/${username}/dashboard/settings?camera=${camera.id}`}
                      className="gg-dash__btn gg-dash__btn--ghost"
                    >
                      Connect in Settings
                      <Gear />
                    </Link>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </CamerasState>
    </>
  )
}
