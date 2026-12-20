export type Role = 'admin' | 'officer'

/** User record as the backend sends it (GET /auth/me, /users). */
export type ServerUser = {
  id: number
  name: string
  email: string
  role: Role
  is_active: boolean
  created_at: string
  last_login_at: string | null
}

export type AuthUser = {
  id: number
  name: string
  email: string
  role: Role
  /** Used in dashboard URLs (/:username/dashboard); taken from the email. */
  username: string
}

type StoredSession = { token: string; user: AuthUser }

// New key: older versions stored a different shape (no token / role).
const STORAGE_KEY = 'guardiangaze_session_v2'
const OLD_KEYS = ['guardiangaze_auth']

export const roleLabels: Record<Role, string> = {
  admin: 'Administrator',
  officer: 'Security Officer',
}

export function roleLabel(role: Role): string {
  return roleLabels[role] ?? role
}

export function usernameFromEmail(email: string): string {
  const base = email.split('@')[0]?.toLowerCase().replace(/[^a-z0-9._-]/g, '') ?? ''
  return base || 'user'
}

export function toAuthUser(user: ServerUser): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    username: usernameFromEmail(user.email),
  }
}

function readSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as StoredSession
    return data?.token && data?.user ? data : null
  } catch {
    return null
  }
}

export function getStoredUser(): AuthUser | null {
  return readSession()?.user ?? null
}

export function getToken(): string | null {
  return readSession()?.token ?? null
}

export function storeSession(token: string, user: AuthUser): void {
  OLD_KEYS.forEach((key) => localStorage.removeItem(key))
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user } satisfies StoredSession))
}

export function clearStoredUser(): void {
  localStorage.removeItem(STORAGE_KEY)
}

export const SESSION_STORAGE_KEY = STORAGE_KEY
