import { Key, Prohibit, UserPlus, CheckCircle } from '@phosphor-icons/react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { DashHeader } from '../../components/dashboard/DashHeader'
import { useAuth } from '../../context/AuthContext'
import { api, ApiError } from '../../lib/api'
import { roleLabel, type ServerUser } from '../../lib/auth'

type Note = { tone: 'success' | 'error'; text: string }

const emptyForm = { name: '', email: '', password: '', role: 'officer' as 'admin' | 'officer' }

function formatWhen(iso: string | null): string {
  if (!iso) return 'Never signed in'
  return `Last sign-in ${new Date(iso).toLocaleString()}`
}

function messageOf(err: unknown): string {
  return err instanceof ApiError ? err.message : String(err)
}

export function UsersPage() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState<ServerUser[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [note, setNote] = useState<Note | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [resetId, setResetId] = useState<number | null>(null)
  const [resetPw, setResetPw] = useState('')

  const load = useCallback(async () => {
    try {
      setUsers(await api.listUsers())
      setLoadError('')
    } catch (err) {
      setLoadError(messageOf(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setNote(null)
    try {
      const created = await api.createUser(form)
      setUsers((list) => [...list, created])
      setForm(emptyForm)
      setNote({ tone: 'success', text: `${created.name} can now sign in as ${roleLabel(created.role)}.` })
    } catch (err) {
      setNote({ tone: 'error', text: messageOf(err) })
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(target: ServerUser) {
    setNote(null)
    try {
      const updated = await api.updateUser(target.id, { is_active: !target.is_active })
      setUsers((list) => list.map((u) => (u.id === updated.id ? updated : u)))
      setNote({
        tone: 'success',
        text: updated.is_active ? `${updated.name} is enabled.` : `${updated.name} can no longer sign in.`,
      })
    } catch (err) {
      setNote({ tone: 'error', text: messageOf(err) })
    }
  }

  async function submitReset(target: ServerUser) {
    setNote(null)
    try {
      await api.resetPassword(target.id, resetPw)
      setResetId(null)
      setResetPw('')
      setNote({ tone: 'success', text: `Password for ${target.name} was changed.` })
    } catch (err) {
      setNote({ tone: 'error', text: messageOf(err) })
    }
  }

  return (
    <>
      <DashHeader
        kicker="Administration"
        title="Users"
        lead="Create accounts for security officers and control who can sign in. Only administrators see this page."
      />

      {note && (
        <p className="gg-dash__note" data-tone={note.tone} role="status">
          {note.text}
        </p>
      )}

      <div className="gg-dash__stack">
        <section className="gg-dash__panel" aria-labelledby="add-user">
          <div className="gg-dash__panel-head">
            <span className="gg-chip">
              <UserPlus />
            </span>
            <div>
              <h2 id="add-user" className="gg-dash__panel-title">
                Add a user
              </h2>
              <p className="gg-dash__panel-lead">
                Give the person a temporary password (8+ characters) and tell them to keep it private.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreate} className="gg-users__form">
            <div className="gg-dash__field">
              <label htmlFor="u-name">Full name</label>
              <input
                id="u-name"
                className="gg-dash__input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="gg-dash__field">
              <label htmlFor="u-email">Email</label>
              <input
                id="u-email"
                type="email"
                className="gg-dash__input"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="gg-dash__field">
              <label htmlFor="u-password">Temporary password</label>
              <input
                id="u-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                className="gg-dash__input"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div className="gg-dash__field">
              <label htmlFor="u-role">Role</label>
              <select
                id="u-role"
                className="gg-dash__input"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as 'admin' | 'officer' })}
              >
                <option value="officer">Security Officer</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
            <div className="gg-users__submit">
              <button type="submit" className="gg-dash__btn gg-dash__btn--primary" disabled={saving}>
                <UserPlus />
                {saving ? 'Creating…' : 'Create account'}
              </button>
            </div>
          </form>
        </section>

        <section className="gg-dash__panel" aria-labelledby="all-users">
          <div className="gg-dash__panel-head">
            <div>
              <h2 id="all-users" className="gg-dash__panel-title">
                All users
              </h2>
            </div>
          </div>

          {loading && <p className="gg-dash__panel-lead">Loading…</p>}
          {loadError && (
            <p className="gg-dash__note" data-tone="error" role="alert">
              {loadError}
            </p>
          )}

          <div className="gg-dash__list">
            {users.map((u) => {
              const isMe = u.id === me?.id
              return (
                <article key={u.id} className="gg-card gg-invert gg-pad-4 gg-users__row">
                  <div className="gg-users__who">
                    <p className="gg-users__name">
                      {u.name}
                      {isMe && ' (you)'}
                      <span className="gg-users__tag">{roleLabel(u.role)}</span>
                      {!u.is_active && (
                        <span className="gg-users__tag" data-off="true">
                          Disabled
                        </span>
                      )}
                    </p>
                    <p className="gg-users__meta">
                      {u.email} · {formatWhen(u.last_login_at)}
                    </p>
                  </div>

                  <div className="gg-users__actions">
                    <button
                      type="button"
                      className="gg-dash__btn gg-dash__btn--ghost"
                      onClick={() => {
                        setResetId(resetId === u.id ? null : u.id)
                        setResetPw('')
                      }}
                    >
                      <Key />
                      Reset password
                    </button>
                    {!isMe && (
                      <button
                        type="button"
                        className="gg-dash__btn gg-dash__btn--ghost"
                        onClick={() => void toggleActive(u)}
                      >
                        {u.is_active ? <Prohibit /> : <CheckCircle />}
                        {u.is_active ? 'Disable' : 'Enable'}
                      </button>
                    )}
                  </div>

                  {resetId === u.id && (
                    <div className="gg-users__reset">
                      <input
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        placeholder="New password (8+ characters)"
                        className="gg-dash__input"
                        value={resetPw}
                        onChange={(e) => setResetPw(e.target.value)}
                      />
                      <button
                        type="button"
                        className="gg-dash__btn gg-dash__btn--primary"
                        disabled={resetPw.length < 8}
                        onClick={() => void submitReset(u)}
                      >
                        Save password
                      </button>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      </div>
    </>
  )
}
