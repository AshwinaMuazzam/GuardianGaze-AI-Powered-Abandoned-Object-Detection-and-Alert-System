import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, ApiError, UNAUTHORIZED_EVENT } from '../lib/api'
import {
  clearStoredUser,
  getStoredUser,
  getToken,
  SESSION_STORAGE_KEY,
  storeSession,
  toAuthUser,
  type AuthUser,
} from '../lib/auth'

type LoginResult = { ok: true; user: AuthUser } | { ok: false; error: string }

type AuthContextValue = {
  user: AuthUser | null
  login: (email: string, password: string) => Promise<LoginResult>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser())

  const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
    try {
      const { access_token, user: serverUser } = await api.login(email.trim(), password)
      const authUser = toAuthUser(serverUser)
      storeSession(access_token, authUser)
      setUser(authUser)
      return { ok: true, user: authUser }
    } catch (err) {
      return { ok: false, error: err instanceof ApiError ? err.message : 'Login failed.' }
    }
  }, [])

  const logout = useCallback(() => {
    clearStoredUser()
    setUser(null)
  }, [])

  // Backend says the token is no longer valid (expired / account disabled): sign out.
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout)
  }, [logout])

  // Keep several open tabs in sync (logging out in one logs out the rest).
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === SESSION_STORAGE_KEY || event.key === null) setUser(getStoredUser())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // On load, re-check the saved login with the backend so role changes apply.
  useEffect(() => {
    const token = getToken()
    if (!token) return
    api
      .me()
      .then((serverUser) => {
        const fresh = toAuthUser(serverUser)
        storeSession(token, fresh)
        setUser(fresh)
      })
      .catch(() => {
        // 401 is handled by the unauthorized event; a network error keeps the saved login.
      })
  }, [])

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
