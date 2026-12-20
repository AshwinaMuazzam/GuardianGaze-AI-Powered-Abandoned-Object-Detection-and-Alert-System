import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [opening, setOpening] = useState(false)
  const [busy, setBusy] = useState(false)

  /** Opens the dashboard in a new tab. Returns false if the browser blocked the pop-up. */
  function openDashboardTab(username: string): boolean {
    const url = `${window.location.origin}/${username}/welcome`
    const tab = window.open(url, '_blank')
    if (!tab) return false
    tab.opener = null
    return true
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const result = await login(email, password)
    setBusy(false)
    if (!result.ok) {
      setError(result.error)
      return
    }

    setOpening(true)
    if (openDashboardTab(result.user.username)) {
      navigate('/')
    } else {
      // Pop-up blocked: continue in this tab instead.
      navigate(`/${result.user.username}/welcome`)
    }
  }

  if (user && !opening) {
    return (
      <section className="mx-auto max-w-md px-5 py-16">
        <h1 className="text-4xl font-medium tracking-tight">Already signed in</h1>
        <p className="mt-4 text-ink/65">
          You are logged in as <strong>{user.username}</strong>. Open the dashboard in a new tab or
          return home.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => openDashboardTab(user.username)}
            className="rounded-full bg-signal px-6 py-3 text-sm font-semibold text-white transition hover:bg-signal-deep"
          >
            Open dashboard
          </button>
          <Link
            to="/"
            className="rounded-full border border-ink/15 px-6 py-3 text-sm font-semibold text-ink"
          >
            Back home
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="mx-auto max-w-md px-5 py-16">
      <h1 className="text-4xl font-medium tracking-tight">Log in</h1>
      <p className="mt-3 text-ink/65">
        Sign in with the account your administrator gave you.
      </p>

      <form onSubmit={handleSubmit} className="mt-10 space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink/70">Email</span>
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-ink/12 bg-white px-4 py-3 outline-none ring-signal/30 focus:ring-2"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink/70">Password</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-ink/12 bg-white px-4 py-3 outline-none ring-signal/30 focus:ring-2"
          />
        </label>

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-signal px-6 py-3 text-sm font-semibold text-white transition hover:bg-signal-deep"
        >
          {busy ? 'Signing in…' : 'Log in'}
        </button>
      </form>

      <p className="mt-6 text-sm text-ink/50">Accounts are created by an administrator. Forgot your password? Ask your administrator to reset it.</p>
    </section>
  )
}
