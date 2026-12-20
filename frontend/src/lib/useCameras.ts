import { useCallback, useEffect, useRef, useState } from 'react'
import { api, ApiError, type Camera } from './api'

/** Camera list from the backend, re-polled so connection changes show up. */
export function useCameras(pollMs = 5000) {
  const [cameras, setCameras] = useState<Camera[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const alive = useRef(true)

  const reload = useCallback(async () => {
    try {
      const list = await api.listCameras()
      if (!alive.current) return
      setCameras(list)
      setError(null)
    } catch (err) {
      if (!alive.current) return
      setError(err instanceof ApiError ? err.message : String(err))
    } finally {
      if (alive.current) setLoading(false)
    }
  }, [])

  /** Replace one camera with a fresh copy returned by an action. */
  const upsert = useCallback((camera: Camera) => {
    setCameras((list) => {
      const rest = list.filter((c) => c.id !== camera.id)
      return [...rest, camera].sort((a, b) => a.index - b.index)
    })
  }, [])

  useEffect(() => {
    alive.current = true
    const first = window.setTimeout(() => void reload(), 0)
    const timer = window.setInterval(() => void reload(), pollMs)
    return () => {
      alive.current = false
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [reload, pollMs])

  return { cameras, setCameras, upsert, loading, error, reload }
}
