import { ArrowClockwise, ArrowUpRight, Gear, MapPin, Trash } from '@phosphor-icons/react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CameraSpecs, StatusPill } from '../../components/dashboard/CameraBits'
import { DashHeader } from '../../components/dashboard/DashHeader'
import { api, ApiError, cameraLivePath, type Camera, type LocationRecord } from '../../lib/api'
import { useCameras } from '../../lib/useCameras'
import { CamerasState } from './CamerasState'

type Note = { tone: 'success' | 'error'; text: string }

const messageOf = (err: unknown) => (err instanceof ApiError ? err.message : String(err))

function NoteLine({ note }: { note: Note | null }) {
  if (!note) return null
  return (
    <p className="gg-dash__note" data-tone={note.tone} role="status">
      {note.text}
    </p>
  )
}

/* ------------------------------------------------------------ locations */

function LocationRow({ location, onChanged }: { location: LocationRecord; onChanged: () => void }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(location.name)
  const [description, setDescription] = useState(location.description ?? '')
  const [note, setNote] = useState<Note | null>(null)

  async function save() {
    setNote(null)
    try {
      await api.updateLocation(location.id, name, description)
      setEditing(false)
      onChanged()
    } catch (err) {
      setNote({ tone: 'error', text: messageOf(err) })
    }
  }

  async function remove() {
    const extra =
      location.camera_count > 0
        ? ` ${location.camera_count} camera${location.camera_count === 1 ? '' : 's'} will be left without a location.`
        : ''
    if (!window.confirm(`Delete “${location.name}”?${extra} Past alerts keep the name they had.`)) return
    try {
      await api.deleteLocation(location.id)
      onChanged()
    } catch (err) {
      setNote({ tone: 'error', text: messageOf(err) })
    }
  }

  return (
    <article className="gg-card gg-invert gg-pad-4 gg-users__row">
      {editing ? (
        <div className="gg-users__reset">
          <input className="gg-dash__input" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} aria-label="Location name" />
          <input className="gg-dash__input" value={description} placeholder="Description (optional)" onChange={(e) => setDescription(e.target.value)} aria-label="Description" />
          <button type="button" className="gg-dash__btn gg-dash__btn--primary" onClick={() => void save()}>
            Save
          </button>
          <button type="button" className="gg-dash__btn gg-dash__btn--ghost" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <>
          <div className="gg-users__who">
            <p className="gg-users__name">{location.name}</p>
            <p className="gg-users__meta">
              {location.description ? `${location.description} · ` : ''}
              {location.camera_count} camera{location.camera_count === 1 ? '' : 's'}
            </p>
          </div>
          <div className="gg-users__actions">
            <button type="button" className="gg-dash__btn gg-dash__btn--ghost" onClick={() => setEditing(true)}>
              Rename
            </button>
            <button type="button" className="gg-dash__btn gg-dash__btn--ghost" onClick={() => void remove()}>
              <Trash />
              Delete
            </button>
          </div>
        </>
      )}
      {note && <NoteLine note={note} />}
    </article>
  )
}

function LocationsPanel({ locations, onChanged }: { locations: LocationRecord[]; onChanged: () => void }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [note, setNote] = useState<Note | null>(null)

  async function add(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setNote(null)
    try {
      await api.createLocation(name, description)
      setName('')
      setDescription('')
      onChanged()
    } catch (err) {
      setNote({ tone: 'error', text: messageOf(err) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="gg-dash__panel" aria-labelledby="locations-title">
      <div className="gg-dash__panel-head">
        <span className="gg-chip">
          <MapPin />
        </span>
        <div>
          <h2 id="locations-title" className="gg-dash__panel-title">
            Airport locations
          </h2>
          <p className="gg-dash__panel-lead">
            Areas such as “Terminal 1 – Gate A” or “Baggage Claim”. Assign each camera to one below, so alerts and
            reports say where a bag was left.
          </p>
        </div>
      </div>

      <form onSubmit={add} className="gg-users__form">
        <div className="gg-dash__field">
          <label htmlFor="loc-name">Location name</label>
          <input id="loc-name" className="gg-dash__input" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="gg-dash__field">
          <label htmlFor="loc-desc">Description (optional)</label>
          <input id="loc-desc" className="gg-dash__input" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="gg-users__submit">
          <button type="submit" className="gg-dash__btn gg-dash__btn--primary" disabled={saving}>
            {saving ? 'Adding…' : 'Add location'}
          </button>
        </div>
      </form>
      <NoteLine note={note} />

      <div className="gg-dash__list" style={{ marginTop: 16 }}>
        {locations.length === 0 && <p className="gg-dash__panel-lead">No locations yet. Add your first one above.</p>}
        {locations.map((loc) => (
          <LocationRow key={`${loc.id}-${loc.name}-${loc.description}`} location={loc} onChanged={onChanged} />
        ))}
      </div>
    </section>
  )
}

/* -------------------------------------------------------------- cameras */

function CameraSettingsForm({
  camera,
  locations,
  onSaved,
}: {
  camera: Camera
  locations: LocationRecord[]
  onSaved: (camera: Camera) => void
}) {
  const [name, setName] = useState(camera.custom_name ?? '')
  const [locationId, setLocationId] = useState(camera.location_id?.toString() ?? '')
  const [seconds, setSeconds] = useState(camera.abandon_seconds?.toString() ?? '')
  const [saving, setSaving] = useState(false)
  const [note, setNote] = useState<Note | null>(null)

  async function save(event: FormEvent) {
    event.preventDefault()
    setNote(null)
    const value = seconds.trim() === '' ? null : Number(seconds)
    if (value !== null && (!Number.isFinite(value) || value < 5 || value > 3600)) {
      setNote({ tone: 'error', text: 'Abandonment time must be between 5 and 3600 seconds (or empty for the default).' })
      return
    }
    setSaving(true)
    try {
      const updated = await api.updateCameraSettings(camera.id, {
        display_name: name.trim() || null,
        location_id: locationId ? Number(locationId) : null,
        abandon_seconds: value,
      })
      onSaved(updated)
      setNote({ tone: 'success', text: 'Saved. The new settings are already in use.' })
    } catch (err) {
      setNote({ tone: 'error', text: messageOf(err) })
    } finally {
      setSaving(false)
    }
  }

  const id = camera.id
  return (
    <form onSubmit={save} className="gg-users__form" style={{ marginTop: 18 }}>
      <div className="gg-dash__field">
        <label htmlFor={`${id}-name`}>Camera name</label>
        <input id={`${id}-name`} className="gg-dash__input" maxLength={120} placeholder={camera.device_name ?? camera.label} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="gg-dash__field">
        <label htmlFor={`${id}-loc`}>Location</label>
        <select id={`${id}-loc`} className="gg-dash__input" value={locationId} onChange={(e) => setLocationId(e.target.value)}>
          <option value="">No location</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>
      <div className="gg-dash__field">
        <label htmlFor={`${id}-sec`}>Abandoned after (seconds)</label>
        <input id={`${id}-sec`} className="gg-dash__input" type="number" min={5} max={3600} step={1} placeholder={`Default (${camera.default_abandon_seconds} s)`} value={seconds} onChange={(e) => setSeconds(e.target.value)} />
      </div>
      <div className="gg-users__submit">
        <button type="submit" className="gg-dash__btn gg-dash__btn--primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save camera settings'}
        </button>
      </div>
      <div className="gg-users__submit">
        <NoteLine note={note} />
      </div>
    </form>
  )
}

export function CamerasPage() {
  const { username = '' } = useParams()
  const { cameras, setCameras, upsert, loading, error, reload } = useCameras()
  const [locations, setLocations] = useState<LocationRecord[]>([])
  const [refreshing, setRefreshing] = useState(false)
  const [note, setNote] = useState<Note | null>(null)

  const loadLocations = useCallback(async () => {
    try {
      setLocations(await api.listLocations())
    } catch (err) {
      setNote({ tone: 'error', text: messageOf(err) })
    }
  }, [])

  useEffect(() => {
    void loadLocations()
  }, [loadLocations])

  const locationsChanged = useCallback(() => {
    void loadLocations()
    void reload()
  }, [loadLocations, reload])

  async function refresh() {
    setRefreshing(true)
    setNote(null)
    try {
      const list = await api.refreshCameras()
      setCameras(list)
      setNote({
        tone: 'success',
        text: `Detection finished — ${list.length} camera${list.length === 1 ? '' : 's'} found.`,
      })
    } catch (err) {
      setNote({ tone: 'error', text: messageOf(err) })
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <>
      <DashHeader
        kicker="Administration"
        title="Cameras / Locations"
        lead="Name each camera, place it in an airport area, and set how long a bag may sit alone before it counts as abandoned."
        actions={
          <button type="button" className="gg-dash__btn gg-dash__btn--ghost" onClick={refresh} disabled={refreshing}>
            <ArrowClockwise className={refreshing ? 'gg-spin' : undefined} />
            {refreshing ? 'Detecting…' : 'Refresh detection'}
          </button>
        }
      />

      <NoteLine note={note} />

      <div className="gg-dash__stack">
        <LocationsPanel locations={locations} onChanged={locationsChanged} />

        <CamerasState loading={loading} error={error} empty={cameras.length === 0}>
          <div className="gg-dash__list">
            {cameras.map((camera) => (
              <article key={camera.id} className="gg-card gg-invert gg-cam gg-cam--row">
                <div className="gg-cam__body">
                  <div className="gg-cam__head">
                    <div className="min-w-0">
                      <h2 className="gg-cam__title">{camera.name}</h2>
                      <p className="gg-cam__name">
                        {camera.label}
                        {camera.location_name ? ` · ${camera.location_name}` : ' · No location'}
                        {` · abandoned after ${camera.effective_abandon_seconds} s`}
                      </p>
                    </div>
                    <StatusPill status={camera.status} />
                  </div>
                  <CameraSpecs camera={camera} full />
                  {camera.error && <p className="gg-cam__error">{camera.error}</p>}
                  <CameraSettingsForm camera={camera} locations={locations} onSaved={upsert} />
                </div>
                <div className="gg-cam__actions gg-cam__actions--side">
                  {camera.connected && (
                    <a href={cameraLivePath(username, camera.id)} target="_blank" rel="noopener noreferrer" className="gg-dash__btn gg-dash__btn--primary">
                      Open Live
                      <ArrowUpRight />
                    </a>
                  )}
                  <Link to={`/${username}/dashboard/settings?camera=${camera.id}`} className="gg-dash__btn gg-dash__btn--ghost">
                    {camera.connected ? 'Manage' : 'Connect'}
                    <Gear />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </CamerasState>
      </div>
    </>
  )
}
