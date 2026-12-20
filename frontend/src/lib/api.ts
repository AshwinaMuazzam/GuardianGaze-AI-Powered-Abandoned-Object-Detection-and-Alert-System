/** Client for the GuardianGaze FastAPI backend (see backend/README.md). */

import { getToken, type ServerUser } from './auth'

/** Fired when the backend rejects our login token (expired, or the account was disabled). */
export const UNAUTHORIZED_EVENT = 'gg:unauthorized'

export const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(
  /\/+$/,
  '',
)

export type CameraStatus = 'connected' | 'connecting' | 'disconnected' | 'error'

export type Camera = {
  id: string
  index: number
  /** "Camera 01" */
  label: string
  /** Device name when known, otherwise "Camera 01 (index 0)". */
  name: string
  device_name: string | null
  name_source: 'directshow' | 'windows-pnp' | 'fallback'
  connected: boolean
  status: CameraStatus
  error: string | null
  resolution: { width: number; height: number } | null
  fps: number | null
  detection: boolean
  stream_path: string
  /** Name chosen by the admin (null = use the device name). */
  custom_name: string | null
  location_id: number | null
  location_name: string | null
  /** This camera's own abandonment time (null = use the default). */
  abandon_seconds: number | null
  effective_abandon_seconds: number
  default_abandon_seconds: number
}

export type LocationRecord = {
  id: number
  name: string
  description: string | null
  camera_count: number
}

export type AbandonedAlert = {
  type: 'abandoned_object'
  id: string
  camera_id: string
  camera_name: string
  object_label: string
  track_id: number
  timestamp: string
  test?: boolean
  status?: AlertStatus
  location_name?: string | null
  unattended_seconds?: number | null
  has_snapshot?: boolean
}

export type AlertStatus = 'open' | 'under_investigation' | 'resolved' | 'false_alarm'

export type AlertAction = {
  id: number
  user_name: string | null
  from_status: AlertStatus | null
  to_status: AlertStatus
  note: string | null
  created_at: string
}

export type AlertRecord = {
  id: string
  camera_id: string | null
  camera_name: string
  location_name: string | null
  object_label: string
  track_id: number | null
  unattended_seconds: number | null
  has_snapshot: boolean
  status: AlertStatus
  is_test: boolean
  created_at: string
  handled_by_name: string | null
  first_response_at: string | null
  closed_at: string | null
  actions: AlertAction[]
}

export type ReportSummary = {
  days: number
  include_test: boolean
  test_alerts_excluded: number
  total: number
  status_counts: Record<AlertStatus, number>
  false_alarm_rate: number | null
  avg_response_seconds: number | null
  median_response_seconds: number | null
  avg_time_to_close_seconds: number | null
  by_camera: Array<{ camera_name: string; location_name: string | null; count: number; false_alarms: number }>
  by_object: Array<{ label: string; count: number }>
  by_day: Array<{ date: string; count: number }>
}

export type AlertList = {
  alerts: AlertRecord[]
  total: number
  counts: Record<AlertStatus, number>
}

export class ApiError extends Error {}

function jsonInit(method: string, body: unknown): RequestInit {
  return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
}

function formatDetail(detail: unknown): string | null {
  if (typeof detail === 'string') return detail
  // Validation errors come back as a list of { msg }.
  if (Array.isArray(detail) && typeof detail[0]?.msg === 'string') {
    return String(detail[0].msg).replace(/^Value error, /, '')
  }
  return null
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  const token = getToken()
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        ...(init?.headers as Record<string, string> | undefined),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
  } catch {
    throw new ApiError(
      `Can't reach the GuardianGaze backend at ${API_BASE}. Is it running?`,
    )
  }
  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`
    try {
      const body = await res.json()
      detail = formatDetail(body?.detail) ?? detail
    } catch {
      // not JSON
    }
    // A bad token means the session is over (a wrong password on /auth/login is not).
    if (res.status === 401 && token && !path.startsWith('/auth/login')) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    throw new ApiError(detail)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export type NewUser = { name: string; email: string; password: string; role: 'admin' | 'officer' }

async function fetchBlob(path: string): Promise<Blob> {
  const token = getToken()
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
  } catch {
    throw new ApiError(`Can't reach the GuardianGaze backend at ${API_BASE}. Is it running?`)
  }
  if (!res.ok) throw new ApiError(`${res.status} ${res.statusText}`)
  return res.blob()
}

export const api = {
  listAlerts: (params: { status?: AlertStatus; includeTest?: boolean; limit?: number; offset?: number }) => {
    const q = new URLSearchParams()
    if (params.status) q.set('status', params.status)
    if (params.includeTest === false) q.set('include_test', 'false')
    q.set('limit', String(params.limit ?? 20))
    q.set('offset', String(params.offset ?? 0))
    return request<AlertList>(`/alerts?${q.toString()}`)
  },
  reportSummary: (days: number, includeTest: boolean) => {
    const q = new URLSearchParams({
      days: String(days),
      include_test: String(includeTest),
      // Group alerts by the viewer's local day, not UTC.
      tz_offset_minutes: String(-new Date().getTimezoneOffset()),
    })
    return request<ReportSummary>(`/reports/summary?${q.toString()}`)
  },
  listLocations: () => request<LocationRecord[]>('/locations'),
  createLocation: (name: string, description: string) =>
    request<LocationRecord>('/locations', jsonInit('POST', { name, description })),
  updateLocation: (id: number, name: string, description: string) =>
    request<LocationRecord>(`/locations/${id}`, jsonInit('PATCH', { name, description })),
  deleteLocation: (id: number) => request<void>(`/locations/${id}`, { method: 'DELETE' }),
  updateCameraSettings: (
    id: string,
    settings: { display_name: string | null; location_id: number | null; abandon_seconds: number | null },
  ) => request<Camera>(`/cameras/${encodeURIComponent(id)}/settings`, jsonInit('PATCH', settings)),
  getAlert: (id: string) => request<AlertRecord>(`/alerts/${encodeURIComponent(id)}`),
  setAlertStatus: (id: string, status: AlertStatus, note?: string) =>
    request<AlertRecord>(`/alerts/${encodeURIComponent(id)}/status`, jsonInit('PATCH', { status, note })),
  /** Snapshots need the login token, so they are fetched and shown as a blob URL. */
  alertSnapshot: (id: string) => fetchBlob(`/alerts/${encodeURIComponent(id)}/snapshot`),
  login: (email: string, password: string) =>
    request<{ access_token: string; user: ServerUser }>('/auth/login', jsonInit('POST', { email, password })),
  me: () => request<ServerUser>('/auth/me'),
  /** Short-lived pass for one camera's video ("camera:camera01") or the alerts socket ("alerts"). */
  ticket: (scope: string) =>
    request<{ ticket: string; expires_in: number }>('/auth/ticket', jsonInit('POST', { scope })),
  listUsers: () => request<ServerUser[]>('/users'),
  createUser: (user: NewUser) => request<ServerUser>('/users', jsonInit('POST', user)),
  updateUser: (id: number, changes: { name?: string; role?: 'admin' | 'officer'; is_active?: boolean }) =>
    request<ServerUser>(`/users/${id}`, jsonInit('PATCH', changes)),
  resetPassword: (id: number, newPassword: string) =>
    request<void>(`/users/${id}/reset-password`, jsonInit('POST', { new_password: newPassword })),
  listCameras: () => request<{ cameras: Camera[] }>('/cameras').then((r) => r.cameras),
  refreshCameras: () =>
    request<{ cameras: Camera[] }>('/cameras/refresh', { method: 'POST' }).then((r) => r.cameras),
  getCamera: (id: string) => request<Camera>(`/cameras/${encodeURIComponent(id)}`),
  connectCamera: (id: string) =>
    request<Camera>(`/cameras/${encodeURIComponent(id)}/connect`, { method: 'POST' }),
  disconnectCamera: (id: string) =>
    request<Camera>(`/cameras/${encodeURIComponent(id)}/disconnect`, { method: 'POST' }),
  sendTestAlert: (cameraId: string) =>
    request<AbandonedAlert>(`/alerts/test?camera_id=${encodeURIComponent(cameraId)}`, {
      method: 'POST',
    }),
}

export function streamUrl(cameraId: string, ticket: string) {
  return `${API_BASE}/cameras/${encodeURIComponent(cameraId)}/stream?ticket=${encodeURIComponent(ticket)}`
}

export function snapshotUrl(cameraId: string, bust: number, ticket: string) {
  return `${API_BASE}/cameras/${encodeURIComponent(cameraId)}/snapshot?t=${bust}&ticket=${encodeURIComponent(ticket)}`
}

function alertsSocketUrl(ticket: string) {
  return `${API_BASE.replace(/^http/, 'ws')}/ws/alerts?ticket=${encodeURIComponent(ticket)}`
}

/** Opens the live alerts socket (asks the backend for a short-lived pass first). */
export async function openAlertsSocket(): Promise<WebSocket> {
  const { ticket } = await api.ticket('alerts')
  return new WebSocket(alertsSocketUrl(ticket))
}

/** camera01 -> "Camera 01" (used before the camera list has loaded). */
export function cameraLabel(cameraId: string) {
  const match = /^camera(\d+)$/.exec(cameraId)
  return match ? `Camera ${match[1]}` : cameraId
}

export function isCameraId(value: string | undefined): value is string {
  return !!value && /^camera\d{2,}$/.test(value)
}

/** Permalink for a camera's full live page, e.g. /admin/dashboard/camera01. */
export function cameraLivePath(username: string, cameraId: string) {
  return `/${username}/dashboard/${cameraId}`
}

export function describeResolution(camera: Camera) {
  return camera.resolution ? `${camera.resolution.width} × ${camera.resolution.height}` : 'Unknown'
}
